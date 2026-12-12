import { getRedis, type RedisCommands } from "../redis/client";

export interface JsonCache {
  get<T>(key: string): Promise<T | null>;
  set<T>(key: string, value: T, ttlSeconds: number): Promise<void>;
  delete(key: string): Promise<void>;
}

const CACHE_PREFIX = "ar:cache:";
const MAX_MEMORY_ENTRIES = 1_000;

interface MemoryEntry {
  serialized: string;
  expiresAt: number;
}

const memory = new Map<string, MemoryEntry>();
let warnedFallback = false;

function warnFallback(): void {
  if (warnedFallback) return;
  warnedFallback = true;
  console.warn("[cache] Redis недоступен — использую in-memory JSON-кэш.");
}

function fullKey(key: string): string {
  return `${CACHE_PREFIX}${key}`;
}

function pruneMemory(now: number): void {
  for (const [key, entry] of memory) {
    if (entry.expiresAt <= now) memory.delete(key);
  }
  while (memory.size > MAX_MEMORY_ENTRIES) {
    const oldest = memory.keys().next().value;
    if (oldest === undefined) break;
    memory.delete(oldest);
  }
}

function readMemory(key: string): string | null {
  pruneMemory(Date.now());
  const entry = memory.get(key);
  if (!entry) return null;
  if (entry.expiresAt <= Date.now()) {
    memory.delete(key);
    return null;
  }
  return entry.serialized;
}

function writeMemory(key: string, serialized: string, ttlSeconds: number): void {
  const ttlMs = Math.max(1, Math.floor(ttlSeconds)) * 1_000;
  memory.set(key, { serialized, expiresAt: Date.now() + ttlMs });
  pruneMemory(Date.now());
}

function parseJson<T>(serialized: string | null): T | null {
  if (serialized === null) return null;
  try {
    return JSON.parse(serialized) as T;
  } catch {
    return null;
  }
}

/**
 * JSON-кэш: Redis SET/GET с TTL при REDIS_URL, иначе in-memory Map.
 * Любая ошибка Redis не ломает запрос — чтение/запись уходит в память.
 */
export const jsonCache: JsonCache = {
  async get<T>(key: string): Promise<T | null> {
    const cacheKey = fullKey(key);
    const redis = getRedis();
    if (redis) {
      try {
        const serialized = await redis.get(cacheKey);
        return parseJson<T>(serialized);
      } catch {
        warnFallback();
      }
    }
    return parseJson<T>(readMemory(cacheKey));
  },

  async set<T>(key: string, value: T, ttlSeconds: number): Promise<void> {
    const cacheKey = fullKey(key);
    const seconds = Math.max(1, Math.floor(ttlSeconds));
    let serialized: string;
    try {
      serialized = JSON.stringify(value);
    } catch {
      return;
    }

    const redis = getRedis();
    if (redis) {
      try {
        await redis.set(cacheKey, serialized, "EX", seconds);
      } catch {
        warnFallback();
        writeMemory(cacheKey, serialized, seconds);
      }
      return;
    }
    writeMemory(cacheKey, serialized, seconds);
  },

  async delete(key: string): Promise<void> {
    const cacheKey = fullKey(key);
    memory.delete(cacheKey);
    const redis: RedisCommands | null = getRedis();
    if (!redis) return;
    try {
      await redis.del(cacheKey);
    } catch {
      warnFallback();
    }
  },
};

/** Очистка памяти между тестами; Redis-ключи живут по TTL/управляются fake-клиентом. */
export function resetJsonCacheForTests(): void {
  memory.clear();
  warnedFallback = false;
}
