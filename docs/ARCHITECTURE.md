# Implementation design

The application is stateless on the server except for a best-effort in-memory AI request limiter. The browser holds request, review, edits, selected options and draft in React state. No database or login is required.

1. The browser handles Local reviews without posting the request. For AI, POST /api/review validates input length and requested mode with Zod.
2. The local engine segments client text and classifies direct scope, uncertain wording, missing decision categories, exclusions and tentative suggestions. Rules adapt to common project types and ordering/booking workflows.
3. AI mode uses Gemini with Groq as a backup. It requests schema-constrained JSON, validates against Zod, repairs a schema-invalid response once and requests a second pass for semantic entailment verdicts.
4. Every source quote is located exactly within the preserved request using JavaScript string offsets. Claims without adequate verification are downgraded. AI critic failure never silently upgrades a claim.
5. Evidence entries and scope forks render in the workspace; source references link to exact spans.
6. The browser and optional compatibility endpoint POST /api/resolve recognise exact option A/B/C replies. Other language is retained for human review. This does not authenticate the client.
7. Questions groups questions by P1/P2/P3. The editable document composer includes source, requirements, deliverables, uncertainty, exclusions, scope alternatives, replies and questions.
8. The copy/export operations run client-side, with print CSS for a PDF via browser.

9. The local preview updates on input. A questionnaire at /reply carries the project title, review timestamp, prompts and option details in a URL fragment. No backend stores the form. Its link is readable by anyone who receives it. Long links may be truncated by messaging apps.
10. Imported replies must match the review timestamp, question ID, text and choices. The reviewer chooses which answers to record. This checks consistency and does not verify identity. A section comparison can update untouched text while keeping manual edits. Up to ten snapshots can be saved in one review.

## Privacy and security

The workspace can opt into browser session storage to restore a review after a refresh. Reset clears the saved state. Client questionnaire replies remain in memory until the client copies them.

The server API key is never sent to the client. No raw requests are deliberately logged. React renders user data as text. The AI prompt treats client text as untrusted data, and evidence checks provide an additional guard. Rate control is per-process and best effort. Local mode does not call any AI provider.

## Why two engines?

Local processing provides a genuine offline-to-Gemini contingency and explainable rules for basic English requests. Gemini adds flexible language understanding, while the second pass plus exact quote validation reduces unsupported confirmations. Neither mode guarantees correctness. Human verification remains necessary.
