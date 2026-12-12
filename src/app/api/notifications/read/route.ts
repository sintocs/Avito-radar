import { z } from "zod";
import {
  apiJson,
  enforceRateLimit,
  errorFromUnknown,
  rateLimitedResponse,
  readJson,
} from "@/server/api/http";
import { requireUser } from "@/server/auth/session";
import { markNotificationsRead } from "@/server/services/saved-searches";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const schema = z.object({
  ids: z.array(z.string().trim().min(1).max(100)).max(100).optional(),
});

export async function POST(request: Request) {
  const limited = await enforceRateLimit(request, "mutation", 20, 60_000);
  if (!limited.result.allowed) return rateLimitedResponse(limited.result.retryAfterSeconds);

  try {
    const user = await requireUser();
    const { ids } = await readJson(request, schema);
    await markNotificationsRead(user.id, ids);
    return apiJson({ ok: true });
  } catch (error) {
    return errorFromUnknown(error);
  }
}
