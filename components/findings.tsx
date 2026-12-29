"use client";
import { useEffect, useRef, useState } from "react";
import {
  ArrowUpRight,
  Check,
  CheckCircle2,
  GitBranch,
  MessageSquare,
  Minus,
  Quote,
  RotateCcw,
  TriangleAlert,
  X,
  PenLine,
} from "lucide-react";
import type { Entry, Fork, Resolution } from "@/lib/types";
import { isExactOptionReply } from "@/lib/engine";
const labels = {
  confirmed: "Confirmed",
  unclear: "Unclear",
  missing: "Missing",
  excluded: "Excluded",
  preference: "Tentative",
} as const;
const statuses = {
  quoted: "Exact source",
  semantic: "Semantic check passed",
  review: "Needs review",
  missing: "No source claim",
  edited: "User edited",
  "client-reply": "Recorded reply",
};
export function EntryRow({
  e,
  selected,
  answered,
  edited,
  onSelect,
  onEdit,
  onRevert,
}: {
  e: Entry;
  selected: boolean;
  answered?: boolean;
  edited?: boolean;
  onSelect: () => void;
  onEdit: (v: string) => void;
  onRevert: () => void;
}) {
  const [editing, setEditing] = useState(false);
  const [value, setValue] = useState(e.title);
  const inputRef = useRef<HTMLInputElement>(null);
  const editBtnRef = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (editing) inputRef.current?.focus();
  }, [editing]);
  function closeEdit() {
    setEditing(false);
    requestAnimationFrame(() => editBtnRef.current?.focus());
  }
  return (
    <article className={"entry " + e.kind + (selected ? " selected" : "")}>
      <div className="entry-marker">
        {e.kind === "confirmed" ? (
          <CheckCircle2 size={19} />
        ) : e.kind === "unclear" ? (
          <TriangleAlert size={19} />
        ) : e.kind === "missing" ? (
          <Minus size={19} />
        ) : e.kind === "excluded" ? (
          <X size={19} />
        ) : (
          <GitBranch size={19} />
        )}
      </div>
      <div className="entry-main">
        <div className="entry-meta">
          <span className={"entry-status " + e.kind}>
            {e.verification === "client-reply"
              ? "Client selected"
              : e.kind === "confirmed"
                ? "Stated in request"
                : labels[e.kind]}
          </span>
          <span className="entry-id">{e.id}</span>
          <span className="entry-id">{e.category}</span>
          {e.priority && (
            <span className={"priority " + e.priority}>{e.priority}</span>
          )}
          {answered && <span className="tiny-badge">Answered</span>}
        </div>
        {editing ? (
          <form
            className="edit-field"
            onSubmit={(ev) => {
              ev.preventDefault();
              if (value.trim()) {
                onEdit(value.trim());
                closeEdit();
              }
            }}
          >
            <input
              ref={inputRef}
              aria-label="Edit finding"
              value={value}
              onChange={(ev) => setValue(ev.target.value)}
              maxLength={240}
            />
            <button type="submit" className="secondary">
              Save
            </button>
            <button
              type="button"
              className="iconBtn"
              onClick={closeEdit}
              aria-label="Cancel edit"
            >
              <X size={16} />
            </button>
          </form>
        ) : (
          <div className="entry-title">
            <h4>{e.title}</h4>
            <button
              ref={editBtnRef}
              type="button"
              className="iconBtn edit-icon"
              aria-label={"Edit " + e.title}
              onClick={() => {
                setValue(e.title);
                setEditing(true);
              }}
            >
              <PenLine size={14} />
            </button>
            {edited && (
              <button
                type="button"
                className="link-button revert-btn"
                aria-label={"Revert " + e.title}
                onClick={onRevert}
              >
                <RotateCcw size={12} /> Revert
              </button>
            )}
          </div>
        )}
        <p>{e.reason}</p>
        {e.evidence ? (
          <button type="button" className="quote-pill" onClick={onSelect}>
            <Quote size={15} />
            <span>“{e.evidence.quote}”</span>
            <ArrowUpRight size={15} />
          </button>
        ) : (
          <span className="no-quote">
            — No original quote required / available
          </span>
        )}
        {e.question && (
          <div className="entry-question">
            <MessageSquare size={14} />
            {e.question}
          </div>
        )}
      </div>
      <div className="entry-verification">
        <span
          className={
            e.verification === "semantic" || e.verification === "quoted"
              ? "verify good"
              : "verify"
          }
        >
          {e.verification === "semantic" || e.verification === "quoted" ? (
            <Check size={13} />
          ) : (
            <span className="verify-dot" />
          )}
          {statuses[e.verification]}
        </span>
      </div>
    </article>
  );
}
export function ForkCard({
  fork,
  value,
  onRequestOverwrite,
  onChange,
}: {
  fork: Fork;
  value?: Resolution;
  onRequestOverwrite: (fn: () => void) => void;
  onChange: (r: Resolution) => void;
}) {
  const [reply, setReply] = useState(value?.reply || "");
  const [custom, setCustom] = useState(
    value?.option === null && Boolean(value?.reply),
  );
  const replyInputRef = useRef<HTMLTextAreaElement>(null);
  const selected = value?.option ?? null;
  useEffect(() => {
    setReply(value?.reply || "");
    setCustom(value?.option === null && Boolean(value?.reply));
  }, [value?.reply, value?.option]);
  function record() {
    if ((selected === null && !custom) || !reply.trim()) return;
    const confirmed = selected !== null && isExactOptionReply(reply, selected);
    const apply = () =>
      onChange({
        forkId: fork.id,
        option: selected,
        reply: reply.trim(),
        status: confirmed ? "confirmed" : "recorded",
        note: confirmed
          ? "Option recorded by reviewer. Sender unauthenticated."
          : custom && selected === null
            ? "Custom client reply retained for review."
            : "Free text retained for review.",
      });
    if (value?.reply && value.reply !== reply.trim()) onRequestOverwrite(apply);
    else apply();
  }
  function chooseOption(i: number) {
    if (selected === i && !custom) return;

    const apply = () => {
      setCustom(false);
      onChange({
        forkId: fork.id,
        option: i,
        reply: "",
        status: "proposed",
        note: "Freelancer-proposed option",
      });
      setReply("");
    };
    if (
      value?.reply &&
      (value.status === "confirmed" || value.status === "recorded")
    ) {
      onRequestOverwrite(apply);
      return;
    }
    apply();
  }
  return (
    <article className="fork">
      <div className="fork-top">
        <div>
          <span className="kicker">{fork.id} / DECISION REQUIRED</span>
          <h3>{fork.title}</h3>
        </div>
        <span
          className={
            "status-state " + (value?.status === "confirmed" ? "good" : "warn")
          }
        >
          <span className="status-dot" />
          {value?.status === "confirmed"
            ? "Reply confirmed"
            : value?.status === "recorded"
              ? "Reply pending review"
              : value?.status === "proposed"
                ? "Proposed"
                : "Unresolved"}
        </span>
      </div>
      <blockquote>
        <Quote size={16} /> “{fork.quote}”
      </blockquote>
      <p>{fork.reason}</p>
      <div className="fork-options">
        {fork.options.map((o, i) => (
          <button
            type="button"
            className={"fork-option " + (selected === i ? "chosen" : "")}
            key={o.title}
            aria-pressed={selected === i}
            onClick={() => chooseOption(i)}
          >
            <div className="option-top">
              <span className="option-letter">
                {String.fromCharCode(65 + i)}
              </span>
              <span className="option-complexity">
                {o.complexity} complexity
              </span>
              {selected === i && <CheckCircle2 size={17} />}
            </div>
            <h4>{o.title}</h4>
            <span className="kicker">INCLUDES</span>
            {o.includes.map((v) => (
              <span className="option-item" key={v}>
                <Check size={14} />
                {v}
              </span>
            ))}
            <span className="kicker">EXCLUDES</span>
            {o.excludes.map((v) => (
              <span className="option-item exclusion" key={v}>
                <Minus size={14} />
                {v}
              </span>
            ))}
            <span className="kicker">DEPENDENCIES</span>
            <span className="option-item">
              {o.dependencies.join(" · ") || "To confirm"}
            </span>
          </button>
        ))}
      </div>
      <div className="fork-reply">
        <strong>Record actual client response</strong>
        <p>
          Send the options to the client first. An exact A/B/C reply is
          recognised; free text is retained for manual review, never treated as
          approval.
        </p>
        <textarea
          ref={replyInputRef}
          aria-label="Client response"
          maxLength={2000}
          value={reply}
          onChange={(e) => setReply(e.target.value)}
          disabled={selected === null && !custom}
          placeholder={
            selected === null && !custom
              ? "Select a proposed option or click Custom / unresolved"
              : custom
                ? "Paste or type the client’s custom choice…"
                : "Paste response, e.g. Option A"
          }
          rows={2}
        />
        <div className="reply-actions">
          <button
            type="button"
            className="secondary"
            aria-pressed={custom}
            onClick={() => {
              const reopen = () => {
                setCustom(true);
                setReply("");
                onChange({
                  forkId: fork.id,
                  option: null,
                  reply: "",
                  status: "proposed",
                  note: "Ask the client for a custom alternative.",
                });
                requestAnimationFrame(() => replyInputRef.current?.focus());
              };
              if (value?.reply) onRequestOverwrite(reopen);
              else reopen();
            }}
          >
            Custom / unresolved
          </button>
          <button
            type="button"
            className="primary small"
            disabled={(selected === null && !custom) || reply.trim().length < 1}
            onClick={record}
          >
            <Check size={15} /> Record response
          </button>
        </div>
        {value?.reply && (
          <p className="reply-note">
            <strong>Recorded:</strong> “{value.reply}” · {value.note}
          </p>
        )}
      </div>
    </article>
  );
}
