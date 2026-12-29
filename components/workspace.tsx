"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowDownToLine,
  ArrowRight,
  BookOpen,
  Check,
  CheckCircle2,
  ChevronRight,
  Clipboard,
  Copy,
  FileCheck2,
  FileText,
  GitBranch,
  LoaderCircle,
  MessageSquare,
  Minus,
  Plus,
  Quote,
  ScanLine,
  ShieldCheck,
  Sparkles,
  TriangleAlert,
  X,
  Printer,
  PenLine,
} from "lucide-react";
import { EntryRow, ForkCard } from "./findings";
import { ScopePreview } from "./scope-preview";
import { Handoff } from "./clarify";
import { questionnaire, type Answers } from "@/lib/clarify";
import { examples } from "@/lib/examples";
import {
  sessionStateSchema,
  type Entry,
  type Review,
  type Resolution,
} from "@/lib/types";
import { reviewLocally } from "@/lib/engine";
import { PrintBrief } from "./print-brief";
import {
  clientSummary,
  mergeDraft,
  isDeliverable,
  buildBrief,
  clientMessage,
  entriesForReview,
  priorityNames,
  unanswered,
} from "@/lib/brief";
import { copyText } from "@/lib/copy";
type Tab = "review" | "forks" | "questions" | "brief";
const labels = {
  confirmed: "Confirmed",
  unclear: "Unclear",
  missing: "Missing",
  excluded: "Excluded",
  preference: "Tentative",
} as const;

const tabs = [
  { id: "review", label: "Evidence", icon: ScanLine },
  { id: "forks", label: "Scope options", icon: GitBranch },
  { id: "questions", label: "Questions", icon: MessageSquare },
  { id: "brief", label: "Draft", icon: FileText },
] as const;
type ConfirmState = {
  title: string;
  body: string;
  actionLabel: string;
  onConfirm: () => void;
} | null;

export default function Workspace() {
  const [request, setRequest] = useState(examples[0].request);
  const [mode, setMode] = useState<"local" | "ai">("local");
  const [aiAvailable, setAiAvailable] = useState(false);
  const [review, setReview] = useState<Review | null>(null);
  const [loading, setLoading] = useState(false);
  const retryButton = useRef<HTMLButtonElement>(null);
  const [error, setError] = useState("");
  const [tab, setTab] = useState<Tab>("review");
  const [filter, setFilter] = useState<"all" | Entry["kind"]>("all");
  const [selected, setSelected] = useState<Entry | null>(null);
  const [resolutions, setResolutions] = useState<Record<string, Resolution>>(
    {},
  );
  const [answers, setAnswers] = useState<Answers>({});
  const [checked, setChecked] = useState<Record<string, boolean>>({});
  const [entryEdits, setEntryEdits] = useState<Record<string, string>>({});
  const controller = useRef<AbortController | null>(null);
  const [blockersOnly, setBlockersOnly] = useState(false);
  const [summary, setSummary] = useState(false);
  const [draftBase, setDraftBase] = useState<string | null>(null);
  const [history, setHistory] = useState<
    { text: string; base: string | null }[]
  >([]);
  const [mergeConflict, setMergeConflict] = useState("");
  const [recovery, setRecovery] = useState("");
  const [draftOverride, setDraftOverride] = useState<string | null>(null);
  const [questionOverride, setQuestionOverride] = useState<string | null>(null);
  const [toast, setToast] = useState("");
  const [mobileSource, setMobileSource] = useState(false);
  const guide = useRef<HTMLDialogElement>(null);
  const [step, setStep] = useState(0);
  const guideSteps = [
    {
      title: "Start with a client request",
      body: "Try the bakery example or paste a message. Choose Local to keep the text in your browser. AI can send it to Gemini or Groq.",
      example:
        "“People should be able to order cakes.” What does ordering mean here?",
    },
    {
      title: "Check the evidence",
      body: "Select a quotation to highlight its source. Check what the client explicitly asked for and what still needs clarification.",
      example:
        "“Before wedding season” gives you a timing constraint. Ask for a calendar date before promising delivery.",
    },
    {
      title: "Compare the scope options",
      body: "Compare what each option includes and excludes. Selecting an option proposes it. Enter the client’s actual reply and choose Record response.",
      example:
        "A WhatsApp enquiry needs manual follow-up. Full checkout adds a cart, payment integration and order management.",
    },
    {
      title: "Ask the client",
      body: "Open Client Q&A and preview the form. Anyone with the link can read it. Keep the review open, paste the returned answers and choose Check answers. Verify the sender before recording selected replies.",
      example:
        "Ask for a launch date and whether customers need pickup, delivery or both.",
    },
    {
      title: "Edit and export your draft",
      body: "Check the deliverables and edit the draft. Use Client summary for a shorter version. Download Markdown or print to PDF before closing the tab.",
      example:
        "Keep on refresh preserves this review in the same tab. Export a copy for your records.",
    },
  ];
  const currentStep = guideSteps[step];
  const canTrySample =
    !review && !loading && mode === "local" && request === examples[0].request;
  const destination = tabs[step - 1];
  function openGuideStep() {
    guide.current?.close();
    if (canTrySample) {
      analyze();
      return;
    }
    if (!review || !destination) {
      document.getElementById("request")?.focus();
      return;
    }
    go(destination.id);
    tabRefs.current[destination.id]?.focus();
  }
  const [keep, setKeep] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [confirmState, setConfirmState] = useState<ConfirmState>(null);
  const confirmRef = useRef<HTMLDialogElement>(null);
  const tabRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  const storageKey = "briefready:review:v1";
  useEffect(() => {
    if (confirmState) confirmRef.current?.showModal();
    else if (confirmRef.current?.open) confirmRef.current.close();
  }, [confirmState]);
  useEffect(() => {
    try {
      const raw = sessionStorage.getItem(storageKey);
      if (raw) {
        const parsed = sessionStateSchema.safeParse(JSON.parse(raw));
        if (!parsed.success) {
          setRecovery(raw);
          return;
        }
        const saved = parsed.data;
        setHistory(
          saved.history.map((h) =>
            typeof h === "string" ? { text: h, base: null } : h,
          ),
        );
        setDraftBase(saved.draftBase);
        setRequest(saved.request);
        setReview(saved.review);
        setResolutions(saved.resolutions);
        setAnswers(saved.answers);
        setChecked(saved.checked);
        setEntryEdits(saved.entryEdits);
        setDraftOverride(saved.draftOverride);
        setQuestionOverride(saved.questionOverride);
        setTab(saved.tab);
        setKeep(true);
        setToast("Restored this tab’s review");
      }
    } catch {
      try {
        setRecovery(sessionStorage.getItem(storageKey) || "");
      } catch {}
      setToast("Saved review could not be restored.");
    }
    setMounted(true);
  }, []);
  useEffect(() => {
    if (!mounted || recovery) return;
    try {
      if (!keep || !review) {
        sessionStorage.removeItem(storageKey);
        return;
      }
      const snapshot = {
        request,
        review,
        resolutions,
        answers,
        checked,
        entryEdits,
        draftBase,
        history: history.map((h) => h.text),
        draftOverride,
        questionOverride,
        tab,
      };
      if (!sessionStateSchema.safeParse(snapshot).success) {
        setError("This review cannot be saved. Export before leaving.");
        return;
      }
      sessionStorage.setItem(storageKey, JSON.stringify(snapshot));
    } catch {
      if (keep) {
        setError("Unable to update the saved review. Export before leaving.");
      }
    }
  }, [
    mounted,
    recovery,
    history,
    draftBase,
    keep,
    request,
    review,
    resolutions,
    answers,
    checked,
    entryEdits,
    draftOverride,
    questionOverride,
    tab,
  ]);
  useEffect(() => {
    fetch("/api/review", { cache: "no-store" })
      .then((r) => r.json())
      .then((d) => setAiAvailable(Boolean(d.aiAvailable)))
      .catch(() => {});
  }, []);
  useEffect(() => {
    if (!toast) return;
    const id = setTimeout(() => setToast(""), 2600);
    return () => clearTimeout(id);
  }, [toast]);
  const entries = useMemo(
    () =>
      review
        ? entriesForReview(review, resolutions).map((e) => {
            if (entryEdits[e.id] === undefined) return e;
            const editedTitle = entryEdits[e.id];
            if (e.kind === "missing") {
              return {
                ...e,
                title: editedTitle,
                verification: "edited" as const,
              };
            }
            return {
              ...e,
              title: editedTitle,
              verification: "edited" as const,
              reason:
                e.kind === "confirmed"
                  ? "Edited by the user; original quote no longer covers the edited wording."
                  : "Edited by the user; evidence no longer establishes the edited claim.",
              question:
                "Can the client confirm the edited wording for “" +
                editedTitle +
                "”?",
              priority: "P1" as const,
            };
          })
        : [],
    [review, resolutions, entryEdits],
  );
  const form = useMemo(
    () =>
      review ? questionnaire(review, entries, resolutions, answers) : null,
    [review, entries, resolutions, answers],
  );
  function recordAnswers(incoming: Answers) {
    if (!review) return;
    const saved: Answers = {};
    const choices: Record<string, Resolution> = {};
    for (const [id, row] of Object.entries(incoming)) {
      const fork = review.forks.find((f) => f.id === id);
      if (!fork) {
        saved[id] = row;
        continue;
      }
      const option = fork.options.findIndex(
        (o) => o.title.trim() === row.answer,
      );
      if (option < 0)
        choices[id] = {
          forkId: id,
          option: null,
          reply: row.answer,
          status: "recorded",
          note: "Alternative requested. Clarify before quoting.",
        };
      else
        choices[id] = {
          forkId: id,
          option,
          reply: row.answer,
          status: "confirmed",
          note: "Questionnaire selection reviewed by the user.",
        };
    }
    const apply = () => {
      setAnswers((old) => ({ ...old, ...saved }));
      setResolutions((old) => ({ ...old, ...choices }));
      setSelected(null);
      setFilter("all");
      go("questions");
      setToast("Selected answers recorded");
    };
    if (Object.keys(choices).some((id) => resolutions[id]?.reply)) {
      setConfirmState({
        title: "Replace recorded answers?",
        body: "One or more options already have a reply. Replacing it will remove the previous wording.",
        actionLabel: "Replace answers",
        onConfirm: () => {
          setConfirmState(null);
          apply();
        },
      });
    } else apply();
  }
  const questions = useMemo(
    () => unanswered(entries, answers),
    [entries, answers],
  );
  const questionText =
    questionOverride ??
    (review ? clientMessage(entries, review.title, answers) : "");
  const generated = useMemo(
    () =>
      review
        ? buildBrief(
            review,
            entries,
            resolutions,
            checked,
            questionText,
            answers,
          )
        : "",
    [review, entries, resolutions, checked, questionText, answers],
  );
  const draft = draftOverride ?? generated;
  const concise = useMemo(
    () => (review ? clientSummary(review, entries, resolutions, answers) : ""),
    [review, entries, resolutions, answers],
  );
  const output = summary ? concise : draft;
  const changed = draftOverride !== null && draftBase !== generated;
  function checkpoint() {
    setHistory((h) =>
      [
        { text: draft, base: draftBase },
        ...h.filter((v) => v.text !== draft),
      ].slice(0, 10),
    );
  }
  function restore(item: { text: string; base: string | null }) {
    checkpoint();
    setDraftBase(item.base ?? generated);
    setDraftOverride(item.text);
    setMergeConflict("");
    setSummary(false);
  }
  const dirty = !!(
    Object.keys(answers).length ||
    Object.keys(resolutions).length ||
    draftOverride !== null ||
    questionOverride !== null ||
    Object.keys(entryEdits).length ||
    Object.values(checked).some(Boolean) ||
    history.length
  );
  useEffect(() => {
    if (!dirty || (keep && !error)) return;
    function warn(e: BeforeUnloadEvent) {
      e.preventDefault();
    }
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty, keep, error]);
  const openEntries = entries.filter(
    (e) => !e.question || answers[e.id]?.question !== e.question,
  );
  const counts = {
    confirmed: entries.filter((e) => e.kind === "confirmed").length,
    unclear: openEntries.filter((e) => e.kind === "unclear").length,
    missing: openEntries.filter((e) => e.kind === "missing").length,
    excluded: entries.filter((e) => e.kind === "excluded").length,
    preference: entries.filter((e) => e.kind === "preference").length,
  };
  const blockers = form?.items.filter((q) => q.priority === "P1").length || 0;
  const pendingForks =
    review?.forks.filter((f) => resolutions[f.id]?.status !== "confirmed")
      .length || 0;
  const stale = Boolean(review && review.request !== request);
  const currentState =
    blockers || pendingForks
      ? "Needs clarification"
      : questions.some((q) => q.priority === "P2")
        ? "Quotation review"
        : "Kickoff review";
  const displayed = (filter === "all" ? entries : openEntries)
    .filter(
      (e) =>
        (filter === "all" || e.kind === filter) &&
        (!blockersOnly ||
          (e.priority === "P1" &&
            !!e.question &&
            answers[e.id]?.question !== e.question)),
    )
    .sort((a, b) => Number(b.priority === "P1") - Number(a.priority === "P1"));
  async function runAnalyze() {
    if (loading) return;
    setError("");
    if (request.trim().length < 12) {
      setError("Paste a client request with at least 12 characters.");
      return;
    }
    setLoading(true);
    try {
      controller.current = new AbortController();
      let value: Review;
      if (mode === "local") value = reviewLocally(request);
      else {
        const signal = AbortSignal.any([
          controller.current.signal,
          AbortSignal.timeout(55000),
        ]);
        const response = await fetch("/api/review", {
          signal,
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ request, mode }),
        });
        const payload = await response.json();
        if (!response.ok) throw new Error(payload.error || "Review failed.");
        value = payload;
      }
      setBlockersOnly(false);
      setHistory([]);
      setDraftBase(null);
      setMergeConflict("");
      setSummary(false);
      setReview(value);
      setKeep(false);
      setTab("review");
      setFilter("all");
      setSelected(null);
      setResolutions({});
      setAnswers({});
      setEntryEdits({});
      setChecked({});
      setDraftOverride(null);
      setQuestionOverride(null);
      setToast(
        mode === "ai" && value.mode === "local"
          ? "AI unavailable — local audit ready"
          : "Review complete",
      );
      requestAnimationFrame(() => {
        const evidenceTab = tabRefs.current.review;
        if (!evidenceTab) return;
        evidenceTab.focus({ preventScroll: true });
        if (window.matchMedia("(max-width: 800px)").matches) {
          document
            .getElementById("results")
            ?.scrollIntoView({ block: "start" });
        } else {
          evidenceTab.scrollIntoView({ block: "nearest" });
        }
      });
    } catch (e) {
      // Disabling the launch button or removing Cancel can leave focus on the body.
      requestAnimationFrame(() => {
        if (document.activeElement === document.body)
          retryButton.current?.focus();
      });
      setError(
        controller.current?.signal.aborted
          ? "Review cancelled."
          : e instanceof Error
            ? e.message
            : "Review failed. Try again.",
      );
    } finally {
      setLoading(false);
    }
  }
  function analyze() {
    if (review && dirty) {
      setConfirmState({
        title: "Start a new analysis?",
        body: "This will replace your current answers, fork selections, and draft edits.",
        actionLabel: "Replace and re-review",
        onConfirm: () => {
          setConfirmState(null);
          void runAnalyze();
        },
      });
      return;
    }
    void runAnalyze();
  }
  function clearWorkspace() {
    setHistory([]);
    setSummary(false);
    setDraftBase(null);
    setMode("local");
    setKeep(false);
    setRequest("");
    setReview(null);
    setSelected(null);
    setResolutions({});
    setAnswers({});
    setEntryEdits({});
    setChecked({});
    setDraftOverride(null);
    setQuestionOverride(null);
    setTab("review");
    setError("");
  }
  function reset() {
    if (
      keep ||
      dirty ||
      (!review && request !== examples[0].request && request.trim())
    ) {
      setConfirmState({
        title: "Start a new review?",
        body: "This clears the saved review in this tab and resets your answers and edits.",
        actionLabel: "Clear review",
        onConfirm: () => {
          setConfirmState(null);
          clearWorkspace();
        },
      });
      return;
    }
    clearWorkspace();
  }
  async function copy(value: string, label: string) {
    try {
      await copyText(value);
      setToast(label + " copied");
    } catch {
      setToast("Clipboard unavailable — select text and copy manually.");
    }
  }
  function download() {
    const blob = new Blob([output], { type: "text/markdown;charset=utf-8" });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = summary ? "briefready-client.md" : "briefready-draft.md";
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 1000);
    setToast("Markdown exported");
  }
  function go(next: Tab) {
    requestAnimationFrame(() => {
      const el = document.getElementById("results");
      if (el && el.getBoundingClientRect().top < 0)
        el.scrollIntoView({ block: "start" });
    });
    setTab(next);
    setBlockersOnly(false);
    setSelected(null);
    if (next !== "review") setFilter("all");
  }
  function onTabKeyDown(e: React.KeyboardEvent, index: number) {
    const order = tabs.map((t) => t.id);
    let nextIndex = -1;
    if (e.key === "ArrowRight") nextIndex = (index + 1) % order.length;
    else if (e.key === "ArrowLeft")
      nextIndex = (index - 1 + order.length) % order.length;
    else if (e.key === "Home") nextIndex = 0;
    else if (e.key === "End") nextIndex = order.length - 1;
    if (nextIndex < 0) return;
    e.preventDefault();
    const nextTab = order[nextIndex];
    go(nextTab);
    tabRefs.current[nextTab]?.focus();
  }
  const proofDialog = useRef<HTMLDialogElement>(null);
  function select(e: Entry) {
    setSelected(e);
    setMobileSource(true);
    requestAnimationFrame(() => {
      const mobile = window.matchMedia("(max-width:800px)").matches;
      const box = mobile
        ? proofDialog.current
        : document.getElementById("source-proof");
      if (mobile) proofDialog.current?.showModal();
      (box?.querySelector("mark") || box)?.scrollIntoView({
        block: "center",
        behavior: "instant",
      });
    });
  }
  const evidence =
    selected?.evidence?.source === "request" ? selected.evidence : null;
  const activeRequest = review?.request || request;
  return (
    <div className="app">
      <header className="topbar">
        <a href="/" className="brand" aria-label="BriefReady home">
          <span className="brandmark">
            <ScanLine size={22} strokeWidth={2.8} />
          </span>
          <span>
            brief<span className="brand-accent">ready.</span>
          </span>
        </a>
        <div className="headerCenter">
          <span className="team">THE 25TH HOUR</span>
          <span className="headsep" />
          <span>Scope intelligence workspace</span>
        </div>
        <div className="headerActions">
          <button
            type="button"
            aria-label="Guide"
            className="ghost help-btn"
            aria-haspopup="dialog"
            onClick={() => {
              setStep(review ? tabs.findIndex((t) => t.id === tab) + 1 : 0);
              guide.current?.showModal();
            }}
          >
            <BookOpen size={15} /> <span>Guide</span>
          </button>
          <button
            type="button"
            className="ghost"
            disabled={loading}
            onClick={reset}
          >
            <Plus size={16} /> <span>New review</span>
          </button>
        </div>
      </header>
      <dialog
        ref={guide}
        className="handoff-dialog guide"
        aria-labelledby="guide-title"
      >
        <div className="guide-head">
          <span className="kicker">
            BriefReady guide · {step + 1} of {guideSteps.length}
          </span>
          <button
            type="button"
            className="iconBtn"
            aria-label="Close guide"
            onClick={() => guide.current?.close()}
          >
            <X size={18} />
          </button>
        </div>
        <div className="guide-progress" aria-hidden="true">
          {guideSteps.map((item, i) => (
            <span key={item.title} className={i <= step ? "filled" : ""} />
          ))}
        </div>
        <div aria-live="polite" aria-atomic="true">
          <h2 id="guide-title">{currentStep.title}</h2>
          <p>{currentStep.body}</p>
          <p className="guide-example">{currentStep.example}</p>
        </div>
        <div className="guide-actions">
          <button
            type="button"
            className="secondary"
            disabled={step === 0}
            onClick={() => setStep(step - 1)}
          >
            Back
          </button>
          <button
            type="button"
            className="primary"
            onClick={() =>
              step === guideSteps.length - 1
                ? openGuideStep()
                : setStep(step + 1)
            }
          >
            {step === guideSteps.length - 1
              ? review
                ? "Open Draft"
                : canTrySample
                  ? "Try bakery example"
                  : "Go to client request"
              : "Next"}
            <ArrowRight size={16} />
          </button>
        </div>
        {step < guideSteps.length - 1 && (
          <button type="button" className="link-button" onClick={openGuideStep}>
            {review && destination
              ? "Open " + destination.label
              : canTrySample
                ? "Try bakery example"
                : "Go to client request"}
          </button>
        )}
      </dialog>
      <section className="masthead">
        <div>
          <div className="eyebrow">
            <span className="dot" /> PROJECT SCOPE AUDIT
          </div>
          <h1>
            Clarity before <em>commitment.</em>
          </h1>
          <p>
            Turn a messy client request into a brief you can actually agree on.
          </p>
        </div>
        <div className="mast-meta">
          <div className="meta-label">
            <ShieldCheck size={17} /> Trace every requirement.
          </div>
          <span>Inspect quotes, settle decisions and export a brief.</span>
        </div>
      </section>
      {recovery && (
        <div role="alert" className="alert recovery-box">
          <strong>
            The saved review needs recovery. Copy this backup before starting
            over.
          </strong>
          <textarea
            readOnly
            className="draft-editor"
            rows={4}
            aria-label="Review backup"
            value={recovery}
          />
          <button
            type="button"
            className="secondary"
            onClick={() => {
              sessionStorage.removeItem(storageKey);
              setRecovery("");
              setMounted(true);
            }}
          >
            Discard backup
          </button>
        </div>
      )}
      <main className="workarea">
        <aside
          className={"source-panel " + (mobileSource ? "mobile-open" : "")}
        >
          <div className="panel-header">
            <div>
              <span className="kicker">INPUT</span>
              <h2>Client request</h2>
            </div>
            <span className="panel-icon">
              <Quote size={18} />
            </span>
          </div>
          <label className="input-label" htmlFor="request">
            Paste the original message
          </label>
          <textarea
            id="request"
            className="source-input"
            disabled={loading}
            value={request}
            onChange={(e) => setRequest(e.target.value)}
            placeholder="Paste a WhatsApp message, email or project description…"
            maxLength={12000}
            rows={6}
          />
          <div className="input-foot">
            <span>{request.length.toLocaleString()} / 12,000</span>
            <button
              type="button"
              disabled={loading}
              onClick={() => setRequest("")}
              className="link-button"
            >
              Clear
            </button>
          </div>
          <div className="model-box">
            <div>
              <span className="kicker">ANALYSIS ENGINE</span>
              <div
                className="engine-options"
                role="group"
                aria-label="Analysis engine"
              >
                <button
                  type="button"
                  className={mode === "local" ? "engine active" : "engine"}
                  aria-pressed={mode === "local"}
                  disabled={loading}
                  onClick={() => setMode("local")}
                >
                  <ShieldCheck size={14} /> Local
                </button>
                <button
                  type="button"
                  className={mode === "ai" ? "engine active" : "engine"}
                  aria-pressed={mode === "ai"}
                  onClick={() => setMode("ai")}
                  disabled={loading || !aiAvailable}
                  title={
                    aiAvailable
                      ? "Use configured AI services"
                      : "Configure a server AI key to enable"
                  }
                >
                  <Sparkles size={14} /> AI
                </button>
              </div>
            </div>
            <p>
              {mode === "ai"
                ? "Your request may go to Google Gemini and Groq for analysis."
                : "Local rules · your request stays in this browser."}
              {!aiAvailable && " AI requires a server API key."}
            </p>
          </div>
          <button
            type="button"
            className={
              stale || (mode === "ai" && review === null)
                ? "primary analyze"
                : "secondary analyze"
            }
            ref={retryButton}
            onClick={analyze}
            disabled={loading || request.trim().length < 12}
          >
            {loading ? (
              <>
                <LoaderCircle className="spin" size={18} /> Reviewing request…
              </>
            ) : (
              <>
                <ScanLine size={18} />{" "}
                {mode === "ai" ? "Run AI review" : "Open full review"}{" "}
                <ArrowRight size={18} className="push" />
              </>
            )}
          </button>
          {loading && (
            <button
              className="link-button"
              onClick={() => controller.current?.abort()}
            >
              Cancel review
            </button>
          )}
          {error && (
            <div className="alert error" role="alert">
              {error}
            </div>
          )}
          {stale && (
            <div className="alert">
              <TriangleAlert size={16} /> Source changed. Re-review to update
              the audit.
            </div>
          )}
          <div className="example-box desktop-samples">
            <span className="kicker">TRY A SAMPLE</span>
            {examples.map((ex, i) => (
              <button
                type="button"
                className="example"
                disabled={loading}
                aria-pressed={request === ex.request}
                key={ex.label}
                onClick={() => {
                  setRequest(ex.request);
                  setError("");
                }}
              >
                <span className="sample-index">0{i + 1}</span>
                <span>
                  <strong>{ex.label}</strong>
                  <small>{ex.type}</small>
                </span>
                <ChevronRight size={16} />
              </button>
            ))}
          </div>
          {review && (
            <div className="source-proof" id="source-proof">
              <div className="source-proof-head">
                <span className="kicker">ORIGINAL SOURCE / READ-ONLY</span>
                <span className="tiny-badge">Preserved</span>
              </div>
              <div className="source-quote">
                {evidence ? (
                  <>
                    {activeRequest.slice(0, evidence.start)}
                    <mark>
                      {activeRequest.slice(evidence.start, evidence.end)}
                    </mark>
                    {activeRequest.slice(evidence.end)}
                  </>
                ) : (
                  activeRequest
                )}
              </div>
              {selected && (
                <div className="selected-evidence">
                  <strong>
                    {selected.id} · {selected.title}
                  </strong>
                  <p>
                    {selected.evidence?.source === "reply"
                      ? "Recorded client reply: " + selected.evidence.quote
                      : selected.evidence
                        ? "Exact source located at characters " +
                          selected.evidence.start +
                          "–" +
                          selected.evidence.end
                        : "No exact source evidence."}
                  </p>
                  <p>{selected.reason}</p>
                  <button
                    type="button"
                    className="link-button"
                    onClick={() => {
                      setSelected(null);
                      setMobileSource(false);
                    }}
                  >
                    Clear selection
                  </button>
                </div>
              )}
            </div>
          )}
          <div className="source-footer">
            <ShieldCheck size={15} />
            <span>
              No account needed. Save in this tab or export your draft.
            </span>
          </div>
        </aside>
        <section className="results" id="results">
          <div className="results-header">
            <div>
              <div className="kicker">
                {review ? "REVIEW WORKSPACE" : "SCOPE PREVIEW"}
              </div>
              <h2>{review ? review.title : "One request. What’s in scope?"}</h2>
            </div>
            {review ? (
              <div
                className={
                  "status-state " + (blockers || pendingForks ? "warn" : "good")
                }
              >
                <span className="status-dot" />
                {currentState}
              </div>
            ) : (
              <span className="small-label">Updates as you type</span>
            )}
          </div>
          {review && (
            <>
              <div className="stats">
                <button
                  type="button"
                  className={
                    "stat " +
                    (filter === "confirmed" && tab === "review"
                      ? "stat-active"
                      : "")
                  }
                  onClick={() => {
                    go("review");
                    setFilter("confirmed");
                  }}
                >
                  <span>
                    <CheckCircle2 size={17} /> Confirmed
                  </span>
                  <strong>
                    {counts.confirmed.toString().padStart(2, "0")}
                  </strong>
                  <small>Request or reply</small>
                </button>
                <button
                  type="button"
                  className={
                    "stat amber " +
                    (filter === "unclear" && tab === "review"
                      ? "stat-active"
                      : "")
                  }
                  onClick={() => {
                    go("review");
                    setFilter("unclear");
                  }}
                >
                  <span>
                    <TriangleAlert size={17} /> Unclear
                  </span>
                  <strong>{counts.unclear.toString().padStart(2, "0")}</strong>
                  <small>Needs a decision</small>
                </button>
                <button
                  type="button"
                  className={
                    "stat rose " +
                    (filter === "missing" && tab === "review"
                      ? "stat-active"
                      : "")
                  }
                  onClick={() => {
                    go("review");
                    setFilter("missing");
                  }}
                >
                  <span>
                    <Minus size={17} /> Missing
                  </span>
                  <strong>{counts.missing.toString().padStart(2, "0")}</strong>
                  <small>Not stated</small>
                </button>
                <button
                  type="button"
                  className="stat neutral"
                  onClick={() => go("questions")}
                >
                  <span>
                    <GitBranch size={17} /> Quote blockers
                  </span>
                  <strong>{blockers.toString().padStart(2, "0")}</strong>
                  <small>Prioritise these</small>
                </button>
              </div>
              <div className="mode-strip">
                <span>
                  <ShieldCheck size={15} />{" "}
                  {review.mode === "ai"
                    ? (review.provider || "AI") +
                      " · " +
                      review.checks.semantic +
                      " semantic checks"
                    : "Local rules-based analysis"}
                </span>
                <span>
                  {review.checks.exact} exact references ·{" "}
                  {review.checks.downgraded} downgraded
                </span>
              </div>
              {review.notice && (
                <div className="alert" role="status">
                  <TriangleAlert size={17} />
                  {review.notice}
                </div>
              )}
            </>
          )}
          {review && form && (
            <div className="decision-band">
              <div>
                <strong>
                  {pendingForks
                    ? pendingForks +
                      " open scope " +
                      (pendingForks === 1 ? "choice" : "choices")
                    : blockers
                      ? blockers + " questions before quoting"
                      : "Review your brief"}
                </strong>
                <button
                  type="button"
                  className="link-button"
                  onClick={() =>
                    go(
                      pendingForks ? "forks" : blockers ? "questions" : "brief",
                    )
                  }
                >
                  {pendingForks
                    ? "Compare options"
                    : blockers
                      ? "View questions"
                      : "Open draft"}{" "}
                  →
                </button>
              </div>
              <label className="save-tab">
                <input
                  type="checkbox"
                  checked={keep}
                  onChange={(e) => setKeep(e.target.checked)}
                />{" "}
                Keep on refresh in this tab
              </label>
              <Handoff
                data={form}
                onAccept={recordAnswers}
                keep={keep}
                onKeepChange={setKeep}
              />
            </div>
          )}
          {review && (
            <div className="tabs" role="tablist" aria-label="Review views">
              {tabs.map((t, idx) => (
                <button
                  type="button"
                  role="tab"
                  id={"tab-" + t.id}
                  ref={(el) => {
                    tabRefs.current[t.id] = el;
                  }}
                  aria-selected={tab === t.id}
                  tabIndex={tab === t.id ? 0 : -1}
                  className={tab === t.id ? "tab active" : "tab"}
                  key={t.id}
                  onClick={() => go(t.id)}
                  onKeyDown={(ev) => onTabKeyDown(ev, idx)}
                >
                  <t.icon size={17} />
                  <span>{t.label}</span>
                  {t.id === "forks" && (
                    <span className="count-pill">{review.forks.length}</span>
                  )}
                  {t.id === "questions" && (
                    <span className="count-pill">{questions.length}</span>
                  )}
                </button>
              ))}
            </div>
          )}
          {!review ? (
            <ScopePreview
              request={request}
              run={analyze}
              loading={loading}
              ai={mode === "ai"}
            />
          ) : tab === "review" ? (
            <div
              className="tab-content"
              role="tabpanel"
              aria-labelledby="tab-review"
            >
              <div className="section-head">
                <div>
                  <h3>Evidence ledger</h3>
                  <p>
                    Click a source quotation to inspect exactly where it came
                    from.
                  </p>
                </div>
                <span className="small-label">{displayed.length} findings</span>
              </div>
              <div
                className="filters"
                role="group"
                aria-label="Filter findings"
              >
                {(
                  [
                    "all",
                    "confirmed",
                    "unclear",
                    "missing",
                    "excluded",
                    "preference",
                  ] as const
                ).map((f) => (
                  <button
                    type="button"
                    key={f}
                    className={filter === f ? "filter active" : "filter"}
                    aria-pressed={filter === f}
                    onClick={() => {
                      setBlockersOnly(false);
                      setFilter(f);
                    }}
                  >
                    {f === "all" ? "All findings" : labels[f]}
                    {f !== "all" && <span>{counts[f]}</span>}
                  </button>
                ))}
              </div>
              <label className="save-tab">
                <input
                  type="checkbox"
                  checked={blockersOnly}
                  onChange={(e) => {
                    setFilter("all");
                    setBlockersOnly(e.target.checked);
                  }}
                />{" "}
                Only unanswered quotation blockers
              </label>
              <div className="ledger">
                {displayed.length ? (
                  displayed.map((e) => (
                    <EntryRow
                      key={review.createdAt + ":" + e.id}
                      e={e}
                      selected={selected?.id === e.id}
                      answered={answers[e.id]?.question === e.question}
                      edited={entryEdits[e.id] !== undefined}
                      onSelect={() => select(e)}
                      onEdit={(v) => {
                        setEntryEdits((old) => ({ ...old, [e.id]: v }));
                      }}
                      onRevert={() =>
                        setEntryEdits((old) => {
                          const next = { ...old };
                          delete next[e.id];
                          return next;
                        })
                      }
                    />
                  ))
                ) : (
                  <div className="simple-empty">
                    No {filter === "all" ? "" : filter} findings in this review.
                  </div>
                )}
              </div>
              <div className="next-bar">
                <span>
                  <ShieldCheck size={16} />{" "}
                  {review.mode === "ai"
                    ? "AI checks are advisory; confirm the scope with your client."
                    : "Exact quotes are verified; local rules cannot guarantee semantic correctness."}
                </span>
                <button
                  type="button"
                  className="secondary"
                  onClick={() =>
                    go(review.forks.length ? "forks" : "questions")
                  }
                >
                  Resolve decisions <ArrowRight size={16} />
                </button>
              </div>
            </div>
          ) : tab === "forks" ? (
            <div
              className="tab-content"
              role="tabpanel"
              aria-labelledby="tab-forks"
            >
              <div className="section-head">
                <div>
                  <h3>Scope options</h3>
                  <p>
                    Suggested alternatives only. Compare what the same request
                    could mean before committing to a build.
                  </p>
                </div>
                <span className="small-label">{pendingForks} unresolved</span>
              </div>
              {review.forks.length ? (
                review.forks.map((f) => (
                  <ForkCard
                    key={f.id}
                    fork={f}
                    value={resolutions[f.id]}
                    onRequestOverwrite={(fn) =>
                      setConfirmState({
                        title: "Replace recorded client reply?",
                        body:
                          "This change will replace the reply already recorded for " +
                          f.id +
                          ".",
                        actionLabel: "Replace reply",
                        onConfirm: () => {
                          setConfirmState(null);
                          fn();
                        },
                      })
                    }
                    onChange={(r) =>
                      setResolutions((old) => ({ ...old, [f.id]: r }))
                    }
                  />
                ))
              ) : (
                <div className="simple-empty">
                  <GitBranch size={26} />
                  <h3>No scope forks identified</h3>
                  <p>
                    Continue to the decision gate to review the remaining
                    questions.
                  </p>
                </div>
              )}
              <div className="next-bar">
                <span>Choosing an option is not client approval.</span>
                <button
                  type="button"
                  className="secondary"
                  onClick={() => go("questions")}
                >
                  Questions <ArrowRight size={16} />
                </button>
              </div>
            </div>
          ) : tab === "questions" ? (
            <div
              className="tab-content"
              role="tabpanel"
              aria-labelledby="tab-questions"
            >
              <div className="section-head">
                <div>
                  <h3>Questions</h3>
                  <p>
                    Ask the questions that unblock work, in the right order.
                  </p>
                </div>
                <button
                  type="button"
                  className="secondary"
                  onClick={() => copy(questionText, "Client message")}
                >
                  <Copy size={15} /> Copy questions
                </button>
              </div>
              {(Object.keys(answers).length > 0 ||
                review.forks.some(
                  (f) =>
                    resolutions[f.id]?.status === "recorded" &&
                    resolutions[f.id]?.reply,
                )) && (
                <div className="answer-log">
                  <h4>Recorded client answers</h4>
                  {review.forks
                    .filter(
                      (f) =>
                        resolutions[f.id]?.status === "recorded" &&
                        resolutions[f.id]?.reply,
                    )
                    .map((f) => (
                      <article key={f.id}>
                        <small>{f.question}</small>
                        <p>{resolutions[f.id].reply}</p>
                        <button
                          type="button"
                          className="link-button"
                          onClick={() =>
                            setResolutions((old) => {
                              const next = { ...old };
                              delete next[f.id];
                              return next;
                            })
                          }
                        >
                          Reopen choice
                        </button>
                      </article>
                    ))}
                  {Object.entries(answers).map(([id, v]) => (
                    <article key={id}>
                      <small>{v.question}</small>
                      <p>{v.answer}</p>
                      <button
                        type="button"
                        className="link-button"
                        onClick={() =>
                          setAnswers((old) => {
                            const next = { ...old };
                            delete next[id];
                            return next;
                          })
                        }
                      >
                        Reopen question
                      </button>
                    </article>
                  ))}
                </div>
              )}
              {questionOverride !== null && (
                <p className="alert">
                  Your custom message is preserved. Reset to generated to use
                  the latest open questions.
                </p>
              )}
              {(["P1", "P2", "P3"] as const).map((p) => (
                <div className="question-group" key={p}>
                  <div className="question-head">
                    <span className={"priority " + p}>{p}</span>
                    <strong>{priorityNames[p]}</strong>
                    <small>
                      {questions.filter((q) => q.priority === p).length} open
                    </small>
                  </div>
                  {questions
                    .filter((q) => q.priority === p)
                    .map((q) => (
                      <div className="question" key={q.id}>
                        <MessageSquare size={16} />
                        <div>
                          <strong>{q.question}</strong>
                          <p>{q.reason}</p>
                          <small>
                            {q.id} · {q.title}
                          </small>
                        </div>
                      </div>
                    ))}
                  {!questions.some((q) => q.priority === p) && (
                    <div className="question clear">
                      <Check size={16} /> No open questions detected at this
                      priority.
                    </div>
                  )}
                </div>
              ))}
              <div className="section-head message-heading">
                <div>
                  <h3>Client-ready message</h3>
                  <p>Edit before sending through your own channel.</p>
                </div>
                {questionOverride !== null && (
                  <button
                    type="button"
                    className="link-button"
                    onClick={() => setQuestionOverride(null)}
                  >
                    Reset to generated
                  </button>
                )}
              </div>
              <textarea
                className="draft-editor message"
                aria-label="Editable client message"
                value={questionText}
                onChange={(e) => setQuestionOverride(e.target.value)}
              />
              <div className="next-bar">
                <span>Nothing is sent automatically.</span>
                <button
                  type="button"
                  className="secondary"
                  onClick={() => go("brief")}
                >
                  Draft brief <ArrowRight size={16} />
                </button>
              </div>
            </div>
          ) : (
            <div
              className="tab-content"
              role="tabpanel"
              aria-labelledby="tab-brief"
            >
              <div className="section-head">
                <div>
                  <h3>Project brief</h3>
                  <p>
                    Make the final edits. Keep the original evidence intact.
                  </p>
                </div>
                <span className="draft-status">
                  <PenLine size={14} /> Draft
                </span>
              </div>
              <div className="deliverables">
                <div className="deliverables-head">
                  <strong>
                    <FileCheck2 size={17} /> Deliverables checklist
                  </strong>
                  <span>
                    {
                      entries.filter(
                        (e) => e.kind === "confirmed" && checked[e.id],
                      ).length
                    }{" "}
                    checked
                  </span>
                </div>
                {entries
                  .filter((e) => isDeliverable(e))
                  .map((e) => (
                    <label key={e.id}>
                      <input
                        type="checkbox"
                        checked={!!checked[e.id]}
                        onChange={(ev) => {
                          const done = ev.target.checked;
                          setChecked((old) => ({ ...old, [e.id]: done }));
                          setDraftBase((old) =>
                            old === null
                              ? null
                              : old
                                  .split("\n")
                                  .map((line) =>
                                    line.endsWith(" [" + e.id + "]")
                                      ? line.replace(
                                          /^- \[[ xX]\]/,
                                          done ? "- [x]" : "- [ ]",
                                        )
                                      : line,
                                  )
                                  .join("\n"),
                          );
                          setDraftOverride((old) =>
                            old === null
                              ? null
                              : old
                                  .split("\n")
                                  .map((line) =>
                                    line.endsWith(" [" + e.id + "]")
                                      ? line.replace(
                                          /^- \[[ xX]\]/,
                                          done ? "- [x]" : "- [ ]",
                                        )
                                      : line,
                                  )
                                  .join("\n"),
                          );
                        }}
                      />
                      <span>{e.title}</span>
                      <small>{e.id}</small>
                    </label>
                  ))}
                {!entries.some((e) => isDeliverable(e)) && (
                  <p>No confirmed deliverables. Clarify the scope first.</p>
                )}
              </div>
              <div className="reply-actions draft-switch">
                <button
                  type="button"
                  className="secondary"
                  aria-pressed={!summary}
                  onClick={() => setSummary(false)}
                >
                  Full draft
                </button>
                <button
                  type="button"
                  className="secondary"
                  aria-pressed={summary}
                  onClick={() => setSummary(true)}
                >
                  Client summary
                </button>
                <button
                  className="link-button push"
                  onClick={() => {
                    checkpoint();
                    setToast("Version saved in this review");
                  }}
                >
                  Save version
                </button>
              </div>
              {history.length > 0 && (
                <details>
                  <summary>Saved versions ({history.length})</summary>
                  {history.map((v, i) => (
                    <details key={i}>
                      <summary>
                        Version {history.length - i} · {v.text.length}{" "}
                        characters
                      </summary>
                      <pre className="comparison">{v.text}</pre>
                      <button className="secondary" onClick={() => restore(v)}>
                        Restore and keep current version
                      </button>
                    </details>
                  ))}
                </details>
              )}
              {summary && (
                <p className="alert">
                  Generated from the current ledger. Manual draft edits and
                  original quotations are omitted. Check before sharing.
                </p>
              )}
              {!summary && mergeConflict && (
                <div role="alert" className="alert">
                  <span>{mergeConflict}</span>
                  <button
                    type="button"
                    className="link-button"
                    onClick={() => setMergeConflict("")}
                  >
                    Dismiss
                  </button>
                </div>
              )}
              {!summary && changed && (
                <details open>
                  <summary>Review changes before sharing</summary>
                  <pre className="comparison">{generated}</pre>
                  <button
                    className="secondary"
                    onClick={() => {
                      const result = mergeDraft(
                        draftBase || "",
                        draft,
                        generated,
                      );
                      checkpoint();
                      setDraftOverride(result.text);
                      if (!result.conflicts.length) {
                        setDraftBase(generated);
                        setMergeConflict("");
                      } else {
                        setMergeConflict(
                          "Review manually edited sections against the latest ledger — " +
                            result.conflicts.join(", "),
                        );
                      }
                    }}
                  >
                    Update untouched sections
                  </button>
                </details>
              )}
              <div className="editor-toolbar">
                <strong>
                  <FileText size={16} />{" "}
                  {summary ? "Client preview" : "Editable Markdown"}
                </strong>
                <div>
                  <button
                    type="button"
                    className="iconBtn"
                    title="Print / save PDF"
                    aria-label="Print or save PDF"
                    onClick={() => window.print()}
                  >
                    <Printer size={17} />
                  </button>
                  <button
                    type="button"
                    className="iconBtn"
                    title="Download Markdown"
                    aria-label="Download Markdown"
                    onClick={download}
                  >
                    <ArrowDownToLine size={17} />
                  </button>
                  <button
                    type="button"
                    className="secondary"
                    onClick={() => copy(output, "Complete brief")}
                  >
                    <Copy size={15} /> Copy brief
                  </button>
                </div>
              </div>
              {!summary && draftOverride !== null && (
                <div className="alert">
                  <PenLine size={16} /> Manually edited draft. Changes to the
                  ledger no longer update this text automatically.{" "}
                  <button
                    type="button"
                    className="link-button"
                    onClick={() =>
                      setConfirmState({
                        title: "Discard manual brief edits?",
                        body: "Regenerating replaces your edited brief text with the latest generated draft.",
                        actionLabel: "Regenerate",
                        onConfirm: () => {
                          checkpoint();
                          setConfirmState(null);
                          setDraftOverride(null);
                          setDraftBase(null);
                        },
                      })
                    }
                  >
                    Regenerate
                  </button>
                </div>
              )}
              {summary ? (
                <PrintBrief text={output} />
              ) : (
                <textarea
                  className="draft-editor"
                  aria-label="Editable project brief"
                  value={draft}
                  onChange={(e) => {
                    if (draftOverride === null) setDraftBase(generated);
                    setDraftOverride(e.target.value);
                  }}
                />
              )}
              <div className="next-bar">
                <span>Drafts require client approval before execution.</span>
                <button
                  type="button"
                  className="primary small"
                  onClick={() => copy(output, "Complete brief")}
                >
                  <Clipboard size={16} />{" "}
                  {summary ? "Copy client summary" : "Copy complete brief"}
                </button>
              </div>
            </div>
          )}
        </section>
        {!review && (
          <div className="example-box mobile-samples">
            <span className="kicker">TRY A SAMPLE</span>
            {examples.map((ex, i) => (
              <button
                type="button"
                className="example"
                disabled={loading}
                aria-pressed={request === ex.request}
                key={ex.label}
                onClick={() => {
                  setRequest(ex.request);
                  setError("");
                }}
              >
                <span className="sample-index">0{i + 1}</span>
                <span>
                  <strong>{ex.label}</strong>
                  <small>{ex.type}</small>
                </span>
                <ChevronRight size={16} />
              </button>
            ))}
          </div>
        )}
      </main>
      <div className="print-only">
        {review ? (
          <>
            <h1>BriefReady · Draft review</h1>
            <PrintBrief text={output} />
          </>
        ) : (
          <>
            <h1>BriefReady</h1>
            <p>Run a scope review to print or export a draft brief.</p>
          </>
        )}
      </div>
      <dialog
        ref={confirmRef}
        className="handoff-dialog confirm-dialog"
        aria-labelledby="confirm-title"
        onClose={() => setConfirmState(null)}
      >
        {confirmState && (
          <>
            <h1 id="confirm-title">{confirmState.title}</h1>
            <p>{confirmState.body}</p>
            <div className="reply-actions">
              <button
                type="button"
                className="secondary"
                autoFocus
                onClick={() => setConfirmState(null)}
              >
                Cancel
              </button>
              <button
                type="button"
                className="primary small"
                onClick={confirmState.onConfirm}
              >
                {confirmState.actionLabel}
              </button>
            </div>
          </>
        )}
      </dialog>
      <dialog
        ref={proofDialog}
        className="handoff-dialog proof-dialog"
        aria-labelledby="proof-title"
        onClose={() => {
          setSelected(null);
          setMobileSource(false);
        }}
      >
        <div className="handoff-title">
          <h2 id="proof-title">
            {selected?.evidence?.source === "reply"
              ? "Recorded reply"
              : "Original source"}
          </h2>
          <button
            type="button"
            className="iconBtn"
            aria-label="Close source"
            onClick={() => proofDialog.current?.close()}
          >
            <X size={20} />
          </button>
        </div>
        <h3>{selected?.title}</h3>
        <div className="source-quote">
          {evidence ? (
            <>
              {activeRequest.slice(0, evidence.start)}
              <mark>{activeRequest.slice(evidence.start, evidence.end)}</mark>
              {activeRequest.slice(evidence.end)}
            </>
          ) : (
            selected?.evidence?.quote
          )}
        </div>
        <p>{selected?.reason}</p>
        <button
          className="primary"
          type="button"
          onClick={() => proofDialog.current?.close()}
        >
          Return to finding
        </button>
      </dialog>
      <footer className="footer">
        <span>BRIEFREADY / THE 25TH HOUR</span>
        <span>HackTheFuture · Round 2</span>
        <span>Made for the work before the work.</span>
      </footer>
      <div className="toast-region" aria-live="polite" role="status">
        {toast && (
          <div className="toast">
            <CheckCircle2 size={18} />
            {toast}
          </div>
        )}
      </div>
    </div>
  );
}
