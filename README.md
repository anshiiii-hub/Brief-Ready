# BriefReady

[Try BriefReady](https://briefready-25th-hour.onrender.com) · [Submission PDF](docs/BriefReady_Round2_Submission.pdf) · [Deployment guide](docs/DEPLOYMENT.md) · [Release notes](docs/RELEASE_NOTES.md)

Use the `integration/round2` branch for this candidate.

**Clarity before commitment.** BriefReady helps freelancers and small agencies turn unclear client requests into an evidence-backed scope review and an editable draft brief.

## Run locally

Requirements: Node.js 20.9+ and npm.

```bash
npm ci
npm run dev
```

Open http://localhost:3000. Local rules-based review works without an account or API key. Paste a client request or choose a sample, then select **Review brief**.

## Optional AI mode

Copy `.env.example` to `.env.local` and set server-side values:

```dotenv
GEMINI_API_KEY=your_actual_key
GEMINI_MODEL=gemini-3.5-flash-lite
GROQ_API_KEY=
GROQ_MODEL=llama-3.3-70b-versatile
```

Configure either provider or both, restart the app and select **AI**. Gemini runs first when configured. On a quota or network error, Groq can receive the request for extraction or verification. If extraction fails, the app uses local rules. If verification fails, claims require human review. Never commit `.env.local` or API keys.

## Product workflow

- **Forensic ledger:** confirmed, unclear, missing, excluded and tentative items with source quotations and evidence checks.
- **Scope Fork:** concrete options, dependencies and exclusions for consequential ambiguity. Choosing an option does not record client approval.
- **Decision Gate:** prioritised P1, P2 and P3 questions and an editable message the user can copy.
- **Project brief:** editable Markdown, deliverables checklist, clipboard copy, Markdown download and print-to-PDF.

## Architecture

The request passes through input validation, structured extraction, exact quotation validation, conservative semantic checks, scope alternatives and brief composition. API routes and the analysis engine live in `app/api/` and `lib/`; the interactive workspace is in `components/workspace.tsx`.

## Checks

```bash
npm test
npm run typecheck
npm run build
```

The test suite covers API validation, local analysis, evidence handling, unsupported claims, tentative wording, client replies, and mocked Gemini and Groq outcomes. The browser smoke script is `tests/browser-smoke.py`; it requires Python Playwright, Chromium and a running production server.

## Limitations

Local analysis uses English-centric rules and is not a substitute for professional judgement or a client agreement. Neither Gemini nor Groq has been verified with a live API key in this environment. Drafts are in-session only; there are no accounts or permanent client records. The integration branch deploys automatically to Render.

See `docs/ARCHITECTURE.md`, `docs/TEST_REPORT.md` and `docs/ROUND3_ROADMAP.md` for implementation details, current verification, and planned work.
