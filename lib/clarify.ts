import { z } from "zod";
import type { Entry, Review, Resolution } from "./types";
import { unanswered } from "./brief";

const item = z.object({
  id: z.string().min(1).max(16),
  question: z.string().min(1).max(15000),
  details: z.array(z.string().max(3000)).max(3).optional(),
  choices: z.array(z.string().min(1).max(110)).max(3),
  priority: z.enum(["P1", "P2", "P3"]),
});
const form = z.object({
  review: z.string().min(1).max(48),
  title: z.string().min(1).max(160),
  items: z.array(item).min(1).max(60),
});
export type Questionnaire = z.infer<typeof form>;
export type Answer = { question: string; answer: string };
export type Answers = Record<string, Answer>;

export function questionnaire(
  review: Review,
  entries: Entry[],
  resolutions: Record<string, Resolution>,
  answers: Answers = {},
) {
  const forks = review.forks.filter(
    (f) => resolutions[f.id]?.status !== "confirmed",
  );
  const open = unanswered(entries, answers).filter(
    (e) => !forks.some((f) => f.question === e.question),
  );
  return {
    review: review.createdAt,
    title: review.title,
    items: [
      ...forks.map((f) => ({
        id: f.id,
        question: f.question,
        priority: "P1" as const,
        details: f.options.map((o) =>
          [
            o.includes.join(", "),
            "Excludes " + (o.excludes.join(", ") || "nothing specified"),
            "Requires " + (o.dependencies.join(", ") || "confirmation"),
          ].join(" · "),
        ),
        choices: f.options.map((o) => o.title.trim()),
      })),
      ...open.map((e) => ({
        id: e.id,
        question: e.question!,
        priority: e.priority!,
        choices: [],
      })),
    ],
  };
}
export function fragment(data: Questionnaire) {
  return encodeURIComponent(JSON.stringify(data))
    .replace(/\(/g, "%28")
    .replace(/\)/g, "%29");
}
export function readForm(hash: string): Questionnaire {
  if (hash.length > 16000) throw Error("Oversized form");
  const parsed = form.parse(JSON.parse(decodeURIComponent(hash)));
  if (
    parsed.items.some((i) => !/^([FRMC]\d+)$/.test(i.id)) ||
    new Set(parsed.items.map((i) => i.id)).size !== parsed.items.length
  )
    throw Error("Invalid questions");
  return parsed;
}
// Each reply line has a prefix, so even multiline input cannot create a new question or get stripped by chat apps.
function promptFor(q: Questionnaire["items"][number]) {
  const clean = (v: string) => v.replace(/\s+/g, " ").trim();
  return (
    "[" +
    q.id +
    "] " +
    clean(q.question) +
    (q.choices.length
      ? " (" +
        q.choices
          .map(
            (v, i) =>
              clean(v) + (q.details?.[i] ? " — " + clean(q.details[i]) : ""),
          )
          .join(" / ") +
        ")"
      : "")
  );
}
export function responseText(
  data: Questionnaire,
  values: Record<string, string>,
) {
  const blocks = data.items
    .filter((i) => values[i.id]?.trim())
    .map(
      (i) =>
        promptFor(i) +
        "\n" +
        values[i.id]
          .trim()
          .split(/\r?\n/)
          .map((line) => "| " + line)
          .join("\n"),
    );
  return ["BriefReady replies · " + data.review, ...blocks].join("\n\n");
}
export function readAnswers(
  data: Questionnaire,
  text: string,
  skipClosed = false,
) {
  if (text.length > 200000) throw Error("Oversized response");
  const [header, ...blocks] = text
    .trim()
    .replace(/\r\n?/g, "\n")
    .split(/\n{2,}/);
  if (header !== "BriefReady replies · " + data.review || !blocks.length)
    throw Error("Different review");
  const accepted: Answers = {};
  for (const block of blocks) {
    const [prompt, ...lines] = block.split("\n");
    const q = data.items.find((i) => promptFor(i) === prompt);
    if (!q && skipClosed) continue;
    if (
      !q ||
      accepted[q.id] ||
      !lines.length ||
      lines.some((line) => !/^(?:\||>)/.test(line))
    )
      throw Error("Changed question");
    const answer = lines
      .map((line) => line.replace(/^(?:\| ?|> ?)/, ""))
      .join("\n")
      .trim();
    if (
      !answer ||
      answer.length > 2000 ||
      (q.choices.length &&
        !q.choices.map((c) => c.trim()).includes(answer) &&
        !/^Other — .+/s.test(answer))
    )
      throw Error("Invalid answer");
    accepted[q.id] = { question: q.question, answer };
  }
  if (!Object.keys(accepted).length) throw Error("No matching open items");
  return accepted;
}
