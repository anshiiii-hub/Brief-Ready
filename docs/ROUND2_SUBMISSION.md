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

See FEATURE_STATUS.md and TEST_REPORT.md. The core request-to-draft workflow works locally without credentials. Optional Gemini extraction and critic are implemented and mocked in tests; a live API key is required for production verification.

## Technology and implementation

Next.js App Router, React, TypeScript, Tailwind CSS, Zod, Node server routes, Gemini REST API (optional), deterministic local extraction, lucide-react icons, Node test runner and Playwright smoke testing. See ARCHITECTURE.md.

## Changes from the original proposal

The core Forensic, Scope Fork and Decision Gate design remains intact. Added a clearly labelled no-key local engine, optional explicit Gemini mode, conservative failure handling, in-session edit controls, Markdown export and print-to-PDF. No sign-in or database was added. Exact A/B/C responses update the ledger as separately recorded user evidence; free-text remains review-pending rather than being falsely marked confirmed. The original proposal's planned live edit-drift and tension detection remain Round 3 work.

## Three meaningful additions for Round 3

See ROUND3_ROADMAP.md: live edit-drift guard; cross-quote tension detector; specialised adversarial noun-drift critic and benchmark.

## AI disclosure and limitations

The source was generated and refined with ChatGPT coding assistance; optional product-side model integration is Google Gemini. Local mode is rule-driven and English-centric; model outputs remain advisory. Both public links were checked in a fresh Chromium session. Live Gemini verification is pending.
