# BriefReady

[Try BriefReady](https://briefready-25th-hour.onrender.com) · [Submission PDF](docs/BriefReady_Round2_Submission.pdf) · [Deployment guide](docs/DEPLOYMENT.md) · [Release notes](docs/RELEASE_NOTES.md)

Choose **AI** before reviewing to try live extraction. Local is the default. Both analysis and manual reply recognition run in the browser. Only AI mode sends the request to the app server for analysis.

**Clarity before commitment.** BriefReady helps freelancers and small agencies turn unclear client requests into an evidence-backed scope review and an editable draft brief.

## Try the client workflow

Compare the bakery preview options, then open the full review. Select **Client Q&A** and preview the questionnaire. Anyone with its link can read the title, questions and option details. Check for sensitive information first. A client copies plain-text replies back to you through your own channel. Paste the response, verify the sender and record only answers that resolve the issue. Reopen unanswered decisions as needed.

Keep the original tab open. **Keep on refresh in this tab** opts into session storage for this review, including the request, answers and edits. Clear it with New review. Export before closing the tab. See the [two-minute demo](docs/DEMO_SCRIPT.md).

## The 25th Hour

| Team member | Responsibility | Merged pull requests |
| --- | --- | --- |
| [Dhruv Aggarwal](https://github.com/dhruvaggarwal2810) | Product direction, integration and release | [Release checks](https://github.com/anshiiii-hub/Brief-Ready/pull/9) · [Deployment](https://github.com/anshiiii-hub/Brief-Ready/pull/12) |
| [Anshita Dawar](https://github.com/anshiiii-hub) | Extraction, evidence verification and evaluation | [Scope checks](https://github.com/anshiiii-hub/Brief-Ready/pull/8) · [Drafting desk and evaluation](https://github.com/anshiiii-hub/Brief-Ready/pull/13) |
| [Mridul Khanna](https://github.com/mridulkhanna2006pixel) | Backend, API reliability and testing | [Review API](https://github.com/anshiiii-hub/Brief-Ready/pull/1) · [Hosted checks](https://github.com/anshiiii-hub/Brief-Ready/pull/7) |
| [Aryan Gupta](https://github.com/gupta-aryan05) | Frontend, mobile navigation and interaction design | [Mobile review and draft protection](https://github.com/anshiiii-hub/Brief-Ready/pull/6) |

The links show the pull requests opened by each account. Each pull request lists its commit authors separately.

## Run locally

Requirements: Node.js 20.9+ and npm.

```bash
npm ci
npm run dev
```

Open http://localhost:3000. Local rules-based review works without an account or API key. Paste a client request or choose a sample, then select **Open full review**.

## Optional AI mode

Copy `.env.example` to `.env.local` and set server-side values:

```dotenv
GEMINI_API_KEY=your_actual_key
GEMINI_MODEL=gemini-3.1-flash-lite
GROQ_API_KEY=
GROQ_MODEL=openai/gpt-oss-120b
```

Configure either provider or both, restart the app and select **AI**. Gemini runs first when configured. On a quota or network error, Groq can receive the request for extraction or verification. If extraction fails, the app uses local rules. If verification fails, claims require human review. Never commit `.env.local` or API keys.

## Product workflow

- **Evidence** — confirmed, unclear, missing, excluded and tentative items with source quotations and evidence checks.
- **Scope options** — concrete options, dependencies and exclusions for consequential ambiguity. Choosing an option does not record client approval.
- **Questions** — prioritised P1, P2 and P3 questions and an editable message the user can copy.
- **Draft** — editable Markdown, deliverables checklist, clipboard copy, Markdown download and print-to-PDF.

### Sharing and edits

Choose **Client summary** for a shorter printable view without the original request or private draft edits. Review all fields before sharing. Use **Save version** to retain up to ten full draft snapshots in this review. Updating untouched sections preserves manually edited sections for comparison. Use **New review** to clear the current session.

[Client summary example](docs/assets/client-summary.pdf) · [Verification record](docs/TEST_REPORT.md)

## Architecture

The request passes through input validation, structured extraction, exact quotation validation, conservative semantic checks, scope alternatives and brief composition. API routes and the analysis engine live in `app/api/` and `lib/`; the interactive workspace is in `components/workspace.tsx`.

## Checks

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

Local analysis uses English-centric rules and is not a substitute for professional judgement or a client agreement. Both providers have passed live API checks. Provider quotas and outages can still interrupt verification. Drafts are in-session only; there are no accounts or permanent client records. The integration branch deploys automatically to Render.

See `docs/ARCHITECTURE.md`, `docs/TEST_REPORT.md` and `docs/ROUND3_ROADMAP.md` for implementation details, current verification, and planned work.
