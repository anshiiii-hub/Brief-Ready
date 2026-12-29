import { test } from "node:test";
import assert from "node:assert/strict";
import { reviewLocally, assemble } from "../lib/engine";
import {
  entriesForReview,
  buildBrief,
  isDeliverable,
  unanswered,
  mergeDraft,
  clientSummary,
} from "../lib/brief";
import {
  questionnaire,
  responseText,
  readAnswers,
  fragment,
  readForm,
} from "../lib/clarify";
import { sessionStateSchema } from "../lib/types";

test("scope choices resolve only the matching question on shared evidence", () => {
  const r = reviewLocally("Build a fast website so customers can order cakes.");
  const es = entriesForReview(r, {
    F01: {
      forkId: "F01",
      option: 1,
      status: "confirmed",
      reply: "B",
      note: "",
    },
  });
  assert.ok(unanswered(es).some((e) => e.title === "Quality expectations"));
  assert.ok(!es.some((e) => e.title === "Ordering method"));
});
test("cost and timing preserve actual deliverable", () => {
  const r = reviewLocally("We need a website for $500 by 15 March 2027.");
  assert.deepEqual(
    r.entries.filter(isDeliverable).map((e) => e.title),
    ["We need a website"],
  );
  for (const term of ["Budget", "Timeline"])
    assert.ok(r.entries.some((e) => e.category === term));
});
test("exclusions apply to every proposed choice", () => {
  const r = reviewLocally(
    "Build a website. Customers can order cakes. No online payments.",
  );
  assert.equal(r.forks[0].options.length, 2);
  assert.ok(
    !r.forks[0].options.some((o) =>
      /payment|checkout/i.test([o.title, ...o.includes].join(" ")),
    ),
  );
  assert.doesNotMatch(r.forks[0].question, /checkout/i);
});
test("all contradictions block the quote", () => {
  const r = reviewLocally(
    "We need login. No login. We need shipping. No shipping.",
  );
  assert.equal(r.entries.filter((e) => e.category === "Conflict").length, 2);
  assert.equal(r.entries.filter(isDeliverable).length, 0);
});
test("partial analysis is explicit and blocks quoting", () => {
  const r = reviewLocally(
    Array.from({ length: 37 }, (_, i) => "Include feature " + i + ".").join(
      " ",
    ),
  );
  assert.match(r.notice || "", /partial/i);
  assert.ok(unanswered(r.entries).some((e) => e.title === "Partial analysis"));
});
test("long valid local reviews survive saving", () => {
  const request = "Customers should order cakes " + "very ".repeat(330) + ".";
  const review = reviewLocally(request);
  assert.equal(review.forks.length, 1);
  assert.equal(
    sessionStateSchema.parse({ request, review, tab: "review" }).review.request,
    request,
  );
});
test("accepted replies are absent from unresolved sections and retained once", () => {
  const r = reviewLocally("Please build a website.");
  const budget = r.entries.find((e) => e.title.startsWith("Budget"))!;
  const answers = {
    [budget.id]: { question: budget.question!, answer: "USD 4000" },
  };
  const md = buildBrief(r, r.entries, {}, {}, "", answers);
  assert.ok(!md.includes(budget.title));
  assert.equal(md.split("USD 4000").length, 2);
  assert.ok(clientSummary(r, r.entries, {}, answers).includes("USD 4000"));
});
test("merge keeps manual changes and reports simultaneous edits", () => {
  assert.deepEqual(
    mergeDraft(
      "# A\n\n## B\n1\n\n## C\n2",
      "# A\n\n## B\ncustom\n\n## C\n2",
      "# A\n\n## B\nnew\n\n## C\n3",
    ),
    { text: "# A\n\n## B\ncustom\n\n## C\n3", conflicts: ["## B"] },
  );
});
test("questionnaire validates option detail and retains alternatives for review", () => {
  const r = reviewLocally("We need an online store.");
  const data = questionnaire(r, r.entries, {});
  assert.ok(
    readForm(fragment(data)).items[0].details?.[1].includes("Shopping cart"),
  );
  const text = responseText(data, { F01: "Other — Email please" });
  assert.equal(readAnswers(data, text).F01.answer, "Other — Email please");
  assert.throws(() =>
    readAnswers(data, text.replace("Shopping cart", "Additional work")),
  );
});
test("a previously closed question cannot prevent import of remaining answers", () => {
  const r = reviewLocally("Build a website.");
  const data = questionnaire(r, r.entries, {});
  const [a, b] = data.items;
  const old = responseText(data, {
    [a.id]: "Already recorded",
    [b.id]: "New decision",
  });
  assert.deepEqual(
    Object.keys(readAnswers({ ...data, items: [b] }, old, true)),
    [b.id],
  );
});
test("AI critic cannot override an explicit condition", () => {
  const quote = "Build the website if funding comes through.";
  const r = assemble(
    quote,
    {
      title: "Website",
      candidates: [
        {
          title: "Build website",
          category: "Scope",
          kind: "confirmed",
          reason: "Agreed",
          quote,
        },
      ],
      missing: [],
      forks: [],
    },
    "ai",
    new Map([[0, { supported: true, reason: "yes" }]]),
  );
  assert.equal(r.entries[0].kind, "unclear");
  assert.equal(unanswered(r.entries).length, 1);
});

test("clientSummary includes recorded custom fork replies", () => {
  const r = reviewLocally(
    "Build a bakery website where people can order cakes.",
  );
  const f = r.forks[0];
  const summary = clientSummary(
    r,
    r.entries,
    {
      [f.id]: {
        forkId: f.id,
        option: null,
        reply: "Other — Use Shopify Buy Button",
        status: "recorded",
        note: "Custom choice",
      },
    },
    {},
  );
  assert.ok(summary.includes("Use Shopify Buy Button"));
});

test("mergeDraft ignores ## inside Original request and avoids false conflict when unchanged section removed", () => {
  const base =
    "# Site\n\n## Original request\nNeed site.\n\n## Notes\nKeep me.\n\n## Questions for the client\n- Q1";
  const current =
    "# Site\n\n## Original request\nNeed site.\n\n## Questions for the client\n- Q1";
  const latest =
    "# Site\n\n## Original request\nNeed site.\n\n## Notes\nKeep me.\n\n## Questions for the client\n- Q1\n- Q2";
  const merged = mergeDraft(base, current, latest);
  assert.equal(merged.conflicts.length, 0);
  assert.ok(merged.text.includes("- Q2"));
});
