# Verification report

Updated 28 December 2026. Results below are from checks run against the integrated production build unless marked as a manual UI check.

| Check | Result |
|---|---|
| Node test runner | 31 passed, 0 failed |
| Strict TypeScript check | Passed |
| Next.js production build with webpack | Passed for the full application |
| Manual local UI check | Review, evidence ledger, Scope Fork, Decision Gate, draft and clipboard copy worked on the local product |
| Automated Playwright browser script | Passed locally and on Render at 1440 × 1000 and 390 × 844, including clipboard, download, print and custom input |
| Live Gemini and Groq requests | Pending fresh server keys |
| Public deployment and incognito check | Both public links returned HTTP 200 in fresh Chromium contexts. Hosted AI request returned a labelled local fallback. |

Automated coverage includes API input validation, exact quotation offsets, missing or unsupported evidence, modality and negation, tentative features, budget and dates, instruction-like input, client replies, brief composition, and mocked Gemini extraction, critic and outage cases. Groq-only operation, quota failover, critic failover and dual outage are also covered. Both providers are mocked in integration tests; live model behavior has not been measured.

Repeat application checks from the repository root:

```bash
npm ci
npm test
npm run typecheck
npm run build
```

The browser smoke test is `tests/browser-smoke.py`. It requires Python Playwright, Chromium, the frontend workspace and a production server. Run with BRIEFREADY_URL set to the deployment URL.
