import { randomBytes, randomUUID } from "node:crypto";
import { generateOtpCode, hashOtpCode, OTP_MAX_ATTEMPTS, OTP_TTL_MS, verifyOtpCode } from "./otp";

interface ChallengeRecord {
  id: string;
  email: string;
  salt: string;
  codeHash: string;
  createdAt: number;
  expiresAt: number;
  attempts: number;
}

type GlobalWithChallenges = typeof globalThis & {
  __avitoRadarOtpChallenges?: Map<string, ChallengeRecord>;
};

function challengeStore(): Map<string, ChallengeRecord> {
  const globalStore = globalThis as GlobalWithChallenges;
  if (!globalStore.__avitoRadarOtpChallenges) {
    globalStore.__avitoRadarOtpChallenges = new Map();
  }
  return globalStore.__avitoRadarOtpChallenges;
}

export interface CreatedChallenge {
  challengeId: string;
  email: string;
  code: string;
  expiresAt: Date;
}

export type OtpVerifyResult =
  | { ok: true; email: string }
  | { ok: false; code: "NOT_FOUND" | "EXPIRED" | "TOO_MANY_ATTEMPTS" | "INVALID_CODE"; attemptsLeft?: number };

function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

export function createOtpChallenge(email: string, now: Date = new Date()): CreatedChallenge {
  const store = challengeStore();
  for (const [id, record] of store) {
    if (record.expiresAt <= now.getTime()) store.delete(id);
  }

  const code = generateOtpCode();
  const salt = randomBytes(16).toString("hex");
  const record: ChallengeRecord = {
    id: `otp_${randomUUID()}`,
    email: normalizeEmail(email),
    salt,
    codeHash: hashOtpCode(code, salt),
    createdAt: now.getTime(),
    expiresAt: now.getTime() + OTP_TTL_MS,
    attempts: 0,
  };
  store.set(record.id, record);

  return {
    challengeId: record.id,
    email: record.email,
    code,
    expiresAt: new Date(record.expiresAt),
  };
}

export function verifyOtpChallenge(
  challengeId: string,
  code: string,
  now: Date = new Date(),
): OtpVerifyResult {
  const store = challengeStore();
  const record = store.get(challengeId);
  if (!record) return { ok: false, code: "NOT_FOUND" };
  if (record.expiresAt <= now.getTime()) {
    store.delete(challengeId);
    return { ok: false, code: "EXPIRED" };
  }
  if (record.attempts >= OTP_MAX_ATTEMPTS) {
    return { ok: false, code: "TOO_MANY_ATTEMPTS", attemptsLeft: 0 };
  }

  if (!verifyOtpCode(code, record.salt, record.codeHash)) {
    record.attempts += 1;
    const attemptsLeft = Math.max(0, OTP_MAX_ATTEMPTS - record.attempts);
    if (record.attempts >= OTP_MAX_ATTEMPTS) store.delete(challengeId);
    return {
      ok: false,
      code: record.attempts >= OTP_MAX_ATTEMPTS ? "TOO_MANY_ATTEMPTS" : "INVALID_CODE",
      attemptsLeft,
    };
  }

  store.delete(challengeId);
  return { ok: true, email: record.email };
}
