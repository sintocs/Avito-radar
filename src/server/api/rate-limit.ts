import { getRedis } from "../redis/client";

export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  retryAfterSeconds: number;
}

interface TokenBucket {
  tokens: number;
  updatedAt: number;
}

type GlobalWithBuckets = typeof globalThis & {
  __avitoRadarRateLimit?: Map<string, TokenBucket>;
};

function bucketStore(): Map<string, TokenBucket> {
  const globalStore = globalThis as GlobalWithBuckets;
  if (!globalStore.__avitoRadarRateLimit) {
    globalStore.__avitoRadarRateLimit = new Map();
  }
  return globalStore.__avitoRadarRateLimit;
}

/** Атомарное fixed-window окно: INCR + PEXPIRE, возвращает [count, pttl]. */
const REDIS_RATE_LIMIT_SCRIPT = `
local current = redis.call('INCR', KEYS[1])
if current == 1 then
  redis.call('PEXPIRE', KEYS[1], ARGV[1])
end
local ttl = redis.call('PTTL', KEYS[1])
return {current, ttl}
`;

let warnedFallback = false;

function warnFallback(): void {
  if (warnedFallback) return;
  warnedFallback = true;
  console.warn("[rate-limit] Redis недоступен — использую in-memory fallback.");
}

function consumeInMemory(key: string, limit: number, windowMs: number): RateLimitResult {
  const store = bucketStore();
  const now = Date.now();
  const bucket = store.get(key);
  const refillPerMs = limit / windowMs;

  const tokens = bucket
    ? Math.min(limit, bucket.tokens + (now - bucket.updatedAt) * refillPerMs)
    : limit;

  if (tokens < 1) {
    const missing = 1 - tokens;
    store.set(key, { tokens, updatedAt: now });
    return {
      allowed: false,
      remaining: 0,
      retryAfterSeconds: Math.max(1, Math.ceil(missing / refillPerMs / 1000)),
    };
  }

  store.set(key, { tokens: tokens - 1, updatedAt: now });

  if (store.size > 5000) {
    const cutoff = now - windowMs * 2;
    for (const [bucketKey, value] of store) {
      if (value.updatedAt < cutoff) store.delete(bucketKey);
    }
  }

  return {
    allowed: true,
    remaining: Math.floor(tokens - 1),
    retryAfterSeconds: 0,
  };
}

function parseRedisResult(raw: unknown): { count: number; ttlMs: number } | null {
  if (!Array.isArray(raw) || raw.length < 2) return null;
  const count = Number(raw[0]);
  const ttlMs = Number(raw[1]);
  if (!Number.isFinite(count) || count < 0) return null;
  if (!Number.isFinite(ttlMs)) return null;
  return { count, ttlMs };
}

/**
 * Distributed fixed-window rate limit через Redis.
 * Без REDIS_URL — in-memory token bucket; при ошибке Redis — безопасный fallback в память.
 */
export async function consumeRateLimit(key: string, limit: number, windowMs: number): Promise<RateLimitResult> {
  const redis = getRedis();
  if (redis) {
    try {
      const redisKey = `ar:rl:${limit}:${windowMs}:${key}`;
      const raw = await redis.eval(REDIS_RATE_LIMIT_SCRIPT, 1, redisKey, windowMs);
      const parsed = parseRedisResult(raw);
      if (!parsed) throw new Error("Unexpected rate limit response");

      const allowed = parsed.count <= limit;
      const retryAfterSeconds = allowed
        ? 0
        : Math.max(1, Math.ceil((parsed.ttlMs > 0 ? parsed.ttlMs : windowMs) / 1000));

      return {
        allowed,
        remaining: Math.max(0, limit - parsed.count),
        retryAfterSeconds,
      };
    } catch {
      warnFallback();
    }
  }

  return consumeInMemory(key, limit, windowMs);
}
