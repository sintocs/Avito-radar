import { z } from "zod";
import {
  apiJson,
  enforceRateLimit,
  errorFromUnknown,
  rateLimitedResponse,
  readJson,
} from "@/server/api/http";
import { requireUser } from "@/server/auth/session";
import {
  createSavedSearch,
  getSavedSearches,
} from "@/server/services/saved-searches";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const createSchema = z.object({
  queryString: z.string().trim().min(1, "Нужен query string поиска.").max(1000),
  title: z.string().trim().max(120).optional(),
  notify: z.boolean().optional(),
});

export async function GET() {
  try {
    const user = await requireUser();
    const savedSearches = await getSavedSearches(user.id);
    return apiJson({ savedSearches });
  } catch (error) {
    return errorFromUnknown(error);
  }
}

export async function POST(request: Request) {
  const limited = await enforceRateLimit(request, "mutation", 20, 60_000);
  if (!limited.result.allowed) return rateLimitedResponse(limited.result.retryAfterSeconds);

  try {
    const user = await requireUser();
    const body = await readJson(request, createSchema);
    const savedSearch = await createSavedSearch(user.id, body);
    return apiJson({ savedSearch }, 201);
  } catch (error) {
    return errorFromUnknown(error);
  }
}
