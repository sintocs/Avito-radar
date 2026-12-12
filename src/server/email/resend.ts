import { getEmailFrom, getResendApiKey, getResendApiUrl } from "../config";
import { EmailDeliveryError, EmailDeliveryUnavailableError } from "./errors";
import type { OtpEmailTemplate } from "./template";

const RESEND_TIMEOUT_MS = 10_000;

export async function sendViaResend(to: string, template: OtpEmailTemplate): Promise<void> {
  const apiKey = getResendApiKey();
  const from = getEmailFrom();
  if (!apiKey || !from) throw new EmailDeliveryUnavailableError();

  try {
    const response = await fetch(getResendApiUrl(), {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from,
        to: [to],
        subject: template.subject,
        text: template.text,
        html: template.html,
      }),
      signal: AbortSignal.timeout(RESEND_TIMEOUT_MS),
    });

    if (!response.ok) {
      throw new EmailDeliveryError(`Resend ответил HTTP ${response.status}.`);
    }
  } catch (error) {
    if (error instanceof EmailDeliveryError) throw error;
    throw new EmailDeliveryError();
  }
}
