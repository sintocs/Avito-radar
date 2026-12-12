import nodemailer from "nodemailer";
import { getEmailFrom, getSmtpUrl } from "../config";
import { EmailDeliveryError, EmailDeliveryUnavailableError } from "./errors";
import type { OtpEmailTemplate } from "./template";

const CONNECTION_TIMEOUT_MS = 10_000;
const GREETING_TIMEOUT_MS = 10_000;
const SOCKET_TIMEOUT_MS = 15_000;

export async function sendViaSmtp(to: string, template: OtpEmailTemplate): Promise<void> {
  const smtpUrl = getSmtpUrl();
  const from = getEmailFrom();
  if (!smtpUrl || !from) throw new EmailDeliveryUnavailableError();

  const transport = nodemailer.createTransport({
    url: smtpUrl,
    connectionTimeout: CONNECTION_TIMEOUT_MS,
    greetingTimeout: GREETING_TIMEOUT_MS,
    socketTimeout: SOCKET_TIMEOUT_MS,
  });

  try {
    await transport.sendMail({
      from,
      to,
      subject: template.subject,
      text: template.text,
      html: template.html,
    });
  } catch {
    throw new EmailDeliveryError();
  } finally {
    transport.close();
  }
}
