import { isIP } from "node:net";
import { consumeRateLimit, type RateLimitResult } from "./rate-limit";

const MAX_IP_LENGTH = 64;

export interface ClientIpOptions {
  /** Переопределение env TRUST_PROXY для тестов. */
  trustProxy?: boolean;
}

function trustProxyEnabled(): boolean {
  return (process.env.TRUST_PROXY ?? "false").toLowerCase() === "true";
}

/** Нормализует IPv4/IPv6, снимает порт и ограничивает длину; иначе null. */
export function normalizeClientIp(value: string | null | undefined): string | null {
  if (!value) return null;
  let candidate = value.trim();
  if (!candidate) return null;

  if (candidate.startsWith("[")) {
    const withBrackets = /^\[([^\]]+)\](?::\d+)?$/.exec(candidate);
    candidate = withBrackets?.[1] ?? "";
  } else if (/^\d{1,3}(?:\.\d{1,3}){3}:\d+$/.test(candidate)) {
    candidate = candidate.slice(0, candidate.lastIndexOf(":"));
  }

  if (!candidate || candidate.length > MAX_IP_LENGTH) return null;
  return isIP(candidate) ? candidate.toLowerCase() : null;
}

/**
 * IP для rate limit.
 *
 * - TRUST_PROXY !== "true" — X-Forwarded-For/X-Real-IP игнорируются полностью,
 *   все прямые клиенты получают единый ключ "local" (нельзя обойти лимит подменой заголовка).
 * - TRUST_PROXY === "true" — берём первый валидный IP из X-Forwarded-For,
 *   иначе X-Real-IP. Заголовки должны очищаться на доверенном edge-прокси.
 */
export function getClientIp(request: Request, options: ClientIpOptions = {}): string {
  const trust = options.trustProxy ?? trustProxyEnabled();
  if (!trust) return "local";

  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) {
    for (const part of forwarded.split(",")) {
      const ip = normalizeClientIp(part);
      if (ip) return ip;
    }
  }

  return normalizeClientIp(request.headers.get("x-real-ip")) ?? "local";
}

export async function enforceRateLimit(
  request: Request,
  bucket: string,
  limit: number,
  windowMs: number,
  extraKey = "",
  options: ClientIpOptions = {},
): Promise<{ key: string; result: RateLimitResult }> {
  const key = `${bucket}:${getClientIp(request, options)}${extraKey ? `:${extraKey}` : ""}`;
  return { key, result: await consumeRateLimit(key, limit, windowMs) };
}
