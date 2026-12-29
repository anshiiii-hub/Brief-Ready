# BriefReady

**Turn a client message into a project brief you can confidently discuss before quoting.**

BriefReady helps freelancers and small agencies spot unclear requirements, compare scope options and trace each decision back to the client's words. Share a questionnaire, review replies and export an editable brief.

[Try the live app](https://briefready-25th-hour.onrender.com) · [Two-minute demo](docs/DEMO_SCRIPT.md) · [Submission PDF](docs/BriefReady_Round2_Submission.pdf) · [Run locally](#run-locally)

## One sentence, two very different projects

> “People should be able to order cakes.”

A baker wants a modern website before wedding season. What should happen when a customer clicks **Order**?

| | WhatsApp enquiry | Full online checkout |
| --- | --- | --- |
| Customer journey | Browse cakes and message the bakery | Add cakes to a cart and pay online |
| Bakery workflow | Confirm orders manually | Manage orders through a dashboard |
| Before quoting | Who handles enquiries? | Which payment provider will you use? |

Both options fit the client's wording. BriefReady keeps that decision open until you record the client's reply. It also asks for an actual date and clarifies pickup or delivery.

<details>
<summary>See the scope comparison in the app</summary>

![Bakery scope options showing inclusions, exclusions and dependencies](docs/assets/ordering-options.png)

</details>

## Try it in two minutes

[![BriefReady's interactive guide with a Try bakery example shortcut](docs/assets/guide.png)](https://briefready-25th-hour.onrender.com)

1. Open **Guide → Try bakery example**. The default Local mode works without signing in or supplying an API key.
2. In **Evidence**, select a quote to see the exact source. Look for the difference between a confirmed requirement and an open question.
3. In **Scope options**, compare the alternatives. Selecting one proposes it. Use **Record response** to capture a client's actual reply.
4. Open **Client Q&A → Preview form**. Try option B and enter a launch date. Copy the answers, return to the original tab, paste them into **Returned answers**, then choose **Check answers** and record the replies you verified.
5. In **Draft**, check the deliverables, edit the text and download Markdown. Switch to **Client summary** to print a shorter version.

[Example client summary](docs/assets/client-summary.pdf) · [Example full brief](docs/assets/exported-brief.pdf)

> **Sharing and storage**
>
> Anyone with the questionnaire link can read its title, questions and options. Verify the sender before accepting answers. Keep the original tab open, or enable **Keep on refresh in this tab**. Export before closing it.

## How BriefReady handles evidence

| Mode | What happens to the request | What to check |
| --- | --- | --- |
| Local | English-language rules run in the browser. | Review ambiguous wording and missing information. |
| AI | The server sends the request to Gemini or Groq for extraction and a separate verification pass. | Check the provider label, source quotes and claims flagged for review. |

A quote can be word-for-word accurate while a claim goes beyond what the client said. BriefReady checks the quote against the original text and downgrades unsupported AI claims for human review. If the providers are unavailable, local review remains available.

## Run locally

Use Node.js 20.9 or newer and npm.

```bash
npm ci
npm run dev
```

Open http://localhost:3000. Local rules-based review works without an account or API key. Paste a client request or choose a sample, then select **Open full review**.

## Optional AI mode

Copy `.env.example` to `.env.local` and set the server-side values.

```dotenv
GEMINI_API_KEY=your_actual_key
GEMINI_MODEL=gemini-3.1-flash-lite
GROQ_API_KEY=
GROQ_MODEL=openai/gpt-oss-120b
```

Configure either provider or both, restart the app and select **AI**. Gemini runs first when configured. On a quota or network error, Groq can receive the request for extraction or verification. If extraction fails, the app uses local rules. If verification fails, claims require human review. Never commit `.env.local` or API keys.

## Editing and export

Save up to ten draft versions in a review. When a client replies, update untouched sections while preserving manual edits. The client summary uses the decision record and omits the original request and private draft prose. Review it before sharing.

## Architecture

The request passes through input validation, structured extraction, exact quotation validation, conservative semantic checks, scope alternatives and brief composition. API routes and the analysis engine live in `app/api/` and `lib/`; the interactive workspace is in `components/workspace.tsx`.

## Verification

The release passed **116 automated tests**, including 50 targeted local scenarios, plus desktop and mobile browser checks. [CI run](https://github.com/anshiiii-hub/Brief-Ready/actions/runs/52553942710) · [Test report](docs/TEST_REPORT.md)

Run the checks locally.

```bash
npm run format:check
npm run lint
npm test
npm run typecheck
npm run build
```

The test suite covers API validation, local analysis, evidence handling, unsupported claims, tentative wording, client replies, and mocked Gemini and Groq outcomes. The browser smoke script is `tests/browser-smoke.py`; it requires Python Playwright, Chromium and a running production server.

Run the opt-in live check with `BRIEFREADY_URL=https://briefready-25th-hour.onrender.com python3 tests/live-ai.py`. This sends the bakery example and consumes provider quota.

To verify one provider independently, set `REVIEW_PROVIDER=gemini` or `REVIEW_PROVIDER=groq` for the same command. The browser test sends the optional `provider` field to the review API and checks the returned provider, evidence, semantic verdicts and edited download. This single request uses only the selected provider and falls back to local review if it fails. Ordinary requests use automatic routing.

## Limitations

Local analysis works best in English. Review the draft with your client before treating it as an agreement. Both providers have passed live API checks. Provider quotas and outages can still interrupt verification. Drafts are in-session only; there are no accounts or permanent client records. The integration branch deploys automatically to Render.

[Architecture](docs/ARCHITECTURE.md) · [Deployment](docs/DEPLOYMENT.md) · [Release notes](docs/RELEASE_NOTES.md) · [Round 3 roadmap](docs/ROUND3_ROADMAP.md)

## The 25th Hour

| Team member | Responsibility | Merged pull requests |
| --- | --- | --- |
| [Dhruv Aggarwal](https://github.com/dhruvaggarwal2810) | Product direction, integration and release | [Release checks](https://github.com/anshiiii-hub/Brief-Ready/pull/9) · [Deployment](https://github.com/anshiiii-hub/Brief-Ready/pull/12) |
| [Anshita Dawar](https://github.com/anshiiii-hub) | Extraction, evidence verification and evaluation | [Scope checks](https://github.com/anshiiii-hub/Brief-Ready/pull/8) · [Drafting desk and evaluation](https://github.com/anshiiii-hub/Brief-Ready/pull/13) |
| [Mridul Khanna](https://github.com/mridulkhanna2006pixel) | Backend, API reliability and testing | [Review API](https://github.com/anshiiii-hub/Brief-Ready/pull/1) · [Hosted checks](https://github.com/anshiiii-hub/Brief-Ready/pull/7) |
| [Aryan Gupta](https://github.com/gupta-aryan05) | Frontend, mobile navigation and interaction design | [Mobile review and draft protection](https://github.com/anshiiii-hub/Brief-Ready/pull/6) |

The links show the pull requests opened by each account. Each pull request lists its commit authors separately.
