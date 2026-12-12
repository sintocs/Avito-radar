import { getEmailProvider, isEmailConfigured } from "../config";
import { EmailDeliveryUnavailableError } from "./errors";
import { sendViaResend } from "./resend";
import { sendViaSmtp } from "./smtp";
import { buildOtpEmail } from "./template";

export { EmailDeliveryError, EmailDeliveryUnavailableError } from "./errors";
export { buildOtpEmail } from "./template";

/**
 * Отправляет OTP-письмо через Resend (если задан RESEND_API_KEY)
 * или SMTP (если задан SMTP_URL). Код в логи не попадает.
 */
export async function sendOtpEmail(email: string, code: string): Promise<void> {
  if (!isEmailConfigured()) throw new EmailDeliveryUnavailableError();

  const template = buildOtpEmail({ code, expiresInMinutes: 10 });
  const provider = getEmailProvider();
  if (provider === "resend") {
    await sendViaResend(email, template);
    return;
  }
  if (provider === "smtp") {
    await sendViaSmtp(email, template);
    return;
  }
  throw new EmailDeliveryUnavailableError();
}
