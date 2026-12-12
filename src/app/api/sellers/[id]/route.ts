import { NextResponse } from "next/server";
import {
  apiError,
  enforceRateLimit,
  errorFromUnknown,
  rateLimitedResponse,
  withRateLimitHeaders,
} from "@/server/api/http";
import { getSellerProfile } from "@/server/services/catalog";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: Request, context: { params: Promise<{ id: string }> }) {
  const limited = await enforceRateLimit(request, "seller-detail", 60, 60_000);
  if (!limited.result.allowed) return rateLimitedResponse(limited.result.retryAfterSeconds);

  try {
    const { id } = await context.params;
    const seller = await getSellerProfile(id);
    if (!seller) return apiError(404, "SELLER_NOT_FOUND", "Продавец не найден.");
    const response = NextResponse.json(seller, { headers: { "Cache-Control": "no-store" } });
    return withRateLimitHeaders(response, 60, limited.result.remaining);
  } catch (error) {
    return errorFromUnknown(error);
  }
}
