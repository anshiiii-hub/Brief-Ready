import { test } from "node:test";
import assert from "node:assert/strict";
import { reviewLocally } from "../lib/engine";
import { isDeliverable } from "../lib/brief";

// Synthetic scenarios with one explicit expectation per input. This is a regression benchmark.
const groups = {
  conditional: [
    "We need a website if funding is approved.",
    "Build a store subject to client approval.",
    "Design a logo unless the board objects.",
    "Develop an app pending approval.",
    "A dashboard is contingent on investment.",
    "Build a report provided that we get access.",
    "Budget TBD.",
    "Deadline TBC.",
    "The website launch date is undecided.",
    "Our budget is not confirmed.",
  ],
  background: [
    "We sell cakes for $25.",
    "Our store sells shoes for ₹500.",
    "I charge £100 per item.",
    "We currently sell prints for €20.",
    "We sell coffee for $3.",
    "We charge 200 USD.",
    "Our shop sells cards for $2.",
    "We sell shirts for 500 INR.",
    "We sell mugs for £7.",
    "I sell photos for €30.",
  ],
  design: [
    "We need a book cover design.",
    "Design a book jacket.",
    "Build a book store.",
    "We need book illustrations.",
    "Create a book layout.",
    "Design our book club logo.",
    "We need book editing.",
    "Create a book series.",
    "We need a book launch campaign.",
    "Build a book publishing website.",
  ],
  exclusions: [
    "No login required.",
    "We don't need shipping.",
    "Skip the mobile app.",
    "Do not include a dashboard.",
    "No blog for launch.",
    "Exclude checkout.",
    "We won’t need an account.",
    "No international shipping.",
    "Omit live chat.",
    "No payment gateway.",
  ],
  mixed: [
    "Build a website for $500 by 15 March 2027.",
    "Design a logo for ₹2000.",
    "Build an app by 2027-05-01.",
    "Create a brochure for £250.",
    "Build a dashboard in two weeks.",
    "Create a report by May 12.",
    "Deliver a prototype for €300.",
    "Build a portal within 30 days.",
    "Create a video for 300 USD.",
    "Develop a platform in 6 months.",
  ],
};
for (const [group, inputs] of Object.entries(groups))
  for (const input of inputs)
    test("benchmark " + group + " · " + input, () => {
      const r = reviewLocally(input);
      const stated = r.entries.filter((e) => e.kind === "confirmed");
      if (group === "conditional")
        assert.ok(
          !stated.length &&
            r.entries.some((e) => e.kind === "unclear" && e.priority === "P1"),
        );
      if (group === "background")
        assert.ok(
          !r.forks.length &&
            r.entries.some(
              (e) => e.kind === "missing" && e.title.includes("Budget"),
            ),
        );
      if (group === "design")
        assert.ok(!r.forks.some((f) => /booking/i.test(f.title)));
      if (group === "exclusions")
        assert.ok(
          !stated.length && r.entries.some((e) => e.kind === "excluded"),
        );
      if (group === "mixed")
        assert.ok(
          stated.some(isDeliverable) && stated.some((e) => !isDeliverable(e)),
        );
      for (const e of r.entries)
        if (e.evidence)
          assert.equal(
            input.slice(e.evidence.start, e.evidence.end),
            e.evidence.quote,
          );
    });
