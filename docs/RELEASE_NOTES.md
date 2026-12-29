# Round 2 release candidate

- Fixed the strict fixture type, browser selectors, notification checks and integration branch CI trigger.
- Kept Local review and manual option recording in the browser. Added cancellation while waiting for AI and checked per-client allowance before charging global AI capacity.
- Separated ordering answers from unrelated questions on the same quote. Added guards for conditions, uncertain dates, business prices, mixed deliverables, conflicting exclusions and incomplete reviews.
- Protected saved replies and drafts. Restored long local quotations after refresh and preserved malformed backups for recovery.
- Added priority filtering, compact mobile intake, option details, custom client suggestions, quotation-only forms, and matching of remaining open answers.
- Added full-draft snapshots, updates to untouched sections, a short client summary, formatted printing and a 50-case local regression benchmark.

See [verification](TEST_REPORT.md) for measured results. The scope of this release is a single-review workflow. Persistent accounts, authenticated approvals, semantic checking of every edit and conflict analysis across messages remain outside the release.
