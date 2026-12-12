import { beforeEach, describe, expect, it } from "vitest";
import { consumeRateLimit } from "../src/server/api/rate-limit";
import { setRedisClientForTests } from "../src/server/redis/client";

beforeEach(() => {
  setRedisClientForTests(null);
});

describe("rate limit: in-memory fallback", () => {
  it("пропускает в пределах лимита и блокирует сверх него", async () => {
    const key = `test|${Date.now()}|${Math.random()}`;
    expect((await consumeRateLimit(key, 2, 60_000)).allowed).toBe(true);
    expect((await consumeRateLimit(key, 2, 60_000)).allowed).toBe(true);
    const blocked = await consumeRateLimit(key, 2, 60_000);
    expect(blocked.allowed).toBe(false);
    expect(blocked.remaining).toBe(0);
    expect(blocked.retryAfterSeconds).toBeGreaterThan(0);
  });

  it("ключи изолированы друг от друга", async () => {
    const first = `a|${Math.random()}`;
    const second = `b|${Math.random()}`;
    await consumeRateLimit(first, 1, 60_000);
    expect((await consumeRateLimit(first, 1, 60_000)).allowed).toBe(false);
    expect((await consumeRateLimit(second, 1, 60_000)).allowed).toBe(true);
  });
});
