<div align="center">

# BriefReady

**From a client message to a project brief you can quote with confidence.**

[**Open the app**](https://briefready-25th-hour.onrender.com) · [**Follow the demo**](#try-it-in-two-minutes) · [**See the result**](#what-the-client-gets) · [**Run locally**](#run-locally)

[![BriefReady showing the original bakery request and two ways to take cake orders](docs/assets/workspace.png)](https://briefready-25th-hour.onrender.com)

</div>

## What does “order cakes” mean?

> I need a modern website for my bakery. People should be able to order cakes. Need it before wedding season.

A freelancer could quote for a catalogue with a WhatsApp button. The bakery might expect a cart, card payments and an order dashboard. **The same sentence can change the whole estimate.**

BriefReady helps freelancers and small agencies make those choices explicit. It highlights the original wording, shows what each option includes, and turns open questions into a form the client can answer.

| | WhatsApp enquiry | Full online checkout |
| --- | --- | --- |
| Customer | Browses cakes and sends a message | Adds cakes to a cart and pays online |
| Bakery | Confirms each order manually | Manages orders and payment history |
| Still to decide | Who answers enquiries? | Which payment provider will you use? |

![Checkout preview showing the cart, payment integration and order history in scope, with delivery tracking excluded](docs/assets/checkout-impact.png)

[Compare both options in detail](docs/assets/ordering-options.png)

## Try it in two minutes

Open [BriefReady](https://briefready-25th-hour.onrender.com) and select **Guide → Try bakery example**. Local mode runs in the browser without a login or API key.

### Find the words behind a requirement

In **Evidence**, select the quote next to **Launch timing**. “Before wedding season” tells you why timing matters. You still need an exact date.

<p align="center">
  <img src="docs/assets/source-evidence.png" alt="The original request with Need it before wedding season highlighted and a note asking for a precise date" width="307">
</p>

### Ask the client to choose

In **Scope options**, compare the two approaches. Selecting an option marks it as proposed. Open **Client Q&A → Preview form** and try answering as the bakery owner.

<p align="center">
  <img src="docs/assets/client-reply.png" alt="Mobile questionnaire with full online checkout selected and a launch date of 15 May" width="375">
</p>

Choose **Full online checkout**, enter **Launch by 15 May, fixed**, then select **Copy answers**. Back in the original tab, paste the reply into **Returned answers**. Choose **Check answers**, verify the sender and record the two responses.

### What the client gets

Open **Draft → Client summary**. The date and checkout choice now appear in the brief. Delivery tracking remains outside scope unless agreed separately. **Three questions still block the quote** — budget, first-release deliverables and fulfilment.

![Client summary showing the confirmed launch date, checkout scope, delivery tracking exclusion and remaining questions](docs/assets/checkout-summary.png)

[**Download the sample summary**](docs/assets/checkout-summary.pdf) · [**See a full brief**](docs/assets/exported-brief.pdf) · [**Read the demo script**](docs/DEMO_SCRIPT.md)

<details>
<summary>See the five-step guide</summary>

![The first step of the interactive guide, including the bakery shortcut](docs/assets/guide.png)

</details>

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

## How the pieces fit together

```mermaid
flowchart LR
    A[Client message] --> B{Review mode}
    B -->|Local| C[Browser rules]
    B -->|AI| D[Server extraction]
    D --> E[Semantic verification]
    C --> F[Source checks]
    E --> F
    F --> G[Evidence and questions]
    G --> H[Reviewed replies]
    H --> I[Draft and export]
```

**Next.js · React · TypeScript · Zod · Gemini · Groq · Playwright**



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

## What to check before sharing

Local analysis works best in English. Review the draft with your client before treating it as an agreement. Both providers have passed live API checks. Provider quotas and outages can still interrupt verification. Drafts are in-session only; there are no accounts or permanent client records. The integration branch deploys automatically to Render.

[Architecture](docs/ARCHITECTURE.md) · [Deployment](docs/DEPLOYMENT.md) · [Release notes](docs/RELEASE_NOTES.md) · [Round 3 roadmap](docs/ROUND3_ROADMAP.md)

## The 25th Hour

| Team member | Responsibility | Merged pull requests |
| --- | --- | --- |
| [Dhruv Aggarwal](https://github.com/dhruvaggarwal2810) | Product direction, integration and release | [Release checks](https://github.com/anshiiii-hub/Brief-Ready/pull/9) · [Deployment](https://github.com/anshiiii-hub/Brief-Ready/pull/12) |
| [Anshita Dawar](https://github.com/anshiiii-hub) | Extraction, evidence verification and evaluation | [Scope checks](https://github.com/anshiiii-hub/Brief-Ready/pull/8) · [Drafting desk and evaluation](https://github.com/anshiiii-hub/Brief-Ready/pull/13) |
| [Mridul Khanna](https://github.com/mridulkhanna2006pixel) | Backend, API reliability and testing | [Review API](https://github.com/anshiiii-hub/Brief-Ready/pull/1) · [Hosted checks](https://github.com/anshiiii-hub/Brief-Ready/pull/7) |
| [Aryan Gupta](https://github.com/gupta-aryan05) | Frontend, mobile navigation and interaction design | [Mobile review and draft protection](https://github.com/anshiiii-hub/Brief-Ready/pull/6) |

[Round 2 submission](docs/BriefReady_Round2_Submission.pdf) · [Round 3 plans](docs/ROUND3_ROADMAP.md)
