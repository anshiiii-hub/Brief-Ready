"""Select exact published commits. These checks never use personal logins."""
from datetime import datetime, timezone, timedelta
import json
import os
import subprocess

ROUTES = {
    "30 3,9 29,30 12 *": ("Anshita", "feat/evidence-evaluation"),
    "0 4,10 29,30 12 *": ("Mridul", "feat/api-reliability"),
    "30 4,11 29,30 12 *": ("Aryan", "feat/mobile-review-navigation"),
    "0 6,13 29,30 12 *": ("Dhruv", "release/round2-review"),
}


def select(schedule, now, refs):
    if schedule and not ("2026-12-29" <= now.date().isoformat() <= "2026-12-30"):
        return []
    if schedule and now.isoformat()[:16] >= "2026-12-30T20:00":
        return []
    targets = []
    for owner, intended in ([ROUTES[schedule]] if schedule else ROUTES.values()):
        branch = intended if intended in refs else "main"
        targets.append(dict(owner=owner, branch=branch, intended=intended, sha=refs[branch]))
    return targets


if __name__ == "__main__":
    now = datetime.now(timezone(timedelta(hours=5, minutes=30)))
    data = subprocess.check_output([
        "gh", "api", "--paginate", "--slurp",
        "repos/" + os.environ["GITHUB_REPOSITORY"] + "/branches?per_page=100",
    ])
    refs = {row["name"]: row["commit"]["sha"] for page in json.loads(data) for row in page}
    targets = select(os.environ.get("SCHEDULE"), now, refs)
    with open(os.environ["GITHUB_STEP_SUMMARY"], "a") as report:
        for target in targets:
            if target["branch"] != target["intended"]:
                print(f"::warning::{target['owner']} has no published {target['intended']}. Checking main only.")
            print("- {owner} requested `{intended}`, testing `{branch}` at `{sha}`.".format(**target), file=report)
        print("These read-only checks do not publish changes.", file=report)
    with open(os.environ["GITHUB_OUTPUT"], "a") as output:
        print("targets=" + json.dumps(targets), file=output)
