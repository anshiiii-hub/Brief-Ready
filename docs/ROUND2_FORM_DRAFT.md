# Round 2 — The Build

[Open the form](https://forms.gle/2hFyNPk3v1SWsS3w9). Only the team leader submits, once. Use this feature list only after the verified release is live. Confirm the team spelling, member names and leader email against Round 1. Keep the email out of the public repository.

## Team

The 25th Hour

Dhruv Aggarwal

Anshita, Mridul Khanna, Aryan Gupta

## Links

- https://briefready-25th-hour.onrender.com
- https://github.com/anshiiii-hub/Brief-Ready/tree/integration/round2
- https://drive.google.com/file/d/1oRjG0WjjhO8cSanln-qIVEcBdOlXNnIj/view?usp=sharing

## Completed features

- Compare scope options in a live local preview before running a full review.
- Share open questions by link, import replies for human review and reopen decisions.
- Keep a review through refresh in the same tab by opting in.
- Paste a client request or load an example without signing in.
- Separate explicit requirements, unclear wording, missing decisions, exclusions and preferences using local rules.
- Choose AI for live extraction and a separate evidence check.
- Highlight exact source quotations behind requirements.
- Compare scope alternatives and record the client's reply separately from the proposed choice.
- Prioritise questions before quotation, kickoff and sign-off.
- Edit and copy a client message.
- Edit a project brief and review its deliverables checklist.
- Save up to ten draft snapshots and update untouched sections after client replies.
- Copy the brief, download Markdown or print a formatted client summary.
- Detect common contradictions, conditional work and incompatible checkout options.

## Technology and implementation

BriefReady uses Next.js, React, TypeScript and Custom CSS on Render. Server routes validate input with Zod. The local engine maps quotes to character offsets so a reviewer can inspect the original wording. An optional server module supports Gemini and Groq. It separates extraction from a second verification pass and downgrades unsupported claims. Local is the default. Select AI to use Gemini 3.1 Flash Lite with GPT-OSS 120B on Groq as backup. We tested provider failures with simulated responses and browser workflows with Playwright.

## Changes since Round 1

The build focuses on preventing scope mistakes before a quote is sent. We moved local reviews into the browser to keep client text private and to handle provider outages. We added client questionnaires because a freelancer’s proposed choice cannot establish client approval. We added snapshots and section updates so later decisions can be incorporated without losing a manually edited draft. Evidence checks across multiple messages and automatic review of individual edits remain Round 3 work.

## What does not work yet

AI quotas and outages can interrupt analysis. Check the review label for local fallback or claims awaiting human review. Local rules work best in English and can miss unfamiliar wording. Free-text replies require human review. The questionnaire link is readable by anyone who receives it. Replies are checked by the reviewer. Export before closing your tab. The free hosting service may take time to wake up.

## Three Round 3 commitments for team review

1. Track edits against the original evidence. Flag unsupported changes at the obligation level and require confirmation before treating additions as agreed.
2. Identify conflicting requirements across client messages. Show both quotes and ask which decision takes precedence.
3. Detect invented technologies, platforms and features even when a related quote is present. Flag unsupported terms before export and evaluate detection on at least 20 adversarial examples.

## Before submission

Confirm these three commitments with the team. The leader must personally verify the links and the declaration before submitting.
