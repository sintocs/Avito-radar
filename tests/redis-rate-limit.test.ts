import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { consumeRateLimit } from "../src/server/api/rate-limit";
import {
  getRedis,
  isRedisConfigured,
  resetRedisClientForTests,
  setRedisClientForTests,
  type RedisCommands,
} from "../src/server/redis/client";

function fakeRedis(evalImpl: () => Promise<unknown>): { redis: RedisCommands; evalMock: ReturnType<typeof vi.fn> } {
  const evalMock = vi.fn(evalImpl);
  const redis = {
    eval: evalMock,
    hset: vi.fn(async () => 1),
    hgetall: vi.fn(async () => ({})),
    pexpire: vi.fn(async () => 1),
    del: vi.fn(async () => 1),
    set: vi.fn(async () => "OK"),
    get: vi.fn(async () => null),
  } as unknown as RedisCommands;
  return { redis, evalMock };
}

beforeEach(() => {
  resetRedisClientForTests();
});

afterEach(() => {
  resetRedisClientForTests();
});

describe("Redis rate limit", () => {
  it("использует атомарный fixed-window и корректные remaining/Retry-After", async () => {
    const { redis, evalMock } = fakeRedis(async () => [1, 60_000]);
    evalMock
      .mockResolvedValueOnce([1, 60_000])
      .mockResolvedValueOnce([2, 60_000])
      .mockResolvedValueOnce([3, 30_000]);
    setRedisClientForTests(redis);

    expect(isRedisConfigured()).toBe(true);
    expect(getRedis()).toBe(redis);

    const first = await consumeRateLimit("redis-key", 2, 60_000);
    expect(first).toEqual({ allowed: true, remaining: 1, retryAfterSeconds: 0 });

    const second = await consumeRateLimit("redis-key", 2, 60_000);
    expect(second).toEqual({ allowed: true, remaining: 0, retryAfterSeconds: 0 });

    const third = await consumeRateLimit("redis-key", 2, 60_000);
    expect(third).toEqual({ allowed: false, remaining: 0, retryAfterSeconds: 30 });

    expect(evalMock).toHaveBeenCalledWith(
      expect.stringContaining("INCR"),
      1,
      "ar:rl:2:60000:redis-key",
      60_000,
    );
  });

  it("при ошибке Redis делает fallback в память", async () => {
    const { redis, evalMock } = fakeRedis(async () => {
      throw new Error("redis down");
    });
    setRedisClientForTests(redis);

    const key = `fallback|${Date.now()}|${Math.random()}`;
    expect((await consumeRateLimit(key, 2, 60_000)).allowed).toBe(true);
    expect((await consumeRateLimit(key, 2, 60_000)).allowed).toBe(true);
    expect((await consumeRateLimit(key, 2, 60_000)).allowed).toBe(false);
    expect(evalMock).toHaveBeenCalled();
  });

  it("без Redis работает только in-memory", async () => {
    setRedisClientForTests(null);
    expect(isRedisConfigured()).toBe(false);
    expect(getRedis()).toBeNull();
    const key = `memory|${Date.now()}|${Math.random()}`;
    expect((await consumeRateLimit(key, 1, 60_000)).allowed).toBe(true);
    expect((await consumeRateLimit(key, 1, 60_000)).allowed).toBe(false);
  });
});
