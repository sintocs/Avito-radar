import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, ArrowUpRight, KeyRound, Mail, Search, ShieldCheck, Sparkles } from "lucide-react";

import { LoginForm } from "@/components/auth/login-form";
import { Badge } from "@/components/ui/badge";
import { isDemoMode } from "@/server/config";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Вход по коду",
  description:
    "Вход в Авито Радар по одноразовому коду на email. Без пароля: сохраняйте поиски и получайте уведомления о новых объявлениях.",
  alternates: { canonical: "/login" },
  robots: { index: false, follow: true },
};

const benefits = [
  {
    icon: Mail,
    title: "Только email",
    description: "Никаких паролей, телефона и платёжных данных. Код приходит на почту.",
  },
  {
    icon: KeyRound,
    title: "Одноразовый код",
    description: "Действует ограниченное время и сгорает после успешного входа.",
  },
  {
    icon: ShieldCheck,
    title: "Что храним",
    description: "Email и сохранённые поиски. Всё остальное остаётся у вас.",
  },
];

export default function LoginPage() {
  const demo = isDemoMode();

  return (
    <section className="relative overflow-hidden">
      <div aria-hidden="true" className="absolute inset-0 -z-20 bg-mesh opacity-70" />
      <div aria-hidden="true" className="absolute inset-0 -z-10 bg-grid opacity-50 mask-fade-b" />

      <div className="container-page py-8 sm:py-14">
        <Link
          href="/"
          className="inline-flex min-h-11 items-center gap-2 rounded-full px-2 text-sm text-muted transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          На главную
        </Link>

        <div className="mx-auto mt-6 grid max-w-5xl overflow-hidden rounded-[2rem] border border-border bg-surface shadow-lift lg:mt-8 lg:grid-cols-[1.05fr_0.95fr]">
          <div className="p-6 sm:p-9 lg:p-10">
            <Badge tone="accent" dot>
              Без пароля
            </Badge>
            <h1 className="mt-4 font-display text-[2rem] font-bold leading-[1.08] tracking-[-0.04em] sm:text-[2.4rem]">
              Войти в Радар
            </h1>
            <p className="mt-3 max-w-md text-[0.92rem] leading-relaxed text-muted">
              Сохраняйте поиски, следите за новыми подходящими объявлениями и получайте уведомления.
              Поиск и анализ доступны и без входа.
            </p>

            <LoginForm />
          </div>

          <aside className="relative border-t border-border bg-surface-muted/50 p-6 sm:p-9 lg:border-l lg:border-t-0 lg:p-10">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -right-20 -top-20 h-56 w-56 rounded-full bg-radar opacity-60"
            />

            <div className="relative">
              <h2 className="font-display text-sm font-semibold tracking-tight">Как это устроено</h2>
              <ul className="mt-5 space-y-4">
                {benefits.map((benefit) => {
                  const Icon = benefit.icon;
                  return (
                    <li key={benefit.title} className="flex gap-3">
                      <span
                        aria-hidden="true"
                        className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-border bg-surface text-accent-strong shadow-sm"
                      >
                        <Icon className="h-4 w-4" strokeWidth={1.9} />
                      </span>
                      <div>
                        <p className="text-[0.84rem] font-semibold">{benefit.title}</p>
                        <p className="mt-0.5 text-[0.76rem] leading-relaxed text-muted">{benefit.description}</p>
                      </div>
                    </li>
                  );
                })}
              </ul>

              {demo ? (
                <div className="mt-6 rounded-2xl border border-accent/25 bg-accent-soft/70 p-4">
                  <p className="flex items-center gap-1.5 text-[0.72rem] font-semibold text-accent-strong">
                    <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                    Демо-режим
                  </p>
                  <p className="mt-1.5 text-[0.74rem] leading-relaxed text-muted">
                    Письмо не отправляется: после запроса код появится прямо на этой странице. Так можно
                    пройти вход без реальной почты.
                  </p>
                </div>
              ) : (
                <div className="mt-6 rounded-2xl border border-border bg-surface/75 p-4">
                  <p className="flex items-center gap-1.5 text-[0.72rem] font-semibold text-foreground">
                    <Mail className="h-3.5 w-3.5 text-accent-strong" aria-hidden="true" />
                    Письмо с кодом
                  </p>
                  <p className="mt-1.5 text-[0.74rem] leading-relaxed text-muted">
                    Код отправляет почтовый провайдер сервиса и действует 10 минут. Если письма нет,
                    проверьте папку «Спам» или запросите новый код.
                  </p>
                </div>
              )}

              <div className="mt-6 border-t border-border pt-5">
                <p className="text-[0.78rem] leading-relaxed text-muted">
                  Нужен только поиск? Он работает без аккаунта — сохранение и уведомления появятся после
                  входа.
                </p>
                <Link
                  href="/search"
                  className="mt-3 inline-flex min-h-11 items-center gap-1.5 text-[0.8rem] font-semibold text-accent-strong underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
                >
                  <Search className="h-4 w-4" aria-hidden="true" />
                  Перейти к поиску
                  <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
              </div>
            </div>
          </aside>
        </div>
      </div>
    </section>
  );
}
