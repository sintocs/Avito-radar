import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { POST } from "../src/app/api/auth/request-code/route";
import { resetOtpChallengesForTests } from "../src/server/auth/challenges";
import { setRedisClientForTests, type RedisCommands } from "../src/server/redis/client";

interface RequestCodeResponse {
  challengeId?: string;
  expiresAt?: string;
  demoCode?: string;
  error?: { code?: string; message?: string };
}

function requestCode(email: string): Promise<Response> {
  return POST(
    new Request("http://localhost/api/auth/request-code", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email }),
    }),
  );
}

beforeEach(() => {
  vi.stubEnv("DEMO_MODE", "true");
  vi.stubEnv("SMTP_URL", "");
  vi.stubEnv("RESEND_API_KEY", "");
  vi.stubEnv("RESEND_API_URL", "");
  vi.stubEnv("EMAIL_FROM", "");
  setRedisClientForTests(null);
  resetOtpChallengesForTests();
});

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  setRedisClientForTests(null);
  resetOtpChallengesForTests();
});

describe("POST /api/auth/request-code", () => {
  it("в demo возвращает demoCode и не отправляет письмо", async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);

    const response = await requestCode("demo@example.com");
    const body = (await response.json()) as RequestCodeResponse;

    expect(response.status).toBe(200);
    expect(body.challengeId).toBeTruthy();
    expect(body.expiresAt).toBeTruthy();
    expect(body.demoCode).toMatch(/^\d{6}$/);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("в production без email-провайдера возвращает 503 до создания challenge", async () => {
    vi.stubEnv("DEMO_MODE", "false");
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);

    const response = await requestCode("user@example.com");
    const body = (await response.json()) as RequestCodeResponse;

    expect(response.status).toBe(503);
    expect(body.error?.code).toBe("EMAIL_DELIVERY_UNAVAILABLE");
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("в production с Resend отправляет письмо и не возвращает demoCode", async () => {
    vi.stubEnv("DEMO_MODE", "false");
    vi.stubEnv("RESEND_API_KEY", "re_test_key");
    vi.stubEnv("EMAIL_FROM", "Авито Радар <no-reply@example.com>");
    const fetchMock = vi.fn(async () => new Response(JSON.stringify({ id: "email_1" }), { status: 200 }));
    vi.stubGlobal("fetch", fetchMock);

    const response = await requestCode("user@example.com");
    const body = (await response.json()) as RequestCodeResponse;

    expect(response.status).toBe(200);
    expect(body.challengeId).toBeTruthy();
    expect(body.expiresAt).toBeTruthy();
    expect(body.demoCode).toBeUndefined();
    expect(fetchMock).toHaveBeenCalledTimes(1);

    const [, init] = fetchMock.mock.calls[0] as unknown as [string, RequestInit];
    const emailBody = JSON.parse(String(init.body)) as { text: string; html: string };
    expect(emailBody.text).toMatch(/\d{6}/);
    expect(emailBody.html).toMatch(/\d{6}/);
  });

  it("в production при ошибке Resend возвращает 502 EMAIL_DELIVERY_FAILED", async () => {
    vi.stubEnv("DEMO_MODE", "false");
    vi.stubEnv("RESEND_API_KEY", "re_test_key");
    vi.stubEnv("EMAIL_FROM", "Авито Радар <no-reply@example.com>");
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => new Response("secret provider body", { status: 500 })),
    );

    const response = await requestCode("user@example.com");
    const body = (await response.json()) as RequestCodeResponse;

    expect(response.status).toBe(502);
    expect(body.error?.code).toBe("EMAIL_DELIVERY_FAILED");
    expect(JSON.stringify(body)).not.toContain("secret provider body");
  });

  it("при недоступном Redis-хранилище OTP возвращает 503 AUTH_STORAGE_UNAVAILABLE", async () => {
    const downRedis = {
      eval: vi.fn(async () => {
        throw new Error("down");
      }),
      hset: vi.fn(async () => {
        throw new Error("down");
      }),
      hgetall: vi.fn(async () => {
        throw new Error("down");
      }),
      pexpire: vi.fn(async () => {
        throw new Error("down");
      }),
      del: vi.fn(async () => {
        throw new Error("down");
      }),
    } as unknown as RedisCommands;
    setRedisClientForTests(downRedis);

    const response = await requestCode("user@example.com");
    const body = (await response.json()) as RequestCodeResponse;

    expect(response.status).toBe(503);
    expect(body.error?.code).toBe("AUTH_STORAGE_UNAVAILABLE");
  });
});
