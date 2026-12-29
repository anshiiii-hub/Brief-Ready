"use client";
import { useMemo, useState } from "react";
import {
  ArrowRight,
  Check,
  GitBranch,
  Quote,
  ScanLine,
  ShieldCheck,
} from "lucide-react";
import { reviewLocally } from "@/lib/engine";
import { unanswered } from "@/lib/brief";
export function ScopePreview({
  request,
  run,
  loading,
  ai,
}: {
  request: string;
  run: () => void;
  loading: boolean;
  ai: boolean;
}) {
  const preview = useMemo(
    () => (request.trim().length >= 12 ? reviewLocally(request) : null),
    [request],
  );
  const [choice, setChoice] = useState<string>();
  const fork = preview?.forks[0];
  const safeChoice = Math.max(
    0,
    fork?.options.findIndex((option) => option.title === choice) ?? 0,
  );
  const selected = fork?.options[safeChoice];
  const open = preview ? unanswered(preview.entries) : [];
  const first = preview?.entries.find(
    (e) => e.kind === "confirmed" && e.evidence,
  );
  const quote =
    fork?.quote ||
    first?.evidence?.quote ||
    preview?.entries[0]?.evidence?.quote;
  return (
    <section className="instant">
      <div className="blueprint">
        <div className="blueprint-bar">
          <b>
            <i /> LIVE LOCAL PREVIEW
          </b>
          <span>{preview?.title || "New project"}</span>
        </div>
        {!preview ? (
          <div className="lead-quote">
            <ScanLine size={30} />
            <h3>Start with a client message.</h3>
            <p>
              Enter at least 12 characters or choose a sample to see the scope
              take shape.
            </p>
          </div>
        ) : (
          <>
            <div className="lead-quote">
              <Quote size={23} />
              <h3>{quote || preview.title}</h3>
            </div>
            {fork ? (
              <>
                <svg
                  className="paths"
                  viewBox="0 0 600 58"
                  preserveAspectRatio="none"
                  aria-hidden="true"
                >
                  <path
                    d="M300 0 V11 Q300 28 282 28 H168 Q150 28 150 46 V58 M300 0 V11 Q300 28 318 28 H432 Q450 28 450 46 V58"
                    fill="none"
                    stroke="#8fa8d6"
                    strokeWidth="1.5"
                  />
                  <circle cx="300" cy="6" r="4" fill="#e8b949" />
                </svg>
                <div className="routes">
                  {fork.options.map((o, i) => (
                    <button
                      key={o.title}
                      aria-pressed={selected === o}
                      onClick={() => setChoice(o.title)}
                    >
                      <span>
                        <b>{String.fromCharCode(65 + i)}</b> {o.complexity}{" "}
                        complexity
                      </span>
                      <strong>{o.title}</strong>
                    </button>
                  ))}
                </div>
              </>
            ) : (
              <div className="nofork">
                <ShieldCheck size={18} />
                {first
                  ? "Direct request found"
                  : "Review the original wording"}{" "}
                · {open.length} open questions
              </div>
            )}
          </>
        )}
      </div>
      {selected ? (
        <div className="impact">
          <div className="impact-head">
            <GitBranch size={18} />
            <strong>
              What changes with option {String.fromCharCode(65 + safeChoice)}?
            </strong>
          </div>
          <div className="impact-cols">
            <div>
              <b>Included</b>
              {selected.includes.map((v) => (
                <span key={v}>
                  <Check size={14} />
                  {v}
                </span>
              ))}
            </div>
            <div>
              <b>Outside scope</b>
              {selected.excludes.map((v) => (
                <span key={v}>− {v}</span>
              ))}
            </div>
          </div>
        </div>
      ) : (
        <div className="impact">
          <h3>{preview ? "Ask before quoting" : "From request to brief"}</h3>
          {open.length ? (
            open.slice(0, 2).map((q) => <p key={q.id}>{q.question}</p>)
          ) : (
            <p>
              Inspect the original evidence, clarify decisions with your client
              and export an editable brief.
            </p>
          )}
        </div>
      )}
      <div className="runbar">
        <div>
          <strong>
            {preview
              ? open.filter((q) => q.priority === "P1").length +
                " questions before quoting"
              : "Ready when you are"}
          </strong>
          <small>
            {loading
              ? "Review in progress…"
              : "Preview only. Choose again in the full review."}
          </small>
        </div>
        <button
          className="primary"
          onClick={run}
          disabled={!preview || loading}
        >
          {loading ? "Reviewing…" : ai ? "Run AI review" : "Open full review"}{" "}
          <ArrowRight size={16} />
        </button>
      </div>
    </section>
  );
}
