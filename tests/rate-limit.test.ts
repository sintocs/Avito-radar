import { describe, expect, it } from "vitest";
import { consumeRateLimit } from "../src/server/api/rate-limit";

describe("rate limit: token bucket", () => {
  it("пропускает в пределах лимита и блокирует сверх него", () => {
    const key = `test|${Date.now()}|${Math.random()}`;
    expect(consumeRateLimit(key, 2, 60_000).allowed).toBe(true);
    expect(consumeRateLimit(key, 2, 60_000).allowed).toBe(true);
    const blocked = consumeRateLimit(key, 2, 60_000);
    expect(blocked.allowed).toBe(false);
    expect(blocked.remaining).toBe(0);
    expect(blocked.retryAfterSeconds).toBeGreaterThan(0);
  });

  it("ключи изолированы друг от друга", () => {
    const first = `a|${Math.random()}`;
    const second = `b|${Math.random()}`;
    consumeRateLimit(first, 1, 60_000);
    expect(consumeRateLimit(first, 1, 60_000).allowed).toBe(false);
    expect(consumeRateLimit(second, 1, 60_000).allowed).toBe(true);
  });
});
