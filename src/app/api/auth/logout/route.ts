import { apiJson } from "@/server/api/http";
import { buildLogoutCookie } from "@/server/auth/session";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST() {
  const response = apiJson({ ok: true });
  const cookie = buildLogoutCookie();
  response.cookies.set(cookie.name, cookie.value, cookie.options);
  return response;
}
