import { test } from "node:test";
import assert from "node:assert/strict";
import { POST as reviewPost, GET } from "../app/api/review/route";
import { POST as resolvePost } from "../app/api/resolve/route";
import { aiReview } from "../lib/gemini";
import { examples } from "../lib/examples";
delete process.env.GROQ_API_KEY; // isolate provider tests from shell configuration
function request(value: unknown) {
  return new Request("http://localhost/api/review", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(value),
  });
}
test("review API returns live audit for arbitrary input", async () => {
  const res = await reviewPost(
    request({
      request:
        "Build an appointment booking application for our clinic. No online payments.",
      mode: "local",
    }),
  );
  assert.equal(res.status, 200);
  const data = await res.json();
  assert.equal(data.mode, "local");
  assert.ok(
    data.forks.some((f: { title: string }) => f.title.includes("bookings")),
  );
  assert.ok(
    data.entries.some(
      (e: { kind: string; title: string }) =>
        e.kind === "excluded" && e.title.includes("payments"),
    ),
  );
});
test("API validates malformed or empty inputs", async () => {
  assert.equal((await reviewPost(request({ request: "" }))).status, 400);
  assert.equal(
    (
      await reviewPost(
        new Request("http://localhost", { method: "POST", body: "not json" }),
      )
    ).status,
    400,
  );
});
test("no key returns labelled local fallback", async () => {
  const before = process.env.GEMINI_API_KEY;
  delete process.env.GEMINI_API_KEY;
  try {
    const config = await (await GET()).json();
    assert.equal(config.aiAvailable, false);
    const r = await (
      await reviewPost(request({ request: examples[0].request, mode: "ai" }))
    ).json();
    assert.equal(r.mode, "local");
    assert.ok(r.notice.includes("not configured"));
  } finally {
    if (before !== undefined) process.env.GEMINI_API_KEY = before;
  }
});
test("reply API validates exact choice and does not approve arbitrary text", async () => {
  const input = {
    forkId: "F01",
    option: {
      title: "Manual",
      includes: ["Form"],
      excludes: ["Pay"],
      complexity: "Lower",
      dependencies: [],
    },
    index: 0,
  };
  const yes = await (
    await resolvePost(request({ ...input, reply: "A" }))
  ).json();
  assert.equal(yes.status, "confirmed");
  const no = await (
    await resolvePost(request({ ...input, reply: "A but with extra payments" }))
  ).json();
  assert.equal(no.status, "recorded");
});
test("mocked provider: extraction and independent critic reject unsupported claim", async () => {
  const orig = globalThis.fetch;
  const key = process.env.GEMINI_API_KEY;
  process.env.GEMINI_API_KEY = "mock-test-only";
  let calls = 0;
  const extraction = {
    title: "Website",
    candidates: [
      {
        title: "Website",
        quote: "Need a modern website.",
        kind: "confirmed",
        reason: "Explicit",
        category: "Scope",
      },
      {
        title: "React framework",
        quote: "Need a modern website.",
        kind: "confirmed",
        reason: "Unsupported",
        category: "Technology",
      },
    ],
    missing: [],
    forks: [],
  };
  const verdicts = {
    verdicts: [
      { index: 0, supported: true, reason: "Explicit" },
      { index: 1, supported: false, reason: "Technology not stated" },
    ],
  };
  globalThis.fetch = async () =>
    new Response(
      JSON.stringify({
        candidates: [
          {
            content: {
              parts: [
                { text: JSON.stringify(calls++ === 0 ? extraction : verdicts) },
              ],
            },
          },
        ],
      }),
      { status: 200 },
    );
  try {
    const r = await aiReview("Need a modern website.");
    assert.equal(calls, 2);
    assert.equal(r.mode, "ai");
    assert.equal(r.entries[0].kind, "confirmed");
    assert.equal(r.entries[1].kind, "unclear");
  } finally {
    globalThis.fetch = orig;
    if (key === undefined) delete process.env.GEMINI_API_KEY;
    else process.env.GEMINI_API_KEY = key;
  }
});
test("mocked provider outage falls back rather than faking results", async () => {
  const orig = globalThis.fetch;
  const key = process.env.GEMINI_API_KEY;
  process.env.GEMINI_API_KEY = "mock-test-only";
  globalThis.fetch = async () => new Response("", { status: 429 });
  try {
    const r = await aiReview(examples[0].request);
    assert.equal(r.mode, "local");
    assert.ok(r.notice?.includes("did not complete"));
  } finally {
    globalThis.fetch = orig;
    if (key === undefined) delete process.env.GEMINI_API_KEY;
    else process.env.GEMINI_API_KEY = key;
  }
});
test("mocked provider critic failure downgrades a previously extracted claim", async () => {
  const orig = globalThis.fetch;
  const key = process.env.GEMINI_API_KEY;
  process.env.GEMINI_API_KEY = "mock-test-only";
  let calls = 0;
  globalThis.fetch = async () =>
    calls++ === 0
      ? new Response(
          JSON.stringify({
            candidates: [
              {
                content: {
                  parts: [
                    {
                      text: JSON.stringify({
                        title: "Site",
                        candidates: [
                          {
                            title: "Website",
                            quote: "Need a website.",
                            kind: "confirmed",
                            reason: "Explicit",
                            category: "Scope",
                          },
                        ],
                        missing: [],
                        forks: [],
                      }),
                    },
                  ],
                },
              },
            ],
          }),
          { status: 200 },
        )
      : new Response("", { status: 503 });
  try {
    const r = await aiReview("Need a website.");
    assert.equal(r.mode, "ai");
    assert.equal(r.entries[0].kind, "unclear");
    assert.ok(r.notice?.includes("unavailable"));
  } finally {
    globalThis.fetch = orig;
    if (key === undefined) delete process.env.GEMINI_API_KEY;
    else process.env.GEMINI_API_KEY = key;
  }
});

test("reject oversized UTF-8 bodies even without a content length", async () => {
  for (const [endpoint, count] of [
    [reviewPost, 34000],
    [resolvePost, 5400],
  ] as const) {
    const input = request({ reply: "界".repeat(count) });
    assert.equal(input.headers.get("content-length"), null);
    assert.equal((await endpoint(input)).status, 413);
  }
});

for (const scenario of [
  "Groq only",
  "select Groq",
  "select Gemini",
  "Gemini recovers after 503",
  "Gemini quota",
  "critic outage",
  "both unavailable",
]) {
  test("provider routing: " + scenario, async (t) => {
    const previous = { ...process.env };
    t.after(() => {
      process.env = previous;
    });
    process.env.GEMINI_API_KEY = scenario === "Groq only" ? "" : "mock-primary";
    process.env.GROQ_API_KEY = "mock-backup";
    const calls: string[] = [];
    const quote = "Need a website.";
    const extraction = {
      title: "Site",
      candidates: [
        {
          title: "Website",
          quote,
          kind: "confirmed",
          reason: "Explicit",
          category: "Scope",
        },
      ],
      missing: [],
      forks: [],
    };
    const critic = {
      verdicts: [{ index: 0, supported: true, reason: "Explicit" }],
    };
    t.mock.method(
      globalThis,
      "fetch",
      async (url: string, init: RequestInit) => {
        const host = new URL(url).hostname;
        calls.push(host);
        if (host === "generativelanguage.googleapis.com") {
          if (scenario === "Gemini recovers after 503") {
            if (calls.length === 1) return new Response("", { status: 503 });
            const data = calls.length === 2 ? extraction : critic;
            return Response.json({
              candidates: [
                { content: { parts: [{ text: JSON.stringify(data) }] } },
              ],
            });
          }
          if (scenario === "critic outage" && calls.length === 1)
            return Response.json({
              candidates: [
                { content: { parts: [{ text: JSON.stringify(extraction) }] } },
              ],
            });
          return new Response("", { status: 429 });
        }
        if (scenario === "both unavailable")
          return new Response("", { status: 503 });
        const body = JSON.parse(String(init.body));
        const content = body.messages[0].content.includes("CLAIMS:")
          ? critic
          : extraction;
        return Response.json({
          choices: [{ message: { content: JSON.stringify(content) } }],
        });
      },
    );
    const provider =
      scenario === "select Groq"
        ? "groq"
        : scenario === "select Gemini"
          ? "gemini"
          : undefined;
    const input = request({ request: quote, mode: "ai", provider });
    input.headers.set("x-real-ip", "provider-test-" + scenario);
    const result = await (await reviewPost(input)).json();
    const primary = "generativelanguage.googleapis.com",
      backup = "api.groq.com";
    assert.deepEqual(
      calls,
      scenario === "Gemini recovers after 503"
        ? [primary, primary, primary]
        : scenario === "select Gemini"
          ? [primary]
          : scenario === "Groq only" || scenario === "select Groq"
            ? [backup, backup]
            : scenario === "critic outage"
              ? [primary, primary, backup]
              : scenario === "both unavailable"
                ? [primary, backup]
                : [primary, backup, backup],
    );
    if (scenario === "both unavailable" || scenario === "select Gemini")
      assert.equal(result.mode, "local");
    else {
      assert.equal(
        result.provider,
        scenario === "Gemini recovers after 503"
          ? "Gemini"
          : scenario === "critic outage"
            ? "Gemini + Groq"
            : "Groq",
      );
      assert.equal(result.checks.semantic, 1);
    }
  });
}

test("Groq respects a short retry delay once and stops on repeated throttling", async (t) => {
  const previous = { ...process.env };
  t.after(() => {
    process.env = previous;
  });
  delete process.env.GEMINI_API_KEY;
  process.env.GROQ_API_KEY = "mock-only";
  const calls = t.mock.method(
    globalThis,
    "fetch",
    async () =>
      new Response("", {
        status: 429,
        headers: { "retry-after": "0.001" },
      }),
  );
  const review = await aiReview(examples[0].request);
  assert.equal(calls.mock.callCount(), 2);
  assert.equal(review.mode, "local");
});

test("resolve rejects empty forkId and returns Cache-Control no-store", async () => {
  const res = await resolvePost(
    request({
      forkId: "",
      option: {
        title: "Manual",
        includes: ["Form"],
        excludes: [],
        complexity: "Lower",
        dependencies: [],
      },
      reply: "A",
      index: 0,
    }),
  );
  assert.equal(res.status, 400);
  assert.equal(res.headers.get("cache-control"), "no-store");
});

test("rate limiter does not wipe ai-global when buckets overflow", async () => {
  const { allow } = await import("../lib/rate");
  assert.equal(allow("ai-global-test", 1, 60000), true);
  for (let i = 0; i < 2100; i++) allow("spam-ip-" + i, 1, 60000);
  assert.equal(allow("ai-global-test", 1, 60000), false);
});

test("review API rejects spoofed leftmost x-forwarded-for bypass and sets no-store on errors", async (t) => {
  const previous = { ...process.env };
  t.after(() => {
    process.env = previous;
  });
  delete process.env.GEMINI_API_KEY;
  delete process.env.GROQ_API_KEY;
  const errRes = await reviewPost(request({ request: "" }));
  assert.equal(errRes.status, 400);
  assert.equal(errRes.headers.get("cache-control"), "no-store");
  for (let i = 0; i < 6; i++) {
    const res = await reviewPost(
      new Request("http://localhost/api/review", {
        method: "POST",
        headers: {
          "content-type": "application/json",
          "x-forwarded-for": "10.0.0." + i + ", 198.51.100.42",
        },
        body: JSON.stringify({ request: examples[0].request, mode: "ai" }),
      }),
    );
    const data = await res.json();
    assert.ok(!data.notice?.includes("rate limit"));
  }
  const blocked = await reviewPost(
    new Request("http://localhost/api/review", {
      method: "POST",
      headers: {
        "content-type": "application/json",
        "x-forwarded-for": "10.0.0.99, 198.51.100.42",
      },
      body: JSON.stringify({ request: examples[0].request, mode: "ai" }),
    }),
  );
  assert.equal(blocked.headers.get("cache-control"), "no-store");
  const blockedData = await blocked.json();
  assert.ok(blockedData.notice?.includes("rate limit"));
});

test("malformed JSON from Gemini triggers repair/failover cleanly without misreporting provider", async (t) => {
  const previous = { ...process.env };
  t.after(() => {
    process.env = previous;
  });
  process.env.GEMINI_API_KEY = " mock-primary ";
  process.env.GROQ_API_KEY = "mock-backup";
  const quote = "Need a website.";
  const extraction = {
    title: "Site",
    candidates: [
      {
        title: "Website",
        quote,
        kind: "confirmed",
        reason: "Explicit",
        category: "Scope",
      },
    ],
    missing: [],
    forks: [],
  };
  const critic = {
    verdicts: [{ index: 0, supported: true, reason: "Explicit" }],
  };
  t.mock.method(globalThis, "fetch", async (url: string, init: RequestInit) => {
    const host = new URL(url).hostname;
    if (host === "generativelanguage.googleapis.com")
      return Response.json({
        candidates: [{ content: { parts: [{ text: "not valid json" }] } }],
      });
    const body = JSON.parse(String(init.body));
    const content = body.messages[0].content.includes("CLAIMS:")
      ? critic
      : extraction;
    return Response.json({
      choices: [{ message: { content: JSON.stringify(content) } }],
    });
  });
  const r = await aiReview(quote);
  assert.equal(r.mode, "ai");
  assert.equal(r.provider, "Groq");
});
