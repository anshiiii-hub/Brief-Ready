import type { Answers } from "./clarify";
import type { Entry, Review, Resolution } from "./types";
export const priorityNames = {
  P1: "Before quotation",
  P2: "Before kickoff",
  P3: "Before sign-off",
};
const nonDeliverableCategory =
  /^(budget|pricing|cost|timeline|schedule|deadline)$/i;
export function isDeliverable(e: Entry) {
  return (
    e.kind === "confirmed" && !nonDeliverableCategory.test(e.category.trim())
  );
}
export function entriesForReview(
  review: Review,
  resolutions: Record<string, Resolution>,
) {
  const resolved = new Set<string>();
  const additions: Entry[] = [];
  for (const fork of review.forks) {
    const answer = resolutions[fork.id];
    if (answer?.status === "confirmed" && answer.option !== null) {
      const selected = fork.options[answer.option];
      if (!selected) continue;
      for (const id of fork.relatedIds) resolved.add(id);
      additions.push({
        id: fork.id + "-" + String.fromCharCode(65 + answer.option),
        title: selected.title,
        kind: "confirmed",
        category: "Recorded client decision",
        reason:
          "User recorded a specific client selection. Not independently authenticated.",
        evidence: {
          quote: answer.reply,
          start: 0,
          end: answer.reply.length,
          source: "reply",
        },
        verification: "client-reply",
      });
    }
  }
  return [...review.entries.filter((e) => !resolved.has(e.id)), ...additions];
}
export function unanswered(entries: Entry[], answers: Answers = {}) {
  const used = new Set<string>();
  return entries
    .filter((e) => {
      if (!e.question || !e.priority) return false;
      if (answers[e.id]?.question === e.question) return false;
      if (used.has(e.question)) return false;
      used.add(e.question);
      return true;
    })
    .sort((a, b) => a.priority!.localeCompare(b.priority!));
}
export function clientMessage(
  entries: Entry[],
  title: string,
  answers: Answers = {},
) {
  const questions = unanswered(entries, answers);
  if (!questions.length)
    return "Hi! Thanks for clarifying the scope. Please review the attached draft and confirm any changes before we proceed.";
  return (
    "Hi! Thanks for sharing your request for " +
    title +
    ". Before we finalise the scope and quotation, could you clarify the following?\n\n" +
    (["P1", "P2", "P3"] as const)
      .map((p) => {
        const group = questions.filter((e) => e.priority === p);
        return group.length
          ? priorityNames[p] +
              "\n" +
              group.map((e, i) => i + 1 + ". " + e.question).join("\n")
          : "";
      })
      .filter(Boolean)
      .join("\n\n") +
    "\n\nThanks! This will help us agree on an accurate brief."
  );
}
const oneLine = (s: string) => s.replace(/\s+/g, " ").trim();
export function buildBrief(
  review: Review,
  entries: Entry[],
  resolutions: Record<string, Resolution>,
  checked: Record<string, boolean>,
  questionText: string,
  answers: Answers = {},
) {
  entries = entries.filter(
    (e) => !e.question || answers[e.id]?.question !== e.question,
  );
  const format = (items: Entry[]) =>
    items.length
      ? items
          .map(
            (e) =>
              "- " +
              oneLine(e.title) +
              " [" +
              e.id +
              "]" +
              (e.evidence
                ? " — " +
                  (e.evidence.source === "reply"
                    ? "Recorded reply (unauthenticated)"
                    : "Source") +
                  " “" +
                  oneLine(e.evidence.quote) +
                  "”"
                : "") +
              "\n  " +
              oneLine(e.reason),
          )
          .join("\n")
      : "- None identified.";
  const confirmed = entries.filter((e) => e.kind === "confirmed");
  const questions = unanswered(entries, answers);
  return [
    "# " + oneLine(review.title),
    "DRAFT FOR CLIENT REVIEW · " + review.mode.toUpperCase() + " analysis",
    "## Original request",
    review.request,
    "## Confirmed requirements",
    format(confirmed),
    "## Deliverables / scope checklist",
    confirmed
      .filter(isDeliverable)
      .map(
        (e) =>
          "- [" +
          (checked[e.id] ? "x" : " ") +
          "] " +
          oneLine(e.title) +
          " [" +
          e.id +
          "]",
      )
      .join("\n") || "- [ ] Confirm deliverables with the client.",
    "## Unclear requirements",
    format(entries.filter((e) => e.kind === "unclear")),
    "## Missing decisions",
    format(entries.filter((e) => e.kind === "missing")),
    "## Exclusions",
    format(entries.filter((e) => e.kind === "excluded")),
    "## Preferences / tentative requests",
    format(entries.filter((e) => e.kind === "preference")),
    "## Scope forks & recorded replies",
    review.forks
      .map((f) => {
        const r = resolutions[f.id];
        return (
          "### " +
          oneLine(f.title) +
          "\nSource: “" +
          oneLine(f.quote) +
          "”\n" +
          f.options
            .map(
              (o, i) =>
                String.fromCharCode(65 + i) +
                ". " +
                oneLine(o.title) +
                " — " +
                o.includes.map(oneLine).join("; ") +
                (o.excludes.length
                  ? " (excludes: " + o.excludes.map(oneLine).join("; ") + ")"
                  : "") +
                (o.dependencies.length
                  ? " · Needs " + o.dependencies.map(oneLine).join(", ")
                  : ""),
            )
            .join("\n") +
          "\nStatus: " +
          (r?.status || "unresolved") +
          (r?.option != null
            ? " — option " + String.fromCharCode(65 + r.option)
            : "") +
          (r?.reply ? "\nRecorded reply: “" + oneLine(r.reply) + "”" : "")
        );
      })
      .join("\n\n") || "No forks identified.",
    ...(Object.keys(answers).length
      ? [
          "## Recorded client answers",
          Object.values(answers)
            .map((v) => "- " + oneLine(v.question) + "\n  Reply: " + v.answer)
            .join("\n"),
        ]
      : []),
    "## Questions for the client",
    questions
      .map((q) => "- [" + q.priority + "] " + oneLine(q.question!))
      .join("\n") || "No automatically identified questions.",
    "## Client message",
    questionText,
    "## Review status",
    "This is a draft. Verify all requirements, estimates, scope decisions and approval with the client. Local analysis uses rules; AI semantic verification is advisory.",
  ].join("\n\n");
}
const briefHeadings = new Set([
  "## Original request",
  "## Confirmed requirements",
  "## Deliverables / scope checklist",
  "## Unclear requirements",
  "## Missing decisions",
  "## Exclusions",
  "## Preferences / tentative requests",
  "## Scope forks & recorded replies",
  "## Recorded client answers",
  "## Questions for the client",
  "## Client message",
  "## Review status",
]);
function splitSections(s: string) {
  const parts = s.split(/\n\n(?=## )/);
  const isBrief = parts.some((p) => briefHeadings.has(p.split("\n")[0]));
  if (!isBrief) return parts;
  const out: string[] = [];
  for (const part of parts) {
    const h = part.split("\n")[0];
    if (!out.length || !h.startsWith("## ") || briefHeadings.has(h)) {
      out.push(part);
    } else {
      out[out.length - 1] += "\n\n" + part;
    }
  }
  return out;
}
// Treat hand-edited sections as indivisible. Surface conflicts instead of overwriting prose.
export function mergeDraft(base: string, current: string, latest: string) {
  if (!base)
    return {
      text: current,
      conflicts: ["Compare this version manually or regenerate a fresh draft."],
    };
  const before = splitSections(base),
    edited = splitSections(current),
    after = splitSections(latest);
  const heading = (s: string) => s.split("\n")[0];
  const conflicts: string[] = [];
  const result = edited.map((v) => {
    const name = heading(v);
    const old = before.find((x) => heading(x) === name);
    const next = after.find((x) => heading(x) === name);
    if (old === undefined || next === undefined) return v;
    if (v === old) return next;
    if (old !== next && next !== v) conflicts.push(name);
    return v;
  });
  for (let i = 0; i < after.length; i++) {
    const name = heading(after[i]);
    if (edited.some((x) => heading(x) === name)) continue;
    const old = before.find((x) => heading(x) === name);
    if (old !== undefined) {
      if (old !== after[i]) conflicts.push(name);
      continue;
    }
    const following = result.findIndex((v) =>
      after.slice(i + 1).some((x) => heading(x) === heading(v)),
    );
    result.splice(following < 0 ? result.length : following, 0, after[i]);
  }
  return { text: result.join("\n\n"), conflicts };
}
export function clientSummary(
  review: Review,
  entries: Entry[],
  resolutions: Record<string, Resolution>,
  answers: Answers,
) {
  const list = (a: string[]) =>
    a.length ? a.map((t) => "- " + oneLine(t)).join("\n") : "To be confirmed";
  const choices = review.forks.flatMap((f) => {
    const r = resolutions[f.id];
    if (!r) return [];
    if (r.status === "recorded" && r.option === null && r.reply) {
      return [
        oneLine(f.title) +
          " — Custom reply (pending review): " +
          oneLine(r.reply),
      ];
    }
    if (r.status !== "confirmed" || r.option === null) return [];
    const o = f.options[r.option];
    return o
      ? [
          o.title +
            " — " +
            o.includes.join(", ") +
            "\nOutside scope — " +
            (o.excludes.join(", ") || "To confirm") +
            "\nRequires — " +
            (o.dependencies.join(", ") || "To confirm"),
        ]
      : [];
  });
  return [
    "# " + review.title,
    "Draft for client review · Confirm scope and terms before work begins.",
    "## Requested work",
    list(
      entries
        .filter((e) => isDeliverable(e) && e.verification !== "client-reply")
        .map((e) => e.title),
    ),
    "## Budget and timing",
    list([
      ...entries
        .filter((e) => e.kind === "confirmed" && !isDeliverable(e))
        .map((e) => e.title),
      ...Object.values(answers)
        .filter((a) => /budget|launch date|calendar date/i.test(a.question))
        .map((a) => a.answer),
    ]),
    "## Exclusions",
    list(entries.filter((e) => e.kind === "excluded").map((e) => e.title)),
    ...(choices.length ? ["## Recorded choices", ...choices] : []),
    ...(Object.values(answers).some(
      (a) => !/budget|launch date|calendar date/i.test(a.question),
    )
      ? ["## Recorded answers"]
      : []),
    ...Object.values(answers)
      .filter((a) => !/budget|launch date|calendar date/i.test(a.question))
      .map((a) => a.question + "\n" + a.answer),
    "## Next steps",
    list(
      unanswered(entries, answers).map(
        (e) => priorityNames[e.priority!] + " — " + e.question,
      ),
    ),
    "Please confirm the deliverables, owners, dates and approval process in writing.",
  ].join("\n\n");
}
