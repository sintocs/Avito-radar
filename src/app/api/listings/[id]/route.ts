import { NextResponse } from "next/server";
import {
  apiError,
  enforceRateLimit,
  errorFromUnknown,
  rateLimitedResponse,
  withRateLimitHeaders,
} from "@/server/api/http";
import { getListingDetail } from "@/server/services/catalog";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: Request, context: { params: Promise<{ id: string }> }) {
  const limited = await enforceRateLimit(request, "listing-detail", 60, 60_000);
  if (!limited.result.allowed) return rateLimitedResponse(limited.result.retryAfterSeconds);

  try {
    const { id } = await context.params;
    const url = new URL(request.url);
    const q = url.searchParams.get("q")?.trim() || undefined;
    const listing = await getListingDetail(id, q);
    if (!listing) return apiError(404, "LISTING_NOT_FOUND", "Объявление не найдено.");
    const response = NextResponse.json(listing, { headers: { "Cache-Control": "no-store" } });
    return withRateLimitHeaders(response, 60, limited.result.remaining);
  } catch (error) {
    return errorFromUnknown(error);
  }
}
