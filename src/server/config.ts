/**
 * Единая точка чтения серверной конфигурации.
 * Все значения имеют безопасные демо-дефолты: проект запускается без БД и внешних сервисов.
 */

export const APP_VERSION = "1.0.0";

export const DEMO_MODE_DEFAULT = true;

export function isDemoMode(): boolean {
  return (process.env.DEMO_MODE ?? String(DEMO_MODE_DEFAULT)).toLowerCase() !== "false";
}

export type DataMode = "demo" | "database";

export function getDataMode(): DataMode {
  return (process.env.DATA_MODE ?? "demo").toLowerCase() === "database" ? "database" : "demo";
}

export function isProduction(): boolean {
  return process.env.NODE_ENV === "production";
}

/**
 * Секрет для HMAC-подписи сессионных cookie.
 * Демо-значение допустимо только локально; в production задайте AUTH_SECRET.
 */
export function getAuthSecret(): string {
  const secret = process.env.AUTH_SECRET?.trim();
  if (secret && secret.length >= 16) return secret;
  if (isProduction()) {
    throw new Error("AUTH_SECRET обязателен в production (минимум 16 символов).");
  }
  return "demo-only-auth-secret-change-me-please";
}

export function getCronSecret(): string | null {
  const secret = process.env.CRON_SECRET?.trim();
  return secret && secret.length >= 8 ? secret : null;
}

export function isDatabaseConfigured(): boolean {
  return Boolean(process.env.DATABASE_URL?.trim());
}

export function isEmailConfigured(): boolean {
  return Boolean(process.env.SMTP_URL?.trim());
}

export function getWorkerIntervalMs(): number {
  const raw = Number(process.env.WORKER_INTERVAL_MS ?? 30 * 60_000);
  if (!Number.isFinite(raw) || raw < 60_000) return 30 * 60_000;
  return raw;
}
