import { apiJson } from "@/server/api/http";
import {
  APP_VERSION,
  getDataMode,
  isDatabaseConfigured,
  isDemoMode,
  isEmailConfigured,
} from "@/server/config";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  return apiJson({
    status: "ok",
    mode: getDataMode(),
    demo: isDemoMode(),
    version: APP_VERSION,
    uptimeSeconds: Math.round(process.uptime()),
    timestamp: new Date().toISOString(),
    checks: {
      dbConfigured: isDatabaseConfigured(),
      emailConfigured: isEmailConfigured(),
      cronConfigured: Boolean(process.env.CRON_SECRET?.trim()),
    },
  });
}
