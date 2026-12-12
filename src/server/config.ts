/**
 * Единая точка чтения серверной конфигурации.
 * Все значения имеют безопасные демо-дефолты: проект запускается без БД и внешних сервисов.
 */

export const APP_VERSION = "1.0.0";

export const DEMO_MODE_DEFAULT = true;

const PLACEHOLDER_SECRETS = new Set([
  "replace-with-random-32-plus-chars",
  "replace-with-random-cron-secret",
  "demo-only-auth-secret-change-me-please",
]);

function isPlaceholderSecret(secret: string | undefined): boolean {
  return !secret || PLACEHOLDER_SECRETS.has(secret) || secret.startsWith("replace-with-");
}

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
  if (secret && secret.length >= 16 && !isPlaceholderSecret(secret)) return secret;
  if (isProduction()) {
    throw new Error(
      "AUTH_SECRET обязателен в production: минимум 16 символов, placeholder-значения запрещены.",
    );
  }
  return "demo-only-auth-secret-change-me-please";
}

export function getCronSecret(): string | null {
  const secret = process.env.CRON_SECRET?.trim();
  if (!secret || secret.length < 8 || isPlaceholderSecret(secret)) return null;
  return secret;
}

export function isDatabaseConfigured(): boolean {
  return Boolean(process.env.DATABASE_URL?.trim());
}

export function isEmailConfigured(): boolean {
  return getEmailProvider() !== null && Boolean(getEmailFrom());
}

export type EmailProvider = "resend" | "smtp";

export function getEmailProvider(): EmailProvider | null {
  if (process.env.RESEND_API_KEY?.trim()) return "resend";
  if (process.env.SMTP_URL?.trim()) return "smtp";
  return null;
}

export function getEmailFrom(): string {
  return process.env.EMAIL_FROM?.trim() ?? "";
}

export function getSmtpUrl(): string | null {
  return process.env.SMTP_URL?.trim() || null;
}

export function getResendApiKey(): string | null {
  return process.env.RESEND_API_KEY?.trim() || null;
}

export function getResendApiUrl(): string {
  return process.env.RESEND_API_URL?.trim() || "https://api.resend.com/emails";
}

export function getWorkerIntervalMs(): number {
  const raw = Number(process.env.WORKER_INTERVAL_MS ?? 30 * 60_000);
  if (!Number.isFinite(raw) || raw < 60_000) return 30 * 60_000;
  return raw;
}

function positiveIntegerEnv(name: string, fallback: number, min: number, max: number): number {
  const raw = Number(process.env[name]);
  if (!Number.isFinite(raw)) return fallback;
  const value = Math.floor(raw);
  if (value < min || value > max) return fallback;
  return value;
}

export function getProviderCacheTtlSeconds(): number {
  return positiveIntegerEnv("PROVIDER_CACHE_TTL_SECONDS", 180, 1, 86_400);
}

export function getProviderMaxPages(): number {
  return positiveIntegerEnv("PROVIDER_MAX_PAGES", 3, 1, 10);
}

export function getMarketCacheTtlSeconds(): number {
  return positiveIntegerEnv("MARKET_CACHE_TTL_SECONDS", 3_600, 1, 604_800);
}

export function isAvitoProviderEnabled(): boolean {
  return (process.env.USE_AVITO_PROVIDER ?? "false").toLowerCase() === "true";
}
