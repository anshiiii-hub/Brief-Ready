# Round 2 verification record

Tested on 29 December 2026 with Node 26.12.1, a clean npm ci installation and the Next.js production server on loopback. No provider credentials were included in the clean project. For separate live checks the server loaded configured credentials at runtime.

| Check | Result |
|---|---|
| Formatting, unused symbols and strict TypeScript | Passed |
| Node test runner | 116 passed, 0 failed, 0 skipped |
| Production build | Passed with webpack |
| npm audit --omit=dev | 0 known production dependency vulnerabilities reported at check time |
| Chromium browser-smoke.py | Passed. Desktop and mobile, no local POST requests, evidence, repeat selection, messages, clipboard, checklist, versions, summary, download, print, reset, long-review refresh |
| Chromium client-flow.py | Passed. Separate 375px client, reply import, draft, summary, reopening and clearing tab storage |
| Widths checked on intake | 320, 375, 390, 768, 820, 1024 and 1440 CSS pixels. No horizontal document overflow. Both options start in the first 390 × 844 viewport. |
| Gemini + Groq live bakery review | Passed via tests/live-ai.py on the local production build (4 exact references, 3 semantic checks, 0 downgraded; edited Markdown download verified). |
| Public URLs | App, repository branch and form returned HTTP 200 without credentials. A separate signed-out Chromium check confirmed the repository is public. The deployed guide passed desktop and mobile checks. |

The 116 tests include 50 synthetic cases in tests/benchmark.test.ts, ten each for conditions, business background, book-related wording, exclusions and mixed deliverables with prices or dates. All 50 passed their specified checks. These are targeted regressions written alongside the fixes. They cannot estimate accuracy on unseen briefs. Model counts vary between runs.

The release adds two provider selection tests and a simulated Gemini 503 recovery test. The [guide release CI](https://github.com/anshiiii-hub/Brief-Ready/actions/runs/52553942710) passed all 116 tests. On the preceding provider recovery release, Gemini and Groq independently passed the live bakery review and edited download.

## Repeat

Run npm ci, npm run format:check, npm run lint, npm test, npm run typecheck and npm run build. Start npm start -- --hostname 127.0.0.1 --port 3110. With Python Playwright and Chromium installed, run python3 tests/browser-smoke.py and python3 tests/client-flow.py. To exercise each provider separately, enable one provider at a time and run BRIEFREADY_URL=http://127.0.0.1:3110 python3 tests/live-ai.py. Live checks consume provider quota.

## Limits

No cross-browser, assistive technology, statistical accuracy, load or penetration test is claimed. AI limits are per server process. Links are readable by recipients, replies are unauthenticated and snapshots are scoped to one review. An English rule set can miss context. The client summary reflects the ledger and excludes manual draft prose. Check both before sharing.
