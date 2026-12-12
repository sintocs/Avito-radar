import { timingSafeEqual } from "node:crypto";
import { apiError, apiJson, enforceRateLimit, errorFromUnknown, rateLimitedResponse } from "@/server/api/http";
import { getCronSecret } from "@/server/config";
import { runRefresh } from "@/server/jobs/refresh";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function safeEqual(first: string, second: string): boolean {
  const a = Buffer.from(first, "utf8");
  const b = Buffer.from(second, "utf8");
  if (a.length !== b.length) return false;
  return timingSafeEqual(a, b);
}

function authorize(request: Request): string | null {
  const secret = getCronSecret();
  if (!secret) return "CRON_NOT_CONFIGURED";

  const authorization = request.headers.get("authorization") ?? "";
  if (authorization.startsWith("Bearer ") && safeEqual(authorization.slice(7), secret)) return null;

  const headerSecret = request.headers.get("x-cron-secret");
  if (headerSecret && safeEqual(headerSecret, secret)) return null;

  const querySecret = new URL(request.url).searchParams.get("secret");
  if (querySecret && safeEqual(querySecret, secret)) return null;

  return "UNAUTHORIZED";
}

async function handle(request: Request) {
  const limited = await enforceRateLimit(request, "cron", 10, 60_000);
  if (!limited.result.allowed) return rateLimitedResponse(limited.result.retryAfterSeconds);

  const authorizationError = authorize(request);
  if (authorizationError === "CRON_NOT_CONFIGURED") {
    return apiError(503, "CRON_NOT_CONFIGURED", "CRON_SECRET не задан — планировщик отключён.");
  }
  if (authorizationError) {
    return apiError(401, "UNAUTHORIZED", "Неверный или отсутствующий секрет планировщика.");
  }

  try {
    const url = new URL(request.url);
    const force = ["1", "true", "yes"].includes((url.searchParams.get("force") ?? "").toLowerCase());
    const result = await runRefresh({ force });
    return apiJson(result);
  } catch (error) {
    return errorFromUnknown(error);
  }
}

export async function GET(request: Request) {
  return handle(request);
}

export async function POST(request: Request) {
  return handle(request);
}
