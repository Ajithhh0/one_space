/**
 * Small in-memory sliding-window rate limiter for auth-sensitive Server
 * Actions (login, register, password reset). Per-instance only — fine for a
 * single Node process, but on a multi-instance deploy each instance tracks
 * its own counts. Swap for a Redis-backed limiter (e.g. Upstash) if you run
 * more than one instance behind a load balancer.
 */

const buckets = new Map<string, number[]>();

const WINDOW_MS = 10 * 60 * 1000; // 10 minutes

setInterval(
  () => {
    const cutoff = Date.now() - WINDOW_MS;
    for (const [key, hits] of buckets) {
      const kept = hits.filter((t) => t > cutoff);
      if (kept.length === 0) buckets.delete(key);
      else buckets.set(key, kept);
    }
  },
  5 * 60 * 1000,
).unref?.();

export function rateLimit(key: string, limit: number, windowMs = WINDOW_MS) {
  const now = Date.now();
  const cutoff = now - windowMs;
  const hits = (buckets.get(key) ?? []).filter((t) => t > cutoff);

  if (hits.length >= limit) {
    return { success: false as const, retryAfterMs: hits[0] + windowMs - now };
  }

  hits.push(now);
  buckets.set(key, hits);
  return { success: true as const, retryAfterMs: 0 };
}
