# Round 2 release checks

[Hosted runs](https://github.com/anshiiii-hub/Brief-Ready/actions/workflows/round2.yml) · [Live product](https://briefready-25th-hour.onrender.com)

On 29 and 30 December 2026, each checkpoint checks the named branch on a GitHub-hosted runner. Times are in India Standard Time. GitHub may delay or skip scheduled runs. Manual dispatch checks all four branches.

| Workstream | Branch | IST |
|---|---|---|
| Anshita · evidence | feat/evidence-evaluation | 09:00 and 15:00 |
| Mridul · backend | feat/api-reliability | 09:30 and 15:30 |
| Aryan · frontend | feat/mobile-review-navigation | 10:00 and 17:00 |
| Dhruv · integration | release/round2-review | 11:30 and 18:30 |

## Reading a result

1. Open the run summary. Match its reported SHA to the head of the intended branch. A missing branch causes a warning and a main-only check. The manual dispatch event itself points to main.
2. Verify that the relevant job passed the unit tests, TypeScript, build, desktop and mobile browser checks, and client questionnaire round trip. The provider tests use mocks. Record live provider results separately.
3. Use the main push CI result to check the integrated build. Compare the deployed revision on Render with the intended integration revision before signing off. Rerun a signed-out review and export, then verify the public source and Drive links.
4. Keep the original team leader responsible for final submission and its declarations.

The hosted workflow has read-only repository access. It cannot see local files, sign in as teammates, create commits, push, or submit the project. Prepublish real changes before a device goes offline. Avoid storing personal GitHub CLI credentials in project files or workflows.
