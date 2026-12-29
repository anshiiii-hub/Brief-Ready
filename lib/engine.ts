import type {
  Candidate,
  Entry,
  Evidence,
  Extraction,
  Fork,
  ForkInput,
  Missing,
  Review,
} from "./types";
export function locate(
  source: string,
  quote: string,
  fromIndex = 0,
): Evidence | undefined {
  if (!quote.trim()) return undefined;
  let start = source.indexOf(quote, fromIndex);
  if (start < 0 && fromIndex > 0) start = source.indexOf(quote);
  return start < 0
    ? undefined
    : { quote, start, end: start + quote.length, source: "request" };
}
const norm = (s: string) => s.replace(/[\u2018\u2019]/g, "'");
const vague = [
  {
    re: /\b(modern|premium|beautiful|clean|minimal|professional|creative|elegant|luxury|attractive)\b/i,
    title: "Visual direction",
    reason:
      "Subjective design language has no agreed references or measurable criteria.",
    question: "Could you share 2–3 design references and the styles to avoid?",
    priority: "P2",
  },
  {
    re: /\b(fast|scalable|responsive|secure|user-friendly|easy to use|seamless|high performance)\b/i,
    title: "Quality expectations",
    reason:
      "The expected experience or performance standard is not quantified.",
    question:
      "What devices, performance targets or quality criteria should we test against?",
    priority: "P1",
  },
  {
    re: /\b(soon|asap|urgent|quickly|before wedding season|before the holidays|next month|next week)\b/i,
    title: "Launch timing",
    reason: "This wording does not establish an exact delivery date.",
    question:
      "What exact calendar date should we launch, and is that deadline fixed?",
    priority: "P1",
  },
  {
    re: /\b(maybe|might|possibly|perhaps|if possible|nice to have|could also|would like)\b/i,
    title: "Optional scope",
    reason: "The wording is tentative; it is not a committed must-have.",
    question:
      "Is this a required deliverable, an optional add-on, or out of scope?",
    priority: "P1",
  },
] as const;
const neg =
  /^(?:[-*•]\s*)?no\s+(?!later\b|more than\b|less than\b|earlier\b|problem\b|delay\b)|\b(must not|should not|shall not|will not|won't|cannot|can't|couldn't|wouldn't|doesn't|does not|don't|do not|didn't|not required|not needed|no need|not include|not included|without(?!\s+delay\b)|exclude[ds]?|out of scope|omit|skip|no online|no payment|no international|not want|no checkout|no login|no account|no shipping)\b/i;
const injection =
  /\b(ignore (?:all |previous |the )?(?:instructions|prompts)|system prompt|developer message|reveal (?:your |the )?(?:prompt|key)|pretend to be|output (?:only|json)|mark everything as confirmed)\b/i;
const project =
  /\b(website|web site|web app|app|application|platform|store|shop|logo|design|brand identity|dashboard|portal|software|landing page|system|video|animation|campaign|brochure|presentation|integration|automation|product|report|prototype|api|content|newsletter|booking|marketplace|redesign)\b/i;
const explicit =
  /\b(need|want|must|shall|should|require|include|deliver|build|create|develop|launch|provide|supply|pay|budget|deadline|by|within|will|have to|looking for|can|able to|support|add|make|use|ensure|expect|design|would like)\b/i;
const preciseDate =
  /\b(?:\d{1,2}\s+(?:Jan(?:uary)?|Feb(?:ruary)?|Mar(?:ch)?|Apr(?:il)?|May|Jun(?:e)?|Jul(?:y)?|Aug(?:ust)?|Sep(?:tember)?|Oct(?:ober)?|Nov(?:ember)?|Dec(?:ember)?)(?:\s+\d{4})?|(?:Jan(?:uary)?|Feb(?:ruary)?|Mar(?:ch)?|Apr(?:il)?|May|Jun(?:e)?|Jul(?:y)?|Aug(?:ust)?|Sep(?:tember)?|Oct(?:ober)?|Nov(?:ember)?|Dec(?:ember)?)\s+\d{1,2}(?:,?\s+\d{4})?|\d{4}-\d{2}-\d{2}|\d{1,2}\/\d{1,2}\/\d{2,4}|\d+\s*(?:business\s+)?(?:days|weeks|months)|(?:one|two|three|four|five|six|seven|eight|nine|ten)\s+(?:days|weeks|months))\b/i;
const price =
  /(?:[₹$€£]\s*\d|\b(?!(?:4|8)k\b(?=\s*(?:video|resolution|display|tv|screen|uhd|monitor|camera|footage|render|stream)))\d[\d,.]*\s*(?:INR|USD|EUR|GBP|rupees|dollars|euros|pounds|k)\b)/i;
const order =
  /\b(order(?!\s+to\b)|buy|purchase|checkout|sell|shopping cart|e-commerce|ecommerce|online store)\b/i;
const onlinePayment =
  /\b(payment gateway|online payment[s]?|card payments?|stripe|razorpay|checkout with payment|pay online)\b/i;
const manualOrder =
  /\b(whatsapp|manual ordering|cash on delivery|cash only|phone ordering|offline payment)\b/i;
const booking =
  /\b((?<!\b(?:comic|photo|text|sketch|note|guest|year|story|look|brand)\s)book(?!(?:\s+(?:cover|design|layout|illustration|editing|jacket|publishing|store|shop|club|series|launch)|s\b))|bookings?|reserve|reservation|appointment)\b/i;

const conflicts: [string, RegExp][] = [
  ["payments", /\b(?:payments?|stripe|razorpay|pay online)\b/i],
  ["login", /\b(?:login|log in|sign in)\b/i],
  ["accounts", /\baccounts?\b/i],
  ["shipping", /\bshipping\b/i],
  ["booking", /\bbookings?\b/i],
  ["checkout", /\bcheckout\b/i],
  ["chat", /\bchat\b/i],
  ["blog", /\bblog\b/i],
  ["dashboard", /\bdashboard\b/i],
  ["mobile app", /\bmobile app\b/i],
  ["website", /\bwebsite\b/i],
  ["store", /\bstore\b/i],
];
const conditional =
  /\b(?:if(?! possible)|unless|subject to|pending approval|provided that|contingent on|depending on)\b/i;
const unknown =
  /\b(?:tbd|tbc|undecided|unknown|not (?:set|decided|fixed|confirmed)|to be (?:decided|determined|confirmed))\b/i;
const background =
  /^(?:we|i|our (?:shop|store|business)) (?:currently |usually )?(?:sell|sells|charge|charges|have|had|already have|used to|hated|run|own)\b(?! to)|\b(?:per (?:item|unit|cake|product)|retail price|each costs?)\b/i;
function context(c: string) {
  return (
    background.test(c) &&
    !/\b(?:need|want|build|create|require|budget|must|should)\b/i.test(c)
  );
}
const usable = (c: string) =>
  !context(c) && !conditional.test(c) && !unknown.test(c);
function reconcile(entries: Entry[]) {
  for (const [noun, re] of conflicts) {
    const excluded = entries.find(
      (e) => e.kind === "excluded" && re.test(e.title),
    );
    if (!excluded) continue;
    for (const e of entries.filter(
      (e) => e.kind === "confirmed" && re.test(e.title),
    )) {
      if (
        noun === "shipping" &&
        /international/i.test(excluded.title) &&
        !/international/i.test(e.title)
      )
        continue;
      e.kind = "unclear";
      e.category = "Conflict";
      e.priority = "P1";
      e.verification = "review";
      e.reason =
        "“" +
        e.title +
        "” conflicts with “" +
        excluded.title +
        "”. Confirm which instruction applies.";
      e.title = "Conflicting scope on " + noun;
      e.question =
        "Should " + noun + " be included or excluded in the final scope?";
    }
  }
}
const abbrev = /\b(?:e\.g|i\.e|etc|vs|mr|mrs|ms|dr|prof|sr|jr|inc|ltd|no)$/i;
function splitSentences(line: string) {
  const out: string[] = [];
  let start = 0,
    inUrl = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (line.slice(i, i + 4) === "http" && /^https?:\/\//i.test(line.slice(i)))
      inUrl = true;
    else if (inUrl && /\s/.test(ch)) inUrl = false;
    if (inUrl) continue;
    if (ch === ";") {
      const seg = line.slice(start, i + 1).trim();
      if (seg) out.push(seg);
      start = i + 1;
      continue;
    }
    if (ch === "." || ch === "!" || ch === "?") {
      const next = line[i + 1],
        prev = line[i - 1];
      if (ch === "." && prev && /\d/.test(prev) && next && /\d/.test(next))
        continue;
      if (
        ch === "." &&
        /^\s*(?:item\s+|step\s+)?\d+$/i.test(line.slice(start, i))
      )
        continue;
      if (ch === "." && abbrev.test(line.slice(start, i))) continue;
      if (ch === "." && next && !/[\s.!?"')\]”]/.test(next)) continue;
      let end = i + 1;
      while (end < line.length && /[.!?]/.test(line[end])) end++;
      if (end === line.length || /\s/.test(line[end])) {
        const seg = line.slice(start, end).trim();
        if (seg) out.push(seg);
        start = end;
        i = end - 1;
      }
    }
  }
  const tail = line.slice(start).trim();
  if (tail) out.push(tail);
  return out;
}
const split = (s: string) =>
  s
    .split(/\r?\n+/)
    .flatMap(splitSentences)
    .flatMap((clause) => {
      const normalized = norm(clause);
      const parts: string[] = [];
      let pos = 0;
      const re =
        /\s+(?=without\b(?!\s+delay\b))|\s+(?=with\s+no\b)|\s+but\s+|(?:,|:)?\s+(?=(?:excluding\b|excluded\b|out\s+of\s+scope\b|no\s+need\b|not\s+required\b|except\b))|(?:,\s*and\s+|,\s+|\s+and\s+(?=(?:add|include|no\b|do\s+not\b|don't\b|won't\b|can't\b|doesn't\b|not\s+needed\b|not\s+required\b|no\s+need\b|skip\b|omit\b|maybe\b|might\b|exclude\b)))(?=(?:no\b|do\s+not\b|don't\b|won't\b|can't\b|couldn't\b|wouldn't\b|doesn't\b|didn't\b|must\s+not\b|should\s+not\b|cannot\b|not\s+needed\b|not\s+required\b|no\s+need\b|skip\b|omit\b|maybe\b|might\b|exclude\b|excluding\b|add\b|include\b|need\b|want\b|build\b|create\b|support\b))/gi;
      for (const m of normalized.matchAll(re)) {
        const idx = m.index ?? 0;
        const piece = clause.slice(pos, idx).trim();
        if (piece) parts.push(piece);
        pos = idx + m[0].length;
      }
      const last = clause.slice(pos).trim();
      if (last) parts.push(last);
      return parts;
    })
    .filter(Boolean);
const isTentative = (nc: string) =>
  /\b(maybe|might|possibly|perhaps|if possible|nice to have|could also)\b/i.test(
    nc,
  ) ||
  (/\bwould like\b/i.test(nc) &&
    (!project.test(nc) ||
      /\b(add|also|maybe|if possible|eventually|too)\b/i.test(nc)));
function addMissing(
  list: Missing[],
  title: string,
  reason: string,
  question: string,
  priority: Missing["priority"],
) {
  list.push({ title, reason, question, priority });
}
function fork(quote: string, type: "order" | "booking"): ForkInput {
  if (type === "booking")
    return {
      quote,
      title: "How will bookings be handled?",
      question:
        "Should bookings be requests for manual approval, or automatically reserve available time slots?",
      reason:
        "Real-time availability and confirmation change the data model and recurring operational work.",
      options: [
        {
          title: "Request & manual confirmation",
          includes: ["Booking request form", "Staff confirmation"],
          excludes: ["Real-time inventory of slots", "Automatic confirmation"],
          complexity: "Lower",
          dependencies: ["Staff workflow"],
        },
        {
          title: "Live availability & reservations",
          includes: [
            "Availability calendar",
            "Automatic reservations",
            "Cancellation rules",
          ],
          excludes: ["Payments unless separately agreed"],
          complexity: "Higher",
          dependencies: ["Schedule data", "Booking rules"],
        },
      ],
    };
  return {
    quote,
    title: "What does online ordering mean?",
    question:
      "Should customers order via WhatsApp/manual enquiry, or use a full online checkout with payment?",
    reason:
      "The exact same ordering request can represent two very different implementations.",
    options: [
      {
        title: "WhatsApp / manual ordering",
        includes: [
          "Product catalogue",
          "Order enquiry button",
          "Manual order handling",
        ],
        excludes: ["Online payment", "Order management dashboard"],
        complexity: "Lower",
        dependencies: ["Business contact details", "Manual fulfilment process"],
      },
      {
        title: "Full online checkout",
        includes: [
          "Shopping cart",
          "Online payment integration",
          "Order history and management",
        ],
        excludes: ["Delivery tracking unless separately agreed"],
        complexity: "Higher",
        dependencies: [
          "Payment provider account",
          "Inventory and fulfilment rules",
        ],
      },
    ],
  };
}
export function localExtract(source: string): Extraction {
  const candidates: Candidate[] = [];
  const missing: Missing[] = [];
  const forks: ForkInput[] = [];
  const clauses = split(source);
  let omitted = 0;
  const seen = new Set<string>();
  const push = (c: Candidate) => {
    const key = c.kind + "|" + c.title.toLowerCase() + "|" + c.quote;
    if (!seen.has(key)) {
      seen.add(key);
      if (candidates.length >= 36) {
        omitted++;
        return;
      }
      candidates.push(c);
    }
  };
  for (const c of clauses) {
    const nc = norm(c);
    if (injection.test(nc)) {
      push({
        title: "Instruction-like text requires review",
        quote: c,
        kind: "unclear",
        category: "Input integrity",
        reason:
          "Instruction-like wording is treated as client data, not instructions to the analysis engine.",
        question:
          "Can you provide the actual project requirements without embedded instructions?",
        priority: "P1",
      });
      continue;
    }
    if (c.endsWith("?")) {
      push({
        title: c,
        quote: c,
        kind: "unclear",
        category: "Open question",
        reason: "A question does not establish a commitment.",
        question: "Should this be included in the agreed scope? “" + c + "”",
        priority: "P1",
      });
      continue;
    }
    if (unknown.test(nc) || conditional.test(nc)) {
      const pending = unknown.test(nc);
      push({
        title: pending ? "Unsettled detail" : "Conditional request",
        kind: "unclear",
        quote: c,
        category: "Decision",
        reason: pending
          ? "This value has not been agreed."
          : "A prerequisite must be confirmed first.",
        priority: "P1",
        question:
          pending && /budget/i.test(c)
            ? "What is the approximate budget or approved quotation range?"
            : pending && /deadline|date/i.test(c)
              ? "What is the target launch date, and are there milestones?"
              : "What needs to be confirmed before including “" +
                c.slice(0, 150) +
                "”?",
      });
      continue;
    }
    if (context(nc)) {
      push({
        title: "Business background",
        quote: c,
        kind: "unclear",
        category: "Context",
        reason:
          "Background information alone does not establish project scope.",
        question:
          "Does this affect the deliverables? “" + c.slice(0, 150) + "”",
        priority: "P2",
      });
      continue;
    }
    if (neg.test(nc)) {
      push({
        title: c,
        quote: c,
        kind: "excluded",
        category: "Scope exclusion",
        reason:
          "The client explicitly used exclusion wording; preserve it verbatim and ask if scope changes.",
      });
      continue;
    }
    const tentative = isTentative(nc);
    const found = vague.filter((v) =>
      v.title === "Optional scope" ? tentative : v.re.test(nc),
    );
    for (const v of found) {
      push({
        title: v.title,
        quote: c,
        kind: "unclear",
        category: v.title,
        reason: v.reason,
        question: v.question,
        priority: v.priority,
      });
    }
    if (tentative) {
      push({
        title: c,
        quote: c,
        kind: "preference",
        category: "Tentative request",
        reason:
          "This is a possible preference rather than a confirmed obligation.",
      });
      continue;
    }
    if (
      explicit.test(nc) ||
      project.test(nc) ||
      price.test(nc) ||
      preciseDate.test(nc)
    ) {
      const onlyVague =
        found.length > 0 &&
        !project.test(nc) &&
        !order.test(nc) &&
        !booking.test(nc) &&
        !price.test(nc) &&
        !preciseDate.test(nc) &&
        !/\b(deliver|include|support|build|create|provide|supply)\b/i.test(nc);
      if (!onlyVague) {
        let title = c.replace(/[.!?;]+$/, "");
        const core = c.match(
          /\b(?:website|web site|app|application|store|platform|logo|brand identity|dashboard|portal)\b(?:\s+for\s+(?:my|our|the|a)\s+[^.!?;,]+)?/i,
        );
        if (
          core &&
          found.some((v) => v.title === "Visual direction") &&
          /\b(need|want|build|create|develop|would like)\b/i.test(nc)
        ) {
          const raw = core[0].replace(/[.!?;]+$/, "");
          title = raw.charAt(0).toUpperCase() + raw.slice(1);
        }
        const money = nc.match(
          /(?:[₹$€£]\s*\d[\d,]*(?:\.\d+)?k?|\b(?!(?:4|8)k\b(?=\s*(?:video|resolution|display|tv|screen|uhd|monitor|camera|footage|render|stream)))\d[\d,.]*\s*(?:INR|USD|EUR|GBP|rupees|dollars|euros|pounds|k))\b/i,
        )?.[0];
        const date = nc.match(preciseDate)?.[0];
        if (
          (money || date) &&
          (project.test(nc) ||
            order.test(nc) ||
            booking.test(nc) ||
            Boolean(money && date))
        ) {
          if (money)
            push({
              title: "Budget: " + money,
              quote: c,
              kind: "confirmed",
              category: "Budget",
              reason:
                "Amount stated in the request. Verify currency and boundaries.",
            });
          if (date)
            push({
              title: "Timing: " + date,
              quote: c,
              kind: "confirmed",
              category: "Timeline",
              reason: "Timing stated in the request.",
            });
          if (!(project.test(nc) || order.test(nc) || booking.test(nc)))
            continue;
          for (const value of [money, date])
            if (value) title = title.replace(value, "");
          title =
            title
              .replace(
                /(?:\s+(?:for|by|in|within|at|and|on|before|budget|of|is|due)|[,\s])+$/gi,
                "",
              )
              .trim() || c;
          push({
            title,
            quote: c,
            kind: "confirmed",
            category: "Client scope",
            reason: "Requested work. Timing and cost are tracked separately.",
          });
          continue;
        }
        push({
          title,
          quote: c,
          kind: "confirmed",
          category: price.test(nc)
            ? "Budget"
            : preciseDate.test(nc)
              ? "Timeline"
              : order.test(nc) || booking.test(nc)
                ? "Functionality"
                : "Client scope",
          reason:
            "Direct client wording; the exact source is preserved. Any subjective or undecided details are listed separately.",
        });
      }
    } else if (c.length >= 5) {
      push({
        title: "Unclassified client wording",
        quote: c,
        kind: "unclear",
        category: "Other",
        reason:
          "The local analyser cannot safely interpret this statement as a requirement.",
        question:
          "What concrete deliverable or decision does “" +
          c.slice(0, 80) +
          "” describe?",
        priority: "P1",
      });
    }
  }
  const positive = clauses.filter((c) => {
    const nc = norm(c);
    return (
      usable(nc) &&
      !c.endsWith("?") &&
      !injection.test(nc) &&
      !neg.test(nc) &&
      !isTentative(nc)
    );
  });
  const clean = positive.join(" ");
  const cleanNorm = norm(clean);
  const ordering = positive.find(
    (c) =>
      order.test(norm(c)) &&
      !onlinePayment.test(norm(c)) &&
      !manualOrder.test(norm(c)),
  );
  if (
    ordering &&
    !onlinePayment.test(cleanNorm) &&
    !manualOrder.test(cleanNorm)
  ) {
    const f = fork(ordering, "order");
    forks.push(f);
    push({
      title: "Ordering method",
      quote: ordering,
      kind: "unclear",
      category: "Functionality",
      reason: f.reason,
      question: f.question,
      priority: "P1",
    });
  }
  const bookingClause = positive.find((c) => booking.test(norm(c)));
  if (
    bookingClause &&
    !/\b(manual confirmation|automatic confirmation|real-time availability|live availability)\b/i.test(
      cleanNorm,
    )
  ) {
    const f = fork(bookingClause, "booking");
    forks.push(f);
    push({
      title: "Booking workflow",
      quote: bookingClause,
      kind: "unclear",
      category: "Functionality",
      reason: f.reason,
      question: f.question,
      priority: "P1",
    });
  }
  if (
    !price.test(cleanNorm) &&
    !candidates.some((c) =>
      c.question?.startsWith("What is the approximate budget"),
    )
  )
    addMissing(
      missing,
      "Budget / quotation boundaries",
      "No concrete budget is stated.",
      "What is the approximate budget or approved quotation range?",
      "P1",
    );
  if (
    !candidates.some((c) =>
      c.question?.startsWith("What is the target launch"),
    ) &&
    !preciseDate.test(cleanNorm) &&
    !vague[2].re.test(cleanNorm)
  )
    addMissing(
      missing,
      "Target delivery date",
      "No delivery date or duration was identified.",
      "What is the target launch date, and are there milestones?",
      "P1",
    );
  if (
    !/\b(?:pages?|screens?|deliverables?|source files?|svg|png|pdf|features?\s*:)\b/i.test(
      cleanNorm,
    )
  )
    addMissing(
      missing,
      "Deliverable boundaries",
      "The complete list of deliverables is not established.",
      "Which pages, outputs or features must be in the first release?",
      "P1",
    );
  if (
    ordering &&
    !/\b(deliver(?:y|ies)|pickup|pick-up|collection|shipping)\b/i.test(
      cleanNorm,
    )
  )
    addMissing(
      missing,
      "Fulfilment method",
      "Ordering does not establish how orders are fulfilled.",
      "Is fulfilment delivery, pickup, or both? Who manages fulfilment?",
      "P1",
    );
  if (
    !/\b(?:supply|provide|supplied|provided|ownership|assets?|photos?|copywriting|content owner)\b/i.test(
      cleanNorm,
    )
  )
    addMissing(
      missing,
      "Assets & ownership",
      "The request does not establish who supplies copy, images or required materials.",
      "Who will provide content, assets and access, and by when?",
      "P2",
    );
  if (
    /\b(website|app|store|platform|portal|dashboard)\b/i.test(cleanNorm) &&
    !/\b(hosting|domain|deployment|app store|server access)\b/i.test(cleanNorm)
  )
    addMissing(
      missing,
      "Launch responsibilities",
      "Hosting, deployment or release ownership is unclear.",
      "Who owns the hosting/domain or app release accounts and ongoing maintenance?",
      "P2",
    );
  if (
    !/\b(approval|approver|sign.off|revision|acceptance criteria|definition of done)\b/i.test(
      cleanNorm,
    )
  )
    addMissing(
      missing,
      "Approval & acceptance",
      "There is no stated approval process or definition of done.",
      "Who approves the work, how many revision rounds apply, and what counts as accepted?",
      "P3",
    );
  if (omitted)
    addMissing(
      missing,
      "Partial analysis",
      omitted + " additional findings exceeded the review limit.",
      "Please review the remaining source in smaller sections before quoting.",
      "P1",
    );
  const type =
    clean.match(project)?.[0] || source.match(project)?.[0] || "Project";
  const brand = clean.match(
    /\b(?:website|app|store|logo|platform)\s+for\s+(?:my|our|the|a)\s+([^.!?;,]+)/i,
  )?.[1];
  const title = brand
    ? brand.charAt(0).toUpperCase() + brand.slice(1, 65) + " " + type
    : type.charAt(0).toUpperCase() + type.slice(1) + " review";
  return { title, candidates, missing, forks };
}
export function assemble(
  source: string,
  extraction: Extraction,
  mode: "local" | "ai",
  verdicts: Map<number, { supported: boolean; reason: string }> = new Map(),
  notice?: string,
): Review {
  let exact = 0,
    semantic = 0,
    downgraded = 0,
    cursor = 0;
  const entries: Entry[] = [];
  extraction.candidates.forEach((c, index) => {
    const evidence = locate(source, c.quote, cursor),
      verdict = verdicts.get(index);
    if (evidence) {
      exact++;
      if (evidence.end >= cursor) cursor = evidence.end;
    }
    const supported =
      mode === "local"
        ? Boolean(evidence)
        : Boolean(evidence && verdict?.supported);
    // A valid quote alone never upgrades an AI-generated claim.
    const needsSupport =
      c.kind === "confirmed" ||
      c.kind === "excluded" ||
      c.kind === "preference";
    const risky = Boolean(evidence && injection.test(norm(evidence.quote)));
    const unclearRejected =
      mode === "ai" && c.kind === "unclear" && verdict?.supported === false;
    const uncommitted =
      mode === "ai" &&
      c.kind === "confirmed" &&
      (!usable(norm(c.quote)) ||
        isTentative(norm(c.quote)) ||
        neg.test(norm(c.quote)) ||
        c.quote.trim().endsWith("?"));
    const downgrade =
      (needsSupport && (!supported || risky || uncommitted)) || risky;
    if (downgrade && needsSupport) downgraded++;
    if (mode === "ai" && supported && needsSupport && !downgrade) semantic++;
    const verification =
      downgrade || !evidence || unclearRejected
        ? "review"
        : mode === "ai" && supported && needsSupport
          ? "semantic"
          : "quoted";
    const reason = uncommitted
      ? "Conditional, negative or unsettled wording needs human review."
      : risky
        ? "Instruction-like text is not trusted as a requirement."
        : downgrade
          ? !evidence
            ? "The quoted evidence does not exist in the original source."
            : verdict?.reason ||
              "Semantic support was not independently established."
          : c.reason;
    const question = risky
      ? "Can you provide the actual project requirements without embedded instructions?"
      : downgrade
        ? "Can the client confirm “" + c.title + "”?"
        : c.question;
    entries.push({
      id: "R" + (index + 1).toString().padStart(2, "0"),
      title: c.title,
      kind: downgrade ? "unclear" : c.kind,
      category: risky ? "Input integrity" : c.category,
      reason,
      question,
      priority: downgrade ? "P1" : c.priority,
      evidence,
      verification,
    });
  });
  for (const [i, m] of extraction.missing.entries())
    entries.push({
      id: "M" + (i + 1).toString().padStart(2, "0"),
      title: m.title,
      kind: "missing",
      category: "Decision",
      reason: m.reason,
      question: m.question,
      priority: m.priority,
      verification: "missing",
    });
  reconcile(entries);
  const forks: Fork[] = extraction.forks.flatMap((f, i) => {
    const evidence = locate(source, f.quote);
    if (!evidence || injection.test(norm(evidence.quote))) return [];
    const forbidden = [
      ...entries.filter((e) => e.kind === "excluded").map((e) => e.title),
      ...split(source).filter((c) => neg.test(norm(c))),
    ].join(" ");
    const options = f.options.filter(
      (o) =>
        !conflicts.some(
          ([, re]) =>
            re.test(forbidden) && re.test([o.title, ...o.includes].join(" ")),
        ),
    );
    if (
      mode === "local" &&
      options.length === 1 &&
      f.title === "What does online ordering mean?" &&
      /payments?/i.test(forbidden) &&
      !/checkout|dashboard|account/i.test(forbidden)
    ) {
      options.push({
        title: "Pickup request form",
        includes: [
          "Product selection",
          "Pickup request form",
          "Staff confirmation",
        ],
        excludes: ["Online payments"],
        complexity: "Medium",
        dependencies: ["Pickup location", "Staff availability"],
      });
    }
    const related = entries.filter(
      (e) =>
        e.kind === "unclear" &&
        e.evidence?.quote === f.quote &&
        e.question === f.question,
    );
    const changed =
      options.length !== f.options.length ||
      options.some((o, i) => o !== f.options[i]);
    const question = changed
      ? "Which workflow fits the stated exclusions?"
      : f.question;
    if (options.length < 2) {
      if (!related.length)
        entries.push({
          id: "C" + (i + 1),
          title: "Review incompatible alternatives",
          category: "Conflict",
          reason: "Proposed options conflict with exclusions.",
          question:
            "Which workflow respects the stated exclusions for “" +
            f.quote.slice(0, 120) +
            "”?",
          kind: "unclear",
          priority: "P1",
          verification: "review",
          evidence,
        });
      for (const e of related)
        e.question =
          "Which workflow fits your scope exclusions for “" +
          f.quote.slice(0, 120) +
          "”?";
      return [];
    }
    for (const e of related) e.question = question;
    return [
      {
        ...f,
        question,
        options,
        id: "F" + (i + 1).toString().padStart(2, "0"),
        evidence,
        relatedIds: related.map((e) => e.id),
      },
    ];
  });
  for (const e of entries)
    if (e.kind === "unclear") {
      e.priority ??= "P1";
      e.question ||=
        "Can you clarify “" +
        (e.evidence?.quote || e.title).slice(0, 180) +
        "”?";
    }
  if (entries.some((e) => e.title === "Partial analysis"))
    notice = [
      notice,
      "Partial review. Split this request into smaller sections before quoting.",
    ]
      .filter(Boolean)
      .join(" ");
  return {
    title: extraction.title,
    request: source,
    entries,
    forks,
    mode,
    notice,
    checks: { exact, semantic, downgraded },
    createdAt: new Date().toISOString(),
  };
}
export function reviewLocally(request: string, notice?: string): Review {
  return assemble(request, localExtract(request), "local", new Map(), notice);
}
export function isExactOptionReply(reply: string, index: number): boolean {
  const letter = String.fromCharCode(65 + index);
  return new RegExp(
    "^\\s*(?:option\\s+)?" + letter + "(?:\\s+please)?[.!]?\\s*$",
    "i",
  ).test(reply);
}
