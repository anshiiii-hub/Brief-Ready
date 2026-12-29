import { readBody } from "@/lib/body";
import { NextResponse } from "next/server";
import { inputSchema } from "@/lib/types";
import { reviewLocally } from "@/lib/engine";
import { aiReview, hasKey } from "@/lib/gemini";
import { allow, clientIp } from "@/lib/rate";
export const runtime = "nodejs";
export const maxDuration = 60;
const NO_STORE = { "Cache-Control": "no-store" };
export async function GET() {
  return NextResponse.json({ aiAvailable: hasKey() }, { headers: NO_STORE });
}
export async function POST(req: Request) {
  try {
    const raw = await readBody(req, 100000);
    if (raw === null)
      return NextResponse.json(
        { error: "Request is too large." },
        { status: 413, headers: NO_STORE },
      );
    const parsed = inputSchema.safeParse(JSON.parse(raw));
    if (!parsed.success)
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid request." },
        { status: 400, headers: NO_STORE },
      );
    const { request, mode, provider } = parsed.data;
    const ip = clientIp(req);
    if (mode === "local" && !allow("local:" + ip, 60))
      return NextResponse.json(
        { error: "Too many requests. Please wait a moment and try again." },
        { status: 429, headers: NO_STORE },
      );
    if (mode === "ai" && (!allow("ai:" + ip, 6) || !allow("ai-global", 30)))
      return NextResponse.json(
        reviewLocally(
          request,
          "AI rate limit reached. A live local audit is shown.",
        ),
        { headers: NO_STORE },
      );
    return NextResponse.json(
      mode === "ai"
        ? await aiReview(request, provider)
        : reviewLocally(request),
      { headers: NO_STORE },
    );
  } catch {
    return NextResponse.json(
      { error: "Invalid request. Please check your input and try again." },
      { status: 400, headers: NO_STORE },
    );
  }
}
