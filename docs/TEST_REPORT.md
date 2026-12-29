# Verification report

Updated 29 December 2026. Live provider checks were run on 28 December. The 29 December candidate passed the combined build and client walkthrough. Results below are from checks run against the integrated production build unless marked as a manual UI check.

| Check | Result |
|---|---|
| Node test runner | 39 passed, 0 failed |
| Strict TypeScript check | Passed |
| Next.js production build with webpack | Passed for the full application |
| Manual local UI check | Review, evidence ledger, Scope Fork, Decision Gate, draft and clipboard copy worked on the local product |
| Automated Playwright browser script | Passed locally and on Render at 1440 × 1000 and 390 × 844, including clipboard, download, print and custom input |
| Live Gemini and Groq requests | Passed separately in Chromium on Render using the bakery example. Both produced exact quotations, a supported claim and an edited Markdown export. |
| Public deployment and incognito check | Both public links returned HTTP 200 in fresh Chromium contexts. The no-key deployment returned labelled local results before configuration. |

Automated coverage includes API input validation, exact quotation offsets, missing or unsupported evidence, modality and negation, tentative features, budget and dates, instruction-like input, client replies, brief composition, and mocked Gemini extraction, critic and outage cases. Groq-only operation, quota failover, critic failover and dual outage are also covered. Unit tests simulate provider calls. Run tests/live-ai.py separately with BRIEFREADY_URL set to the deployment. The live smoke test consumes quota and checks the workflow, not statistical accuracy.

The separate tests/client-flow.py walkthrough verifies scope comparison, a 375px client form, tab refresh, reviewed reply import, draft inclusion, reopening and clearing the saved review.

Repeat application checks from the repository root:

```bash
npm ci
npm test
npm run typecheck
npm run build
```

The browser smoke test is `tests/browser-smoke.py`. It requires Python Playwright, Chromium, the frontend workspace and a production server. Run with BRIEFREADY_URL set to the deployment URL.
