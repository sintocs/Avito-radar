import { apiJson, errorFromUnknown } from "@/server/api/http";
import { requireUser } from "@/server/auth/session";
import { getNotifications } from "@/server/services/saved-searches";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const user = await requireUser();
    const notifications = await getNotifications(user.id);
    const unread = notifications.filter((notification) => notification.readAt === null).length;
    return apiJson({ notifications, unread });
  } catch (error) {
    return errorFromUnknown(error);
  }
}
