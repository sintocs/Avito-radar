export interface OtpEmailTemplateInput {
  code: string;
  expiresInMinutes: number;
}

export interface OtpEmailTemplate {
  subject: string;
  text: string;
  html: string;
}

/** Письмо с OTP: без внешних картинок и пользовательских данных, только код и срок. */
export function buildOtpEmail({ code, expiresInMinutes }: OtpEmailTemplateInput): OtpEmailTemplate {
  const minutes = Math.max(1, Math.round(expiresInMinutes));
  const subject = "Код входа в Авито Радар";
  const text = [
    `Ваш код для входа в Авито Радар: ${code}`,
    "",
    `Код действует ${minutes} минут.`,
    "Если вы не запрашивали вход — просто игнорируйте это письмо.",
  ].join("\n");

  const html = `<!doctype html>
<html lang="ru">
  <body style="margin:0;padding:0;background:#f4f5f7;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Arial,sans-serif;color:#1f2937;">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f4f5f7;padding:32px 16px;">
      <tr>
        <td align="center">
          <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:520px;background:#ffffff;border-radius:16px;border:1px solid #e5e7eb;">
            <tr>
              <td style="padding:32px 32px 12px;">
                <div style="font-size:14px;font-weight:700;letter-spacing:0.08em;text-transform:uppercase;color:#0f766e;">Авито Радар</div>
                <h1 style="margin:16px 0 8px;font-size:24px;line-height:1.3;color:#111827;">Код для входа</h1>
                <p style="margin:0 0 24px;font-size:15px;line-height:1.6;color:#4b5563;">Введите этот код в окне входа. Код одноразовый.</p>
                <div style="display:inline-block;padding:16px 24px;border-radius:12px;background:#f0fdfa;border:1px solid #99f6e4;font-size:36px;line-height:1;font-weight:700;letter-spacing:8px;color:#0f766e;">${code}</div>
                <p style="margin:24px 0 8px;font-size:15px;line-height:1.6;color:#374151;">Код действует <strong>${minutes} минут</strong>.</p>
                <p style="margin:0;font-size:13px;line-height:1.6;color:#6b7280;">Если вы не запрашивали вход — просто игнорируйте это письмо.</p>
              </td>
            </tr>
            <tr>
              <td style="padding:0 32px 28px;">
                <div style="padding-top:20px;border-top:1px solid #e5e7eb;font-size:12px;line-height:1.6;color:#9ca3af;">Авито Радар — поиск с объяснимым анализом объявлений и продавцов.</div>
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  </body>
</html>`;

  return { subject, text, html };
}
