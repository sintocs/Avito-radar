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

/**
 * In-memory token bucket. В одном инстансе работает без внешних зависимостей;
 * для multi-instance production нужен Redis (см. docs/architecture.md).
 */
export function consumeRateLimit(key: string, limit: number, windowMs: number): RateLimitResult {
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
