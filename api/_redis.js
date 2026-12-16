// Tiny Redis client for Vercel functions. Talks to Upstash Redis over HTTPS (no extra packages).
// Works with either variable naming that Vercel / Upstash creates:
//   UPSTASH_REDIS_REST_URL + UPSTASH_REDIS_REST_TOKEN
//   KV_REST_API_URL        + KV_REST_API_TOKEN
const URL_ = process.env.UPSTASH_REDIS_REST_URL || process.env.KV_REST_API_URL;
const TOKEN = process.env.UPSTASH_REDIS_REST_TOKEN || process.env.KV_REST_API_TOKEN;

export const redisConfigured = Boolean(URL_ && TOKEN);

/** Run several commands in one round trip. Returns an array of results (throws on any error). */
export async function pipeline(commands) {
  if (!redisConfigured) throw new Error('Redis is not configured');
  const r = await fetch(`${URL_.replace(/\/$/, '')}/pipeline`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${TOKEN}`, 'Content-Type': 'application/json' },
    body: JSON.stringify(commands),
  });
  if (!r.ok) throw new Error(`Redis HTTP ${r.status}`);
  const out = await r.json();
  return out.map((o) => {
    if (o.error) throw new Error(`Redis: ${o.error}`);
    return o.result;
  });
}

export async function cmd(...args) {
  return (await pipeline([args]))[0];
}

/** The visitor's IP address as reported by Vercel's edge (which overwrites any value the client sends). */
export function clientIp(req) {
  const real = req.headers['x-real-ip'];
  if (real) return String(real).trim();
  return String(req.headers['x-forwarded-for'] || 'unknown').split(',')[0].trim();
}

const memoryHits = new Map(); // fallback when Redis is not set up: only counts within one server instance

/**
 * Fixed-window rate limit. Returns true when the request is allowed.
 * Uses Redis when configured (shared by every serverless instance), otherwise an in-memory counter.
 * If Redis is unreachable it allows the request rather than blocking real visitors.
 */
export async function rateLimit(name, id, limit, windowSeconds) {
  const key = `rl:${name}:${id}`;
  if (redisConfigured) {
    try {
      // SET ... NX starts the window only once, so retrying does not keep extending the block.
      const [, count] = await pipeline([['SET', key, 0, 'EX', windowSeconds, 'NX'], ['INCR', key]]);
      return count <= limit;
    } catch (err) {
      console.error('rate limit error', err);
      return true;
    }
  }
  const now = Date.now();
  const entry = memoryHits.get(key);
  if (!entry || entry.resetAt <= now) {
    memoryHits.set(key, { count: 1, resetAt: now + windowSeconds * 1000 });
    if (memoryHits.size > 5000) {
      for (const [k, v] of memoryHits) if (v.resetAt <= now) memoryHits.delete(k);
    }
    return true;
  }
  entry.count += 1;
  return entry.count <= limit;
}
