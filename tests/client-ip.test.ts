import { beforeEach, describe, expect, it } from "vitest";
import { enforceRateLimit, getClientIp, normalizeClientIp } from "../src/server/api/request-ip";
import { setRedisClientForTests } from "../src/server/redis/client";

function requestWith(headers: Record<string, string>): Request {
  return new Request("http://localhost/api/search", { headers });
}

beforeEach(() => {
  setRedisClientForTests(null);
});

describe("getClientIp: защита от подмены X-Forwarded-For", () => {
  it("без TRUST_PROXY игнорирует XFF и X-Real-IP", () => {
    const first = requestWith({ "x-forwarded-for": "203.0.113.7", "x-real-ip": "198.51.100.4" });
    const second = requestWith({ "x-forwarded-for": "10.0.0.1, 192.0.2.2" });
    expect(getClientIp(first, { trustProxy: false })).toBe("local");
    expect(getClientIp(second, { trustProxy: false })).toBe("local");
  });

  it("с TRUST_PROXY берёт первый валидный IP из XFF и обрезает цепочку", () => {
    const request = requestWith({ "x-forwarded-for": "203.0.113.7, 10.0.0.1, 192.0.2.2" });
    expect(getClientIp(request, { trustProxy: true })).toBe("203.0.113.7");
  });

  it("с TRUST_PROXY пропускает невалидные элементы до первого валидного", () => {
    const request = requestWith({ "x-forwarded-for": "unknown, not-an-ip, 198.51.100.9, 10.0.0.1" });
    expect(getClientIp(request, { trustProxy: true })).toBe("198.51.100.9");
  });

  it("fallback на X-Real-IP и local для мусора", () => {
    expect(getClientIp(requestWith({ "x-real-ip": "198.51.100.4" }), { trustProxy: true })).toBe("198.51.100.4");
    expect(getClientIp(requestWith({ "x-forwarded-for": "garbage" }), { trustProxy: true })).toBe("local");
  });

  it("нормализует порт и IPv6, ограничивает длину", () => {
    expect(normalizeClientIp("203.0.113.7:41234")).toBe("203.0.113.7");
    expect(normalizeClientIp("[2001:db8::1]:443")).toBe("2001:db8::1");
    expect(normalizeClientIp("a".repeat(100))).toBeNull();
    expect(normalizeClientIp("999.999.999.999")).toBeNull();
  });

  it("разные XFF без TRUST_PROXY не создают новые bucket", async () => {
    const bucket = `ip-test|${Date.now()}|${Math.random()}`;
    const first = await enforceRateLimit(
      requestWith({ "x-forwarded-for": "203.0.113.1" }),
      bucket,
      2,
      60_000,
      "",
      { trustProxy: false },
    );
    const second = await enforceRateLimit(
      requestWith({ "x-forwarded-for": "203.0.113.2" }),
      bucket,
      2,
      60_000,
      "",
      { trustProxy: false },
    );
    const third = await enforceRateLimit(
      requestWith({ "x-forwarded-for": "203.0.113.3" }),
      bucket,
      2,
      60_000,
      "",
      { trustProxy: false },
    );

    expect(first.key).toBe(second.key);
    expect(first.result.allowed).toBe(true);
    expect(second.result.allowed).toBe(true);
    expect(third.result.allowed).toBe(false);
  });

  it("с TRUST_PROXY первый IP XFF становится ключом bucket", async () => {
    const bucket = `ip-test|${Date.now()}|${Math.random()}`;
    const first = await enforceRateLimit(
      requestWith({ "x-forwarded-for": "203.0.113.1, 10.0.0.1" }),
      bucket,
      1,
      60_000,
      "",
      { trustProxy: true },
    );
    const second = await enforceRateLimit(
      requestWith({ "x-forwarded-for": "203.0.113.2, 10.0.0.1" }),
      bucket,
      1,
      60_000,
      "",
      { trustProxy: true },
    );

    expect(first.key).toContain("203.0.113.1");
    expect(first.key).not.toContain("10.0.0.1");
    expect(first.result.allowed).toBe(true);
    expect(second.key).toContain("203.0.113.2");
    expect(second.result.allowed).toBe(true);
  });
});
