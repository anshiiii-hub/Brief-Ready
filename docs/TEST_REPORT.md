# Verification report

Updated 28 December 2026. Results below are from checks run against the current backend branch unless marked as a manual UI check.

| Check | Result |
|---|---|
| Node test runner | 24 passed, 0 failed |
| Strict TypeScript check | Passed |
| Next.js production build with webpack | Passed for the API-only backend branch |
| Manual local UI check | Review, evidence ledger, Scope Fork, Decision Gate, draft and clipboard copy worked on the local product |
| Automated Playwright browser script | Not run against this branch; the frontend workspace is not included |
| Live Gemini request | Not run; no API key was supplied |
| Public deployment and incognito check | Pending |

Automated coverage includes API input validation, exact quotation offsets, missing or unsupported evidence, modality and negation, tentative features, budget and dates, instruction-like input, client replies, brief composition, and mocked Gemini extraction, critic and outage cases. The provider is mocked in integration tests; live model behavior has not been measured.

Repeat backend checks from the repository root:

```bash
npm ci
npm test
npm run typecheck
npm run build
```

The browser smoke test is `tests/browser-smoke.py`. It requires Python Playwright, Chromium, the frontend workspace and a production server. Run it after the UI branch has been integrated.
