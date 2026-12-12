import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { getEmailProvider, isEmailConfigured } from "../src/server/config";
import {
  EmailDeliveryError,
  EmailDeliveryUnavailableError,
  buildOtpEmail,
  sendOtpEmail,
} from "../src/server/email";

const nodemailerMocks = vi.hoisted(() => ({
  createTransport: vi.fn(),
  sendMail: vi.fn(),
  close: vi.fn(),
}));

vi.mock("nodemailer", () => ({
  default: { createTransport: nodemailerMocks.createTransport },
}));

beforeEach(() => {
  vi.clearAllMocks();
  vi.stubEnv("SMTP_URL", "");
  vi.stubEnv("RESEND_API_KEY", "");
  vi.stubEnv("RESEND_API_URL", "");
  vi.stubEnv("EMAIL_FROM", "");
});

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

describe("OTP email template", () => {
  it("содержит код, срок 10 минут и предупреждение", () => {
    const template = buildOtpEmail({ code: "123456", expiresInMinutes: 10 });
    expect(template.subject).toMatch(/код/i);
    expect(template.text).toContain("123456");
    expect(template.text).toContain("10 минут");
    expect(template.text).toContain("не запрашивали");
    expect(template.html).toContain("123456");
    expect(template.html).toContain("10 минут");
    expect(template.html).toContain("не запрашивали");
    expect(template.html).not.toContain("<img");
  });
});

describe("email configuration", () => {
  it("требует провайдера и EMAIL_FROM", () => {
    expect(isEmailConfigured()).toBe(false);
    expect(getEmailProvider()).toBeNull();

    vi.stubEnv("RESEND_API_KEY", "re_test_key");
    expect(getEmailProvider()).toBe("resend");
    expect(isEmailConfigured()).toBe(false);

    vi.stubEnv("EMAIL_FROM", "Авито Радар <no-reply@example.com>");
    expect(isEmailConfigured()).toBe(true);

    vi.stubEnv("SMTP_URL", "smtp://user:pass@smtp.example.com:587");
    expect(getEmailProvider()).toBe("resend");
  });
});

describe("Resend adapter", () => {
  it("отправляет письмо через Resend API", async () => {
    vi.stubEnv("RESEND_API_KEY", "re_secret_test_key");
    vi.stubEnv("EMAIL_FROM", "Авито Радар <no-reply@example.com>");
    vi.stubEnv("RESEND_API_URL", "https://resend.test/emails");
    const fetchMock = vi.fn(async () => new Response(JSON.stringify({ id: "email_1" }), { status: 200 }));
    vi.stubGlobal("fetch", fetchMock);

    await sendOtpEmail("user@example.com", "654321");

    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, init] = fetchMock.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe("https://resend.test/emails");
    expect(init.method).toBe("POST");
    const headers = new Headers(init.headers);
    expect(headers.get("Authorization")).toBe("Bearer re_secret_test_key");

    const body = JSON.parse(String(init.body)) as {
      from: string;
      to: string[];
      subject: string;
      text: string;
      html: string;
    };
    expect(body.from).toContain("no-reply@example.com");
    expect(body.to).toEqual(["user@example.com"]);
    expect(body.subject).toMatch(/код/i);
    expect(body.text).toContain("654321");
    expect(body.html).toContain("654321");
  });

  it("не раскрывает тело ответа и ключ при ошибке", async () => {
    vi.stubEnv("RESEND_API_KEY", "re_secret_test_key");
    vi.stubEnv("EMAIL_FROM", "Авито Радар <no-reply@example.com>");
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => new Response("provider-secret-body", { status: 500 })),
    );

    let caught: unknown;
    try {
      await sendOtpEmail("user@example.com", "123456");
    } catch (error) {
      caught = error;
    }
    expect(caught).toBeInstanceOf(EmailDeliveryError);
    expect((caught as Error).message).not.toContain("re_secret_test_key");
    expect((caught as Error).message).not.toContain("provider-secret-body");
  });

  it("без настроенного провайдера выбрасывает unavailable", async () => {
    await expect(sendOtpEmail("user@example.com", "123456")).rejects.toBeInstanceOf(
      EmailDeliveryUnavailableError,
    );
  });
});

describe("SMTP adapter", () => {
  it("отправляет письмо через nodemailer с таймаутами", async () => {
    nodemailerMocks.createTransport.mockReturnValue({
      sendMail: nodemailerMocks.sendMail,
      close: nodemailerMocks.close,
    });
    nodemailerMocks.sendMail.mockResolvedValue({ messageId: "smtp_1" });
    vi.stubEnv("SMTP_URL", "smtp://user:pass@smtp.example.com:587");
    vi.stubEnv("EMAIL_FROM", "Авито Радар <no-reply@example.com>");

    await sendOtpEmail("user@example.com", "112233");

    expect(nodemailerMocks.createTransport).toHaveBeenCalledWith(
      expect.objectContaining({
        url: "smtp://user:pass@smtp.example.com:587",
        connectionTimeout: 10_000,
        greetingTimeout: 10_000,
        socketTimeout: 15_000,
      }),
    );
    expect(nodemailerMocks.sendMail).toHaveBeenCalledWith(
      expect.objectContaining({
        from: "Авито Радар <no-reply@example.com>",
        to: "user@example.com",
        subject: expect.stringMatching(/код/i),
        text: expect.stringContaining("112233"),
        html: expect.stringContaining("112233"),
      }),
    );
    expect(nodemailerMocks.close).toHaveBeenCalledTimes(1);
  });
});
