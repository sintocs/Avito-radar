import { z } from "zod";
import {
  apiError,
  apiJson,
  enforceRateLimit,
  errorFromUnknown,
  rateLimitedResponse,
  readJson,
} from "@/server/api/http";
import { requireUser } from "@/server/auth/session";
import { deleteSavedSearch, updateSavedSearch } from "@/server/services/saved-searches";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const patchSchema = z.object({
  notify: z.boolean().optional(),
});

export async function PATCH(request: Request, context: { params: Promise<{ id: string }> }) {
  const limited = await enforceRateLimit(request, "mutation", 20, 60_000);
  if (!limited.result.allowed) return rateLimitedResponse(limited.result.retryAfterSeconds);

  try {
    const user = await requireUser();
    const { id } = await context.params;
    const patch = await readJson(request, patchSchema);
    const savedSearch = await updateSavedSearch(user.id, id, patch);
    if (!savedSearch) return apiError(404, "SAVED_SEARCH_NOT_FOUND", "Сохранённый поиск не найден.");
    return apiJson({ savedSearch });
  } catch (error) {
    return errorFromUnknown(error);
  }
}

export async function DELETE(request: Request, context: { params: Promise<{ id: string }> }) {
  const limited = await enforceRateLimit(request, "mutation", 20, 60_000);
  if (!limited.result.allowed) return rateLimitedResponse(limited.result.retryAfterSeconds);

  try {
    const user = await requireUser();
    const { id } = await context.params;
    const deleted = await deleteSavedSearch(user.id, id);
    if (!deleted) return apiError(404, "SAVED_SEARCH_NOT_FOUND", "Сохранённый поиск не найден.");
    return apiJson({ deleted: true });
  } catch (error) {
    return errorFromUnknown(error);
  }
}
