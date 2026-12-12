import { randomBytes, randomUUID } from "node:crypto";
import { getRedis, isRedisConfigured, type RedisCommands } from "../redis/client";
import { generateOtpCode, hashOtpCode, OTP_MAX_ATTEMPTS, OTP_TTL_MS, verifyOtpCode } from "./otp";

const OTP_KEY_PREFIX = "ar:otp:";

/** Redis недоступен, хотя REDIS_URL задан: нельзя молча падать в память. */
export class OtpStorageUnavailableError extends Error {
  readonly code = "AUTH_STORAGE_UNAVAILABLE";

  constructor(message = "Хранилище OTP временно недоступно.") {
    super(message);
    this.name = "OtpStorageUnavailableError";
  }
}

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

function storageError(): OtpStorageUnavailableError {
  return new OtpStorageUnavailableError();
}

function redisKey(challengeId: string): string {
  return `${OTP_KEY_PREFIX}${challengeId}`;
}

function parseRecord(fields: Record<string, string>): ChallengeRecord | null {
  const createdAt = Number(fields.createdAt);
  const expiresAt = Number(fields.expiresAt);
  const attempts = Number(fields.attempts);
  if (
    !fields.email ||
    !fields.salt ||
    !fields.codeHash ||
    !Number.isFinite(createdAt) ||
    !Number.isFinite(expiresAt) ||
    !Number.isFinite(attempts)
  ) {
    return null;
  }
  return {
    id: "",
    email: fields.email,
    salt: fields.salt,
    codeHash: fields.codeHash,
    createdAt,
    expiresAt,
    attempts,
  };
}

async function deleteRedisChallenge(redis: RedisCommands, challengeId: string): Promise<void> {
  try {
    await redis.del(redisKey(challengeId));
  } catch {
    throw storageError();
  }
}

async function createRedisChallenge(
  redis: RedisCommands,
  record: ChallengeRecord,
): Promise<void> {
  const key = redisKey(record.id);
  try {
    await redis.hset(key, {
      email: record.email,
      salt: record.salt,
      codeHash: record.codeHash,
      createdAt: String(record.createdAt),
      expiresAt: String(record.expiresAt),
      attempts: "0",
    });
    const ttlSet = await redis.pexpire(key, OTP_TTL_MS);
    if (ttlSet !== 1) throw storageError();
  } catch (error) {
    try {
      await redis.del(key);
    } catch {
      // best-effort cleanup
    }
    if (error instanceof OtpStorageUnavailableError) throw error;
    throw storageError();
  }
}

async function verifyRedisChallenge(
  redis: RedisCommands,
  challengeId: string,
  code: string,
  now: Date,
): Promise<OtpVerifyResult> {
  let fields: Record<string, string>;
  try {
    fields = await redis.hgetall(redisKey(challengeId));
  } catch {
    throw storageError();
  }

  if (!fields || Object.keys(fields).length === 0) return { ok: false, code: "NOT_FOUND" };
  const record = parseRecord(fields);
  if (!record) {
    await deleteRedisChallenge(redis, challengeId);
    return { ok: false, code: "NOT_FOUND" };
  }

  if (record.expiresAt <= now.getTime()) {
    await deleteRedisChallenge(redis, challengeId);
    return { ok: false, code: "EXPIRED" };
  }
  if (record.attempts >= OTP_MAX_ATTEMPTS) {
    await deleteRedisChallenge(redis, challengeId);
    return { ok: false, code: "TOO_MANY_ATTEMPTS", attemptsLeft: 0 };
  }

  if (!verifyOtpCode(code, record.salt, record.codeHash)) {
    let raw: unknown;
    try {
      raw = await redis.eval(
        `
if redis.call('EXISTS', KEYS[1]) == 0 then return -1 end
local attempts = redis.call('HINCRBY', KEYS[1], 'attempts', 1)
if attempts >= tonumber(ARGV[1]) then redis.call('DEL', KEYS[1]) end
return attempts
        `,
        1,
        redisKey(challengeId),
        OTP_MAX_ATTEMPTS,
      );
    } catch {
      throw storageError();
    }
    const attempts = Number(raw);
    if (!Number.isFinite(attempts) || attempts < 0) return { ok: false, code: "NOT_FOUND" };
    const attemptsLeft = Math.max(0, OTP_MAX_ATTEMPTS - attempts);
    return {
      ok: false,
      code: attempts >= OTP_MAX_ATTEMPTS ? "TOO_MANY_ATTEMPTS" : "INVALID_CODE",
      attemptsLeft,
    };
  }

  // Атомарный consume: только один конкурентный запрос получит DEL=1.
  // Если параллельный verify уже удалил challenge, возвращаем NOT_FOUND.
  let deleted: number;
  try {
    deleted = await redis.del(redisKey(challengeId));
  } catch {
    throw storageError();
  }
  if (deleted !== 1) return { ok: false, code: "NOT_FOUND" };
  return { ok: true, email: record.email };
}

function verifyMemoryChallenge(challengeId: string, code: string, now: Date): OtpVerifyResult {
  const store = challengeStore();
  const record = store.get(challengeId);
  if (!record) return { ok: false, code: "NOT_FOUND" };
  if (record.expiresAt <= now.getTime()) {
    store.delete(challengeId);
    return { ok: false, code: "EXPIRED" };
  }
  if (record.attempts >= OTP_MAX_ATTEMPTS) {
    store.delete(challengeId);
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

export async function createOtpChallenge(email: string, now: Date = new Date()): Promise<CreatedChallenge> {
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

  if (isRedisConfigured()) {
    const redis = getRedis();
    if (!redis) throw storageError();
    await createRedisChallenge(redis, record);
  } else {
    const store = challengeStore();
    for (const [id, stored] of store) {
      if (stored.expiresAt <= now.getTime()) store.delete(id);
    }
    store.set(record.id, record);
  }

  return {
    challengeId: record.id,
    email: record.email,
    code,
    expiresAt: new Date(record.expiresAt),
  };
}

export async function verifyOtpChallenge(
  challengeId: string,
  code: string,
  now: Date = new Date(),
): Promise<OtpVerifyResult> {
  if (isRedisConfigured()) {
    const redis = getRedis();
    if (!redis) throw storageError();
    return verifyRedisChallenge(redis, challengeId, code, now);
  }
  return verifyMemoryChallenge(challengeId, code, now);
}

export async function deleteOtpChallenge(challengeId: string): Promise<void> {
  if (isRedisConfigured()) {
    const redis = getRedis();
    if (!redis) throw storageError();
    await deleteRedisChallenge(redis, challengeId);
    return;
  }
  challengeStore().delete(challengeId);
}

/** Очистка in-memory fallback между тестами. Redis-ключи удаляются через fake/TTL. */
export function resetOtpChallengesForTests(): void {
  challengeStore().clear();
}
