"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Bell, BellRing, CheckCheck, Sparkles, TrendingDown } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { readApiError } from "@/lib/client-api";
import type { AppNotification, NotificationKind } from "@/lib/types";
import { cn, formatDate, pluralize } from "@/lib/utils";

const kindIcon: Record<NotificationKind, typeof Bell> = {
  new_matches: BellRing,
  price_drop: TrendingDown,
  system: Sparkles,
};

export interface NotificationsPanelProps {
  initialNotifications: AppNotification[];
  demo?: boolean;
}

/** Уведомления пользователя: список и отметка прочтения. */
export function NotificationsPanel({ initialNotifications, demo = false }: NotificationsPanelProps) {
  const router = useRouter();
  const [items, setItems] = useState(initialNotifications);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const unread = items.filter((item) => item.readAt === null).length;

  async function markAllRead() {
    if (unread === 0) return;
    const previous = items;
    const now = new Date().toISOString();
    setPending(true);
    setError(null);
    setItems((current) => current.map((item) => (item.readAt ? item : { ...item, readAt: now })));

    try {
      const response = await fetch("/api/notifications/read", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({}),
      });
      if (!response.ok) {
        setItems(previous);
        setError(await readApiError(response, "Не удалось отметить уведомления."));
        return;
      }
      router.refresh();
    } catch {
      setItems(previous);
      setError("Не удалось отметить уведомления: сервис недоступен.");
    } finally {
      setPending(false);
    }
  }

  return (
    <Card className="p-4 sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <h2 id="notifications-title" className="flex items-center gap-2 font-display text-base font-semibold tracking-tight">
            <Bell className="h-4 w-4 text-accent" aria-hidden="true" />
            Уведомления
          </h2>
          {unread > 0 ? (
            <Badge tone="accent" size="sm">
              {unread} {pluralize(unread, ["новое", "новых", "новых"])}
            </Badge>
          ) : (
            <Badge tone="neutral" size="sm">
              прочитано
            </Badge>
          )}
        </div>
        <Button
          type="button"
          variant="secondary"
          size="sm"
          onClick={() => void markAllRead()}
          disabled={unread === 0}
          loading={pending}
        >
          <CheckCheck className="h-4 w-4" aria-hidden="true" />
          Отметить прочитанными
        </Button>
      </div>

      {error ? (
        <p role="alert" className="mt-3 rounded-xl border border-danger/30 bg-danger-soft px-3 py-2 text-[0.75rem] text-danger">
          {error}
        </p>
      ) : null}

      {items.length > 0 ? (
        <ul className="mt-4 divide-y divide-border/70">
          {items.map((notification) => {
            const Icon = kindIcon[notification.kind];
            const unreadItem = notification.readAt === null;
            return (
              <li key={notification.id}>
                <Link
                  href={notification.href}
                  className={cn(
                    "group flex gap-3 rounded-xl px-2 py-3 transition-colors hover:bg-surface-muted/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent",
                    unreadItem && "bg-accent-soft/35",
                  )}
                >
                  <span
                    aria-hidden="true"
                    className={cn(
                      "mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border",
                      unreadItem
                        ? "border-accent/25 bg-accent-soft text-accent-strong"
                        : "border-border bg-surface-muted/60 text-muted",
                    )}
                  >
                    <Icon className="h-4 w-4" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-start justify-between gap-2">
                      <p className={cn("text-[0.8rem] leading-snug", unreadItem ? "font-semibold" : "font-medium text-foreground/80")}>
                        {notification.title}
                      </p>
                      {unreadItem ? (
                        <span aria-label="Непрочитанное" className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-accent" />
                      ) : null}
                    </div>
                    <p className="mt-1 line-clamp-3 text-[0.72rem] leading-relaxed text-muted">{notification.body}</p>
                    <p className="mt-1.5 text-[0.62rem] text-muted">{formatDate(notification.createdAt)}</p>
                  </div>
                </Link>
              </li>
            );
          })}
        </ul>
      ) : (
        <div className="mt-4 rounded-2xl border border-dashed border-border bg-surface-muted/30 px-4 py-8 text-center">
          <Bell className="mx-auto h-6 w-6 text-muted" aria-hidden="true" />
          <p className="mt-2 text-sm font-medium">Пока уведомлений нет</p>
          <p className="mx-auto mt-1 max-w-xs text-xs leading-relaxed text-muted">
            Сохраните поиск с включёнными уведомлениями — здесь появятся результаты фоновых проверок.
          </p>
        </div>
      )}

      <p className="mt-4 border-t border-border/70 pt-3 text-[0.65rem] leading-relaxed text-muted">
        Фоновые проверки выполняются примерно каждые 30 минут. Уведомление создаётся только при
        появлении новых объявлений.
        {demo ? " В демо-каталоге новых объявлений не появляется." : ""}
      </p>
    </Card>
  );
}
