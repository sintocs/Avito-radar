import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  createOtpChallenge,
  deleteOtpChallenge,
  OtpStorageUnavailableError,
  resetOtpChallengesForTests,
  verifyOtpChallenge,
} from "../src/server/auth/challenges";
import { OTP_MAX_ATTEMPTS, OTP_TTL_MS } from "../src/server/auth/otp";
import { setRedisClientForTests, type RedisCommands } from "../src/server/redis/client";

const NOW = new Date("2026-04-01T10:00:00.000Z");

class FakeRedis implements RedisCommands {
  readonly hashes = new Map<string, Record<string, string>>();
  readonly pexpireCalls: Array<{ key: string; ms: number }> = [];

  async eval(_script: string, _numKeys: number, ...args: Array<string | number>): Promise<unknown> {
    const key = String(args[0]);
    const maxAttempts = Number(args[1]);
    const entry = this.hashes.get(key);
    if (!entry) return -1;
    const attempts = Number(entry.attempts ?? "0") + 1;
    entry.attempts = String(attempts);
    if (attempts >= maxAttempts) this.hashes.delete(key);
    return attempts;
  }

  async hset(key: string, values: Record<string, string>): Promise<number> {
    this.hashes.set(key, { ...values });
    return Object.keys(values).length;
  }

  async hgetall(key: string): Promise<Record<string, string>> {
    return { ...(this.hashes.get(key) ?? {}) };
  }

  async pexpire(key: string, milliseconds: number): Promise<number> {
    this.pexpireCalls.push({ key, ms: milliseconds });
    return this.hashes.has(key) ? 1 : 0;
  }

  async del(...keys: string[]): Promise<number> {
    let deleted = 0;
    for (const key of keys) {
      if (this.hashes.delete(key)) deleted += 1;
    }
    return deleted;
  }

  async set(_key: string, _value: string, _mode: "EX", _ttlSeconds: number): Promise<unknown> {
    return "OK";
  }

  async get(_key: string): Promise<string | null> {
    return null;
  }
}

let fake: FakeRedis;

beforeEach(() => {
  fake = new FakeRedis();
  setRedisClientForTests(fake);
  resetOtpChallengesForTests();
});

afterEach(() => {
  setRedisClientForTests(null);
  resetOtpChallengesForTests();
});

describe("OTP в Redis", () => {
  it("хранит только hash и salt с TTL 10 минут", async () => {
    const challenge = await createOtpChallenge("User@Example.com", NOW);
    const key = `ar:otp:${challenge.challengeId}`;
    const fields = fake.hashes.get(key);

    expect(fields).toBeDefined();
    expect(fields?.email).toBe("user@example.com");
    expect(fields?.salt).toHaveLength(32);
    expect(fields?.codeHash).not.toBe(challenge.code);
    expect(fields).not.toHaveProperty("code");
    expect(fields?.attempts).toBe("0");
    expect(fake.pexpireCalls).toContainEqual({ key, ms: OTP_TTL_MS });
  });

  it("успешная проверка одноразовая", async () => {
    const challenge = await createOtpChallenge("user@example.com", NOW);
    const success = await verifyOtpChallenge(challenge.challengeId, challenge.code, NOW);
    expect(success).toEqual({ ok: true, email: "user@example.com" });
    expect(fake.hashes.has(`ar:otp:${challenge.challengeId}`)).toBe(false);

    const reused = await verifyOtpChallenge(challenge.challengeId, challenge.code, NOW);
    expect(reused).toEqual({ ok: false, code: "NOT_FOUND" });
  });

  it("конкурентная проверка использует код только один раз", async () => {
    const challenge = await createOtpChallenge("user@example.com", NOW);

    const results = await Promise.all([
      verifyOtpChallenge(challenge.challengeId, challenge.code, NOW),
      verifyOtpChallenge(challenge.challengeId, challenge.code, NOW),
    ]);

    expect(results.filter((result) => result.ok)).toHaveLength(1);
    expect(results.filter((result) => !result.ok)).toHaveLength(1);
    expect(fake.hashes.has(`ar:otp:${challenge.challengeId}`)).toBe(false);
  });

  it("неверный код атомарно увеличивает attempts, после 5 — TOO_MANY", async () => {
    const challenge = await createOtpChallenge("user@example.com", NOW);
    const key = `ar:otp:${challenge.challengeId}`;
    const wrong = challenge.code === "000000" ? "000001" : "000000";

    const firstWrong = await verifyOtpChallenge(challenge.challengeId, wrong, NOW);
    expect(firstWrong).toEqual({ ok: false, code: "INVALID_CODE", attemptsLeft: OTP_MAX_ATTEMPTS - 1 });
    expect(fake.hashes.get(key)?.attempts).toBe("1");

    for (let attempt = 2; attempt < OTP_MAX_ATTEMPTS; attempt += 1) {
      const result = await verifyOtpChallenge(challenge.challengeId, wrong, NOW);
      expect(result.ok).toBe(false);
    }
    const fifth = await verifyOtpChallenge(challenge.challengeId, wrong, NOW);
    expect(fifth).toEqual({ ok: false, code: "TOO_MANY_ATTEMPTS", attemptsLeft: 0 });
    expect(fake.hashes.has(key)).toBe(false);
  });

  it("истёкший challenge удаляется и возвращает EXPIRED", async () => {
    const challenge = await createOtpChallenge("user@example.com", NOW);
    const expired = await verifyOtpChallenge(
      challenge.challengeId,
      challenge.code,
      new Date(NOW.getTime() + 11 * 60_000),
    );
    expect(expired).toEqual({ ok: false, code: "EXPIRED" });
    expect(fake.hashes.has(`ar:otp:${challenge.challengeId}`)).toBe(false);
  });

  it("deleteOtpChallenge удаляет ключ", async () => {
    const challenge = await createOtpChallenge("user@example.com", NOW);
    await deleteOtpChallenge(challenge.challengeId);
    expect(fake.hashes.has(`ar:otp:${challenge.challengeId}`)).toBe(false);
  });

  it("ошибка Redis на create/verify → OtpStorageUnavailableError", async () => {
    vi.spyOn(fake, "hset").mockRejectedValueOnce(new Error("down"));
    await expect(createOtpChallenge("user@example.com", NOW)).rejects.toBeInstanceOf(OtpStorageUnavailableError);

    const challenge = await createOtpChallenge("user@example.com", NOW);
    vi.spyOn(fake, "hgetall").mockRejectedValueOnce(new Error("down"));
    await expect(verifyOtpChallenge(challenge.challengeId, challenge.code, NOW)).rejects.toBeInstanceOf(
      OtpStorageUnavailableError,
    );
  });
});
