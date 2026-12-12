import { z } from "zod";
import {
  apiError,
  apiJson,
  enforceRateLimit,
  errorFromUnknown,
  rateLimitedResponse,
  readJson,
} from "@/server/api/http";
import { createOtpChallenge, deleteOtpChallenge } from "@/server/auth/challenges";
import { isDemoMode, isEmailConfigured } from "@/server/config";
import { sendOtpEmail } from "@/server/email";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const schema = z.object({
  email: z.string().trim().email("Некорректный email.").max(200),
});

export async function POST(request: Request) {
  const limited = await enforceRateLimit(request, "auth-request", 5, 10 * 60_000);
  if (!limited.result.allowed) return rateLimitedResponse(limited.result.retryAfterSeconds);

  try {
    const { email } = await readJson(request, schema);

    if (isDemoMode()) {
      const challenge = await createOtpChallenge(email);
      return apiJson({
        challengeId: challenge.challengeId,
        expiresAt: challenge.expiresAt.toISOString(),
        demoCode: challenge.code,
      });
    }

    if (!isEmailConfigured()) {
      return apiError(
        503,
        "EMAIL_DELIVERY_UNAVAILABLE",
        "Отправка email не настроена: задайте SMTP_URL или RESEND_API_KEY и EMAIL_FROM.",
      );
    }

    const challenge = await createOtpChallenge(email);
    try {
      await sendOtpEmail(email, challenge.code);
    } catch (error) {
      // Не оставляем валидный challenge, если письмо не ушло.
      try {
        await deleteOtpChallenge(challenge.challengeId);
      } catch {
        // best-effort: исходная ошибка отправки важнее ошибки очистки
      }
      throw error;
    }

    return apiJson({
      challengeId: challenge.challengeId,
      expiresAt: challenge.expiresAt.toISOString(),
    });
  } catch (error) {
    return errorFromUnknown(error);
  }
}
