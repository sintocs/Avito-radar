import { z } from "zod";
import { apiError, apiJson, enforceRateLimit, errorFromUnknown, rateLimitedResponse, readJson } from "@/server/api/http";
import { verifyOtpChallenge } from "@/server/auth/challenges";
import { buildSessionCookie } from "@/server/auth/session";
import { getStore } from "@/server/repositories";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const schema = z.object({
  challengeId: z.string().trim().min(8).max(100),
  code: z.string().regex(/^\d{6}$/, "Код состоит из 6 цифр."),
});

export async function POST(request: Request) {
  const limited = await enforceRateLimit(request, "auth-verify", 10, 10 * 60_000);
  if (!limited.result.allowed) return rateLimitedResponse(limited.result.retryAfterSeconds);

  try {
    const { challengeId, code } = await readJson(request, schema);
    const verification = await verifyOtpChallenge(challengeId, code);

    if (!verification.ok) {
      switch (verification.code) {
        case "NOT_FOUND":
          return apiError(400, "INVALID_CHALLENGE", "Код устарел или не найден. Запросите новый.");
        case "EXPIRED":
          return apiError(400, "CODE_EXPIRED", "Срок действия кода истёк. Запросите новый.");
        case "TOO_MANY_ATTEMPTS":
          return apiError(429, "TOO_MANY_ATTEMPTS", "Слишком много попыток. Запросите новый код.", undefined, {
            "Retry-After": "600",
          });
        case "INVALID_CODE":
        default:
          return apiError(400, "INVALID_CODE", "Неверный код.", { attemptsLeft: verification.attemptsLeft });
      }
    }

    const user = await getStore().findOrCreateUser(verification.email);
    const response = apiJson({ user });
    const cookie = buildSessionCookie(user);
    response.cookies.set(cookie.name, cookie.value, cookie.options);
    return response;
  } catch (error) {
    return errorFromUnknown(error);
  }
}
