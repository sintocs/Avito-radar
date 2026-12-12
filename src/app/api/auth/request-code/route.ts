import { z } from "zod";
import { apiError, apiJson, enforceRateLimit, errorFromUnknown, rateLimitedResponse, readJson } from "@/server/api/http";
import { createOtpChallenge } from "@/server/auth/challenges";
import { isDemoMode } from "@/server/config";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const schema = z.object({
  email: z.string().trim().email("Некорректный email.").max(200),
});

export async function POST(request: Request) {
  const limited = enforceRateLimit(request, "auth-request", 5, 10 * 60_000);
  if (!limited.result.allowed) return rateLimitedResponse(limited.result.retryAfterSeconds);

  try {
    const { email } = await readJson(request, schema);

    if (!isDemoMode()) {
      return apiError(
        503,
        "EMAIL_DELIVERY_UNAVAILABLE",
        "Отправка писем не подключена в этой сборке. Включите DEMO_MODE=true для демо-кода или настройте email-адаптер.",
      );
    }

    const challenge = createOtpChallenge(email);

    return apiJson({
      challengeId: challenge.challengeId,
      expiresAt: challenge.expiresAt.toISOString(),
      demoCode: challenge.code,
    });
  } catch (error) {
    return errorFromUnknown(error);
  }
}
