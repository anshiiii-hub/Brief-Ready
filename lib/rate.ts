const buckets = new Map<string, { count: number; until: number }>();
const PROTECTED_PREFIX = "ai-global";
export function clientIp(req: Request) {
  const direct =
    req.headers.get("cf-connecting-ip") ||
    req.headers.get("true-client-ip") ||
    req.headers.get("x-real-ip");
  if (direct?.trim()) return direct.trim();
  const xff = req.headers.get("x-forwarded-for");
  if (!xff) return "unknown";
  const parts = xff
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
  return parts[parts.length - 1] || "unknown";
}
export function allow(key: string, limit = 12, windowMs = 60000) {
  const now = Date.now();
  if (buckets.size > 1000) {
    for (const [k, v] of buckets) if (v.until <= now) buckets.delete(k);
    if (buckets.size > 2000) {
      for (const k of buckets.keys()) {
        if (k.startsWith(PROTECTED_PREFIX)) continue;
        buckets.delete(k);
        if (buckets.size <= 1500) break;
      }
    }
  }
  const bucket = buckets.get(key);
  if (!bucket || bucket.until <= now) {
    buckets.set(key, { count: 1, until: now + windowMs });
    return true;
  }
  if (bucket.count >= limit) return false;
  bucket.count++;
  return true;
}
