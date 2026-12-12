import { NextResponse } from "next/server";
import { parseApiSearchFilters } from "@/server/api/search-filters";
import {
  apiError,
  enforceRateLimit,
  errorFromUnknown,
  rateLimitedResponse,
  withRateLimitHeaders,
} from "@/server/api/http";
import { searchListings } from "@/server/services/catalog";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const limited = await enforceRateLimit(request, "search", 60, 60_000);
  if (!limited.result.allowed) return rateLimitedResponse(limited.result.retryAfterSeconds);

  try {
    const url = new URL(request.url);
    const parsed = parseApiSearchFilters(url.searchParams);
    if (!parsed.ok) {
      return apiError(400, "VALIDATION_ERROR", "Невалидные параметры поиска.", parsed.issues);
    }

    const result = await searchListings(parsed.filters);
    const response = NextResponse.json(result, { headers: { "Cache-Control": "no-store" } });
    return withRateLimitHeaders(response, 60, limited.result.remaining);
  } catch (error) {
    return errorFromUnknown(error);
  }
}

export function POST() {
  return apiError(405, "METHOD_NOT_ALLOWED", "Используйте GET /api/search с query-параметрами.");
}
