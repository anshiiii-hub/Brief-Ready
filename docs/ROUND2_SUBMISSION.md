# BriefReady - Round 2 submission draft

**Team**: The 25th Hour
**Members**: Dhruv Aggarwal (leader), Anshita, Mridul Khanna, Aryan Gupta
**Event**: HackTheFuture / BuildX
**Deadline supplied by organisers**: 31 December 2026, 10:00 AM IST

- Working project link: https://briefready-25th-hour.onrender.com
- Source-code repository: https://github.com/anshiiii-hub/Brief-Ready/tree/integration/round2

## Problem and solution

Freelancers and agencies receive informal project requests, then often guess at missing scope before quoting. BriefReady turns each request into a client-reviewable draft with evidence-backed explicit requirements, subjective wording, missing decisions, a scope checklist and prioritised questions. The app retains the original request, lets users edit and copy the output, and does not require sign-in.

## Completed features

A live local preview compares scope choices. Client Q&A shares open questions through a link, accepts matching replies for human review and preserves selected answers in the brief. Turn on tab storage to retain a review through refresh. Recipients can read all fields in the link. No client identity is authenticated.

See FEATURE_STATUS.md and TEST_REPORT.md. The core request-to-draft workflow works locally without credentials. Gemini and Groq each completed a live review on the local production build.

## Technology and implementation

Next.js App Router, React, TypeScript, Custom CSS, Zod, Node server routes, Gemini and Groq APIs (optional), deterministic local extraction, lucide-react icons, Node test runner and Playwright smoke testing. See ARCHITECTURE.md.

## Changes from the original proposal

Browser-based local analysis keeps requests on the device during AI outages. Opt-in AI adds a second verification pass. Version snapshots and selective draft updates preserve manual edits when client decisions change. No sign-in or database was added. Exact A/B/C responses update the ledger as separately recorded user evidence; free-text remains review-pending rather than being falsely marked confirmed. Checking each edit against its evidence and detecting conflicts across messages remain Round 3 work.

## Three meaningful additions for Round 3

See ROUND3_ROADMAP.md: live edit-drift guard; cross-quote tension detector; specialised adversarial noun-drift critic and benchmark.

## Verification and limitations

BriefReady uses Google Gemini for optional analysis and Groq as a backup. Local mode is rule-driven and English-centric; model outputs remain advisory. Both public links returned HTTP 200 without credentials. Verify the deployed revision before submitting. Both AI providers passed live checks. Quotas can limit availability.
