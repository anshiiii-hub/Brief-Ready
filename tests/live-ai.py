"""Opt-in test. Uses live provider quota only when AI is enabled on the target."""
import os
from playwright.sync_api import sync_playwright, expect

base = os.environ["BRIEFREADY_URL"].rstrip("/")
requested = os.getenv("REVIEW_PROVIDER")
if requested not in (None, "gemini", "groq"):
    raise SystemExit("REVIEW_PROVIDER must be gemini or groq")
expected = {"gemini": "Gemini", "groq": "Groq"}.get(requested, os.getenv("EXPECTED_PROVIDER"))
with sync_playwright() as pw:
    browser = pw.chromium.launch()
    page = browser.new_page()
    page.goto(base, wait_until="networkidle", timeout=90000)
    if page.title() == "Render - Application loading":
        page.wait_for_function("document.title.includes('BriefReady')", timeout=90000)
        page.wait_for_load_state("networkidle")

    if requested:
        def select_provider(route):
            if route.request.method != "POST":
                return route.continue_()
            payload = route.request.post_data_json
            route.continue_(post_data={**payload, "provider": requested})

        page.route(base + "/api/review", select_provider)

    ai = page.get_by_role("button", name="AI", exact=True)
    expect(ai).to_be_visible()
    if ai.is_disabled():
        browser.close()
        raise SystemExit("BLOCKED: AI disabled on this deployment")
    ai.click()
    with page.expect_response(
        lambda r: r.url == base + "/api/review" and r.request.method == "POST",
        timeout=65000,
    ) as response:
        page.get_by_role("button", name="Run AI review").first.click()
    assert response.value.ok, response.value.status
    review = response.value.json()
    assert review["mode"] == "ai", "Local fallback returned"
    provider = review["provider"]
    print("Provider", provider, review["checks"], flush=True)
    if expected:
        assert provider == expected, "Unexpected provider"
    source = response.value.request.post_data_json["request"]
    assert review["request"] == source
    assert review["checks"]["semantic"] > 0 and not review.get("notice")
    assert any(item["kind"] == "confirmed" and item["verification"] == "semantic"
               for item in review["entries"])
    for item in review["entries"]:
        evidence = item.get("evidence")
        if evidence:
            start, end = evidence["start"], evidence["end"]
            assert source.encode("utf-16-le")[start*2:end*2].decode("utf-16-le") == evidence["quote"]
    expect(page.locator(".mode-strip")).to_contain_text(provider)
    page.locator(".quote-pill").first.click()
    expect(page.locator("#source-proof .source-quote mark")).to_be_visible()
    page.locator(".tabs button").last.click()
    assert source in page.get_by_label("Editable project brief").input_value()
    editor = page.get_by_label("Editable project brief")
    editor.fill(editor.input_value() + "\nReviewed for launch.")
    with page.expect_download() as download:
        page.get_by_title("Download Markdown").click()
    assert "Reviewed for launch." in download.value.path().read_text()
    print("PASS", provider, review["checks"])
    browser.close()
