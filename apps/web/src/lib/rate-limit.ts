import "server-only";

/**
 * Small in-memory sliding-window limiter (per server instance).
 *
 * Two limits protect the Anthropic bill: one per visitor, and one shared by everyone, so even a
 * visitor who changes IP for every request can't spend more than the global cap.
 */
const hits = new Map<string, { times: number[]; windowMs: number }>();
const MAX_KEYS = 5000;

export function rateLimit(key: string, limit: number, windowMs: number): boolean {
  const now = Date.now();
  // Forget visitors whose window has passed. The map is ordered least recently used first.
  for (const [k, h] of hits) {
    if (now - (h.times.at(-1) ?? 0) < h.windowMs) break;
    hits.delete(k);
  }
  const times = (hits.get(key)?.times ?? []).filter((t) => now - t < windowMs);
  const ok = times.length < limit;
  if (ok) times.push(now);
  // Re-insert so Map order stays least recently used first. A limited key is refreshed too, so it
  // can't be pushed out by eviction to reset its window.
  hits.delete(key);
  hits.set(key, { times, windowMs });
  // Evict the oldest keys only. (Clearing the whole map would reset every visitor's limit.)
  while (hits.size > MAX_KEYS) hits.delete(hits.keys().next().value as string);
  return ok;
}

/**
 * The visitor's IP as seen by the hosting platform. `x-real-ip` is set by the platform (Vercel)
 * and not taken from the client. With only `x-forwarded-for`, use the right-most entry: the hop
 * added by our own proxy. The left-most entries are whatever the client chose to send.
 */
export function clientKey(req: Request): string {
  const real = req.headers.get("x-real-ip")?.trim();
  if (real) return real;
  const hops = req.headers.get("x-forwarded-for")?.split(",").map((s) => s.trim()).filter(Boolean);
  return hops?.length ? hops[hops.length - 1] : "local";
}

/**
 * Ask Pip's shared budget, for answers and quiz questions together. Per visitor first (so one
 * visitor's rejected requests don't use up everyone's share), then a global cap: however many IPs a
 * caller uses, the site makes at most 300 calls an hour per instance.
 */
export function pipAllowed(req: Request): boolean {
  return rateLimit(`tutor:${clientKey(req)}`, 20, 10 * 60_000) && siteAllowed();
}

/** One more call from the site-wide budget. A quiz question that must be written again takes its own slot. */
export function siteAllowed(): boolean {
  return rateLimit("tutor:all", 300, 60 * 60_000);
}
