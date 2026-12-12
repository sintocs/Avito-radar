import Redis from "ioredis";

/** Минимальный набор Redis-команд, который используют rate limit и OTP. */
export interface RedisCommands {
  eval(script: string, numKeys: number, ...args: Array<string | number>): Promise<unknown>;
  hset(key: string, values: Record<string, string>): Promise<number>;
  hgetall(key: string): Promise<Record<string, string>>;
  pexpire(key: string, milliseconds: number): Promise<number>;
  del(...keys: string[]): Promise<number>;
  set(key: string, value: string, mode: "EX", ttlSeconds: number): Promise<unknown>;
  get(key: string): Promise<string | null>;
}

const CONNECT_TIMEOUT_MS = 2_000;
const MAX_RETRIES_PER_REQUEST = 1;

let realClient: Redis | null = null;
let testClient: RedisCommands | null | undefined;
let warningLogged = false;

function logRedisWarning(): void {
  if (warningLogged) return;
  warningLogged = true;
  console.warn("[redis] соединение недоступно — включаю безопасный fallback для rate limit.");
}

/** Redis считается настроенным, если задан REDIS_URL или установлен тестовый клиент. */
export function isRedisConfigured(): boolean {
  if (testClient !== undefined) return testClient !== null;
  return Boolean(process.env.REDIS_URL?.trim());
}

/**
 * Ленивый singleton. Без REDIS_URL возвращает null и не создаёт соединение.
 * Ошибки подключения обрабатываются через error-listener и fallback вызывающего кода.
 */
export function getRedis(): RedisCommands | null {
  if (testClient !== undefined) return testClient;
  const url = process.env.REDIS_URL?.trim();
  if (!url) return null;

  if (!realClient) {
    try {
      realClient = new Redis(url, {
        connectTimeout: CONNECT_TIMEOUT_MS,
        maxRetriesPerRequest: MAX_RETRIES_PER_REQUEST,
        enableOfflineQueue: false,
        retryStrategy: (attempt) => Math.min(attempt * 250, 2_000),
      });
      realClient.on("error", () => {
        logRedisWarning();
      });
    } catch {
      logRedisWarning();
      return null;
    }
  }

  return realClient as unknown as RedisCommands;
}

export function setRedisClientForTests(client: RedisCommands | null): void {
  testClient = client;
}

/** Снять тестовый override; для изоляции тестов. */
export function resetRedisClientForTests(): void {
  testClient = undefined;
}

export async function closeRedis(): Promise<void> {
  const client = realClient;
  realClient = null;
  if (!client) return;
  try {
    await client.quit();
  } catch {
    client.disconnect();
  }
}
