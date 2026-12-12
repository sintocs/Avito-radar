import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Bell, Bookmark, Clock3, KeyRound, ShieldCheck } from "lucide-react";

import { LogoutButton } from "@/components/saved/logout-button";
import { NotificationsPanel } from "@/components/saved/notifications-panel";
import { SavedSearchesList } from "@/components/saved/saved-searches-list";
import { Badge } from "@/components/ui/badge";
import { buttonClasses } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { SellerAvatar } from "@/components/ui/seller-avatar";
import { DISCLAIMER_SHORT } from "@/lib/constants";
import { pluralize } from "@/lib/utils";
import { getCurrentUser } from "@/server/auth/session";
import { isDemoMode } from "@/server/config";
import { getNotifications, getSavedSearches } from "@/server/services/saved-searches";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Сохранённые поиски",
  description: "Сохранённые поиски и уведомления Авито Радар: проверки новых совпадений и отметки прочтения.",
  robots: { index: false, follow: false },
};

const gateBenefits = [
  {
    icon: Bookmark,
    title: "Поиски под рукой",
    description: "Сохраняйте запросы с фильтрами и возвращайтесь к ним в один клик.",
  },
  {
    icon: Bell,
    title: "Совпадения и проверки",
    description: "Радар отмечает обновления по сохранённым поискам в этом разделе.",
  },
  {
    icon: KeyRound,
    title: "Без пароля",
    description: "Вход по одноразовому коду на email. Храним только почту и ваши поиски.",
  },
];

export default async function SavedPage() {
  const user = await getCurrentUser();
  const demo = isDemoMode();

  if (!user) {
    return (
      <section className="relative overflow-hidden">
        <div aria-hidden="true" className="absolute inset-0 -z-20 bg-mesh opacity-75" />
        <div aria-hidden="true" className="absolute inset-0 -z-10 bg-grid opacity-45 mask-fade-b" />
        <div className="container-page py-16 sm:py-24">
          <div className="relative mx-auto max-w-4xl overflow-hidden rounded-[2rem] border border-border bg-surface p-6 shadow-lift sm:p-10">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -right-24 -top-28 h-72 w-72 rounded-full bg-radar opacity-70"
            />
            <div className="relative">
              <Badge tone="accent" dot>
                Личный кабинет
              </Badge>
              <h1 className="mt-4 max-w-2xl font-display text-[2rem] font-bold leading-[1.08] tracking-[-0.04em] sm:text-[2.7rem]">
                Сохраняйте поиски — Радар проверит новое
              </h1>
              <p className="mt-4 max-w-xl text-[0.95rem] leading-relaxed text-muted">
                Вход нужен только для личного списка: сохранённые запросы, отметки о новых
                совпадениях и уведомления. Сам поиск и разбор объявлений работают без аккаунта.
              </p>

              <ul className="mt-7 grid gap-3 sm:grid-cols-3">
                {gateBenefits.map((benefit) => {
                  const Icon = benefit.icon;
                  return (
                    <li key={benefit.title} className="rounded-2xl border border-border bg-surface-muted/35 p-4">
                      <span className="flex h-9 w-9 items-center justify-center rounded-xl border border-accent/15 bg-accent-soft text-accent-strong">
                        <Icon className="h-4 w-4" aria-hidden="true" />
                      </span>
                      <p className="mt-3 text-[0.82rem] font-semibold">{benefit.title}</p>
                      <p className="mt-1 text-[0.72rem] leading-relaxed text-muted">{benefit.description}</p>
                    </li>
                  );
                })}
              </ul>

              <div className="mt-7 flex flex-wrap items-center gap-2.5">
                <Link href="/login" className={buttonClasses({ size: "md" })}>
                  Войти по коду
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
                <Link href="/search" className={buttonClasses({ variant: "secondary", size: "md" })}>
                  Сначала к поиску
                </Link>
                <Link href="/" className={buttonClasses({ variant: "ghost", size: "md" })}>
                  На главную
                </Link>
              </div>

              <p className="mt-5 flex items-start gap-2 text-[0.68rem] leading-relaxed text-muted">
                <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-success" aria-hidden="true" />
                {demo
                  ? "Пароль не нужен. В демо-режиме код показывается на странице входа, письмо не отправляется."
                  : "Пароль не нужен. Код придёт на почту и будет действовать 10 минут."}
              </p>
            </div>
          </div>
        </div>
      </section>
    );
  }

  const [savedSearches, notifications] = await Promise.all([
    getSavedSearches(user.id),
    getNotifications(user.id),
  ]);
  const unread = notifications.filter((notification) => notification.readAt === null).length;

  return (
    <section className="container-page py-8 sm:py-10">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0">
          <p className="eyebrow">Личный кабинет</p>
          <h1 className="mt-2 font-display text-[2rem] font-bold leading-[1.08] tracking-[-0.04em] sm:text-[2.6rem]">
            Мои поиски
          </h1>
          <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-muted">
            <span className="inline-flex items-center gap-2">
              <SellerAvatar name={user.name ?? user.email} size="sm" />
              <span className="break-all text-foreground/80">{user.email}</span>
            </span>
            <span aria-hidden="true">·</span>
            <span>
              {savedSearches.length}{" "}
              {pluralize(savedSearches.length, ["сохранённый поиск", "сохранённых поиска", "сохранённых поисков"])}
            </span>
            {unread > 0 ? (
              <>
                <span aria-hidden="true">·</span>
                <span className="text-accent-strong">
                  {unread} {pluralize(unread, ["непрочитанное", "непрочитанных", "непрочитанных"])}
                </span>
              </>
            ) : null}
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Link href="/search" className={buttonClasses({ variant: "secondary", size: "sm" })}>
            Новый поиск
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
          <LogoutButton />
        </div>
      </div>

      <div className="mt-7 grid items-start gap-6 lg:grid-cols-[1.15fr_0.85fr]">
        <section aria-labelledby="saved-title">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h2 id="saved-title" className="flex items-center gap-2 font-display text-lg font-semibold tracking-tight">
                <Bookmark className="h-4 w-4 text-accent" aria-hidden="true" />
                Сохранённые поиски
              </h2>
              <p className="mt-0.5 text-xs text-muted">
                Счётчик показывает новые объявления, найденные при последней фоновой проверке.
                Отметка уведомлений его не сбрасывает; уведомления о проверках — в соседнем блоке.
              </p>
            </div>
            <Badge tone="neutral" size="sm">
              {savedSearches.length}
            </Badge>
          </div>
          <div className="mt-3">
            <SavedSearchesList initialSearches={savedSearches} />
          </div>
        </section>

        <section id="notifications" aria-labelledby="notifications-title" className="scroll-mt-24">
          <NotificationsPanel initialNotifications={notifications} demo={demo} />
        </section>
      </div>

      <Card className="mt-6 p-5 sm:p-6">
        <div className="flex gap-3">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-border bg-surface-muted/60 text-muted">
            <Clock3 className="h-5 w-5" aria-hidden="true" />
          </span>
          <div>
            <h2 className="font-display text-base font-semibold tracking-tight">Как работают проверки</h2>
            <p className="mt-1.5 max-w-3xl text-[0.8rem] leading-relaxed text-muted">
              Фоновый воркер проверяет сохранённые поиски примерно каждые 30 минут и создаёт уведомления
              только о новых совпадениях.
              {demo ? " В демо-каталоге новых объявлений не появляется." : ""} Email-рассылка не
              подключена — все уведомления остаются в разделе выше.
            </p>
          </div>
        </div>
      </Card>

      <p className="mt-6 border-t border-border pt-5 text-[0.7rem] leading-relaxed text-muted">
        {DISCLAIMER_SHORT} Оценки и уведомления носят информационный характер и не заменяют проверку
        товара при встрече.
      </p>
    </section>
  );
}
