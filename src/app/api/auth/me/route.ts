import { apiJson } from "@/server/api/http";
import { getCurrentUser } from "@/server/auth/session";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const user = await getCurrentUser();
  return apiJson({ user });
}
