import { beforeEach, describe, expect, it } from "vitest";
import { createOtpChallenge, resetOtpChallengesForTests, verifyOtpChallenge } from "../src/server/auth/challenges";
import { generateOtpCode, hashOtpCode, verifyOtpCode } from "../src/server/auth/otp";
import {
  createSessionToken,
  SESSION_MAX_AGE_SECONDS,
  verifySessionToken,
} from "../src/server/auth/session-token";
import { setRedisClientForTests } from "../src/server/redis/client";

const NOW = new Date("2026-04-01T10:00:00.000Z");
const SECRET = "test-secret-with-enough-length-123456";

beforeEach(() => {
  setRedisClientForTests(null);
  resetOtpChallengesForTests();
});

describe("session token: HMAC-подпись", () => {
  it("подписывает и проверяет токен", () => {
    const { token, payload } = createSessionToken({ id: "usr_1", email: "user@example.com" }, SECRET, NOW);
    expect(payload.exp - payload.iat).toBe(SESSION_MAX_AGE_SECONDS);
    const verified = verifySessionToken(token, SECRET, new Date(NOW.getTime() + 86_400_000));
    expect(verified?.userId).toBe("usr_1");
    expect(verified?.email).toBe("user@example.com");
  });

  it("отклоняет подделанную подпись и чужие данные", () => {
    const { token } = createSessionToken({ id: "usr_1", email: "user@example.com" }, SECRET, NOW);
    const tampered = `${token.slice(0, -2)}xx`;
    expect(verifySessionToken(tampered, SECRET, NOW)).toBeNull();
    expect(verifySessionToken(token, "another-secret-with-enough-length", NOW)).toBeNull();
  });

  it("отклоняет истёкший токен", () => {
    const { token } = createSessionToken({ id: "usr_1", email: "user@example.com" }, SECRET, NOW);
    const afterExpiry = new Date(NOW.getTime() + (SESSION_MAX_AGE_SECONDS + 10) * 1000);
    expect(verifySessionToken(token, SECRET, afterExpiry)).toBeNull();
  });

  it("не принимает мусорные токены", () => {
    expect(verifySessionToken("garbage", SECRET, NOW)).toBeNull();
    expect(verifySessionToken("only-one-part", SECRET, NOW)).toBeNull();
    const { token } = createSessionToken({ id: "usr_1", email: "user@example.com" }, SECRET, NOW);
    const [body] = token.split(".");
    expect(verifySessionToken(`${body}.`, SECRET, NOW)).toBeNull();
  });
});

describe("OTP: хранение только хеша и проверка", () => {
  it("генерирует шестизначный код", () => {
    for (let index = 0; index < 20; index += 1) {
      expect(generateOtpCode()).toMatch(/^\d{6}$/);
    }
  });

  it("хеш совпадает только для верного кода", () => {
    const hash = hashOtpCode("123456", "salt");
    expect(verifyOtpCode("123456", "salt", hash)).toBe(true);
    expect(verifyOtpCode("654321", "salt", hash)).toBe(false);
    expect(verifyOtpCode("123456", "other-salt", hash)).toBe(false);
  });

  it("challenge одноразовый, код не хранится в открытом виде", async () => {
    const challenge = await createOtpChallenge("User@Example.com", NOW);
    expect(challenge.email).toBe("user@example.com");
    const wrong = challenge.code === "000000" ? "000001" : "000000";
    const failed = await verifyOtpChallenge(challenge.challengeId, wrong, NOW);
    expect(failed.ok).toBe(false);
    if (!failed.ok) expect(failed.code).toBe("INVALID_CODE");

    const success = await verifyOtpChallenge(challenge.challengeId, challenge.code, NOW);
    expect(success).toEqual({ ok: true, email: "user@example.com" });

    const reused = await verifyOtpChallenge(challenge.challengeId, challenge.code, NOW);
    expect(reused.ok).toBe(false);
    if (!reused.ok) expect(reused.code).toBe("NOT_FOUND");
  });

  it("challenge истекает через 10 минут", async () => {
    const challenge = await createOtpChallenge("user@example.com", NOW);
    const expired = await verifyOtpChallenge(
      challenge.challengeId,
      challenge.code,
      new Date(NOW.getTime() + 11 * 60_000),
    );
    expect(expired.ok).toBe(false);
    if (!expired.ok) expect(expired.code).toBe("EXPIRED");
  });
});
