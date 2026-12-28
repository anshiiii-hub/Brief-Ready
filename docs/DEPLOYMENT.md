# Deployment

[Public app](https://briefready-25th-hour.onrender.com) · [Integration source](https://github.com/anshiiii-hub/Brief-Ready/tree/integration/round2)

Render builds integration/round2 on push in Singapore using Node 22. The free service may take time to wake. Build with `npm ci --include=dev && npm run build`, start with `npm start -- --hostname 0.0.0.0`, and check `/api/review` for HTTP 200. Render provides PORT.

Set GEMINI_API_KEY and/or GROQ_API_KEY in the Render environment and redeploy. With both enabled, an AI review can send the same client request to both providers during failover. Check the provider field in the response. A true aiAvailable value indicates a configured key only. Verify a real review using a synthetic request and check for AI mode, a supported claim with exact evidence and a semantic verdict. Local analysis stays available during outages.

After each release, run `BRIEFREADY_URL=https://briefready-25th-hour.onrender.com python3 tests/browser-smoke.py` with Playwright and its Chromium installed. If the walkthrough breaks, restore the last passing Render deployment and revert the offending change through a pull request. Switch the tracked branch to main after the candidate is accepted and merged.
