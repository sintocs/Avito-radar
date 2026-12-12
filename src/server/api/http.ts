import { NextResponse } from "next/server";
import { ZodError, type ZodSchema } from "zod";
import { OtpStorageUnavailableError } from "../auth/challenges";
import { UnauthorizedError } from "../auth/session";
import { EmailDeliveryError, EmailDeliveryUnavailableError } from "../email/errors";
import {
  ProviderNotConfiguredError,
  ProviderRequestError,
} from "../providers/types";
import { SavedSearchLimitError, SavedSearchValidationError } from "../services/saved-searches";

export { enforceRateLimit, getClientIp } from "./request-ip";

export interface ApiErrorBody {
  error: {
    code: string;
    message: string;
    details?: unknown;
  };
}

export class ApiValidationError extends Error {
  readonly code = "VALIDATION_ERROR";

  constructor(
    message: string,
    readonly details?: unknown,
  ) {
    super(message);
    this.name = "ApiValidationError";
  }
}

export function apiError(
  status: number,
  code: string,
  message: string,
  details?: unknown,
  headers: Record<string, string> = {},
): NextResponse<ApiErrorBody> {
  return NextResponse.json(
    { error: { code, message, ...(details !== undefined ? { details } : {}) } },
    {
      status,
      headers: {
        "Cache-Control": "no-store",
        ...headers,
      },
    },
  );
}

export function withRateLimitHeaders<T extends Response>(response: T, limit: number, remaining: number): T {
  response.headers.set("X-RateLimit-Limit", String(limit));
  response.headers.set("X-RateLimit-Remaining", String(remaining));
  return response;
}

export function rateLimitedResponse(retryAfterSeconds: number): NextResponse<ApiErrorBody> {
  return apiError(
    429,
    "RATE_LIMITED",
    `Слишком много запросов. Повторите через ${retryAfterSeconds} с.`,
    { retryAfterSeconds },
    { "Retry-After": String(retryAfterSeconds) },
  );
}

export function apiJson<T>(data: T, status = 200): NextResponse<T> {
  return NextResponse.json(data, {
    status,
    headers: { "Cache-Control": "no-store" },
  });
}

export async function readJson<T>(request: Request, schema: ZodSchema<T>): Promise<T> {
  let payload: unknown;
  try {
    payload = await request.json();
  } catch {
    throw new ApiValidationError("Тело запроса должно быть корректным JSON.");
  }
  const parsed = schema.safeParse(payload);
  if (!parsed.success) {
    throw new ApiValidationError("Проверьте параметры запроса.", parsed.error.issues);
  }
  return parsed.data;
}

export function errorFromUnknown(error: unknown): NextResponse<ApiErrorBody> {
  if (error instanceof ApiValidationError) {
    return apiError(400, error.code, error.message, error.details);
  }
  if (error instanceof UnauthorizedError) {
    return apiError(401, error.code, error.message);
  }
  if (error instanceof SavedSearchLimitError) {
    return apiError(409, error.code, error.message);
  }
  if (error instanceof SavedSearchValidationError) {
    return apiError(400, error.code, error.message);
  }
  if (error instanceof EmailDeliveryUnavailableError) {
    return apiError(503, error.code, error.message);
  }
  if (error instanceof EmailDeliveryError) {
    return apiError(502, error.code, error.message);
  }
  if (error instanceof OtpStorageUnavailableError) {
    return apiError(503, error.code, error.message);
  }
  if (error instanceof ProviderNotConfiguredError) {
    return apiError(503, error.code, error.message);
  }
  if (error instanceof ProviderRequestError) {
    const status = error.status === 429 ? 429 : error.status >= 500 ? 502 : 502;
    return apiError(status, error.code, error.message, undefined, {
      ...(error.retryAfterSeconds ? { "Retry-After": String(error.retryAfterSeconds) } : {}),
    });
  }
  if (error instanceof ZodError) {
    return apiError(400, "VALIDATION_ERROR", "Проверьте параметры запроса.", error.issues);
  }
  console.error("Необработанная ошибка API:", error);
  return apiError(500, "INTERNAL_ERROR", "Внутренняя ошибка сервера.");
}
