import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, Search } from "lucide-react";

import { buttonClasses } from "@/components/ui/button";
import { RadarMark } from "@/components/layout/logo";

export const metadata: Metadata = {
  title: "Страница не найдена",
  description: "Такой страницы нет. Вернитесь на главную или начните поиск объявлений.",
};

export default function NotFound() {
  return (
    <section className="relative overflow-hidden">
      <div aria-hidden="true" className="absolute inset-0 -z-20 bg-mesh opacity-60" />
      <div aria-hidden="true" className="absolute inset-0 -z-10 bg-grid opacity-40 mask-fade-b" />

      <div className="container-page flex flex-col items-center py-20 text-center sm:py-28">
        <div className="relative">
          <div
            aria-hidden="true"
            className="absolute left-1/2 top-1/2 h-64 w-64 -translate-x-1/2 -translate-y-1/2 rounded-full bg-radar opacity-80 [--radar-x:50%] [--radar-y:50%]"
          />
          <div className="relative flex h-20 w-20 items-center justify-center rounded-[1.4rem] border border-border bg-surface shadow-lift">
            <RadarMark className="h-11 w-11" />
          </div>
        </div>

        <p aria-hidden="true" className="mt-8 font-display text-[0.72rem] font-bold uppercase tracking-[0.4em] text-accent-strong">
          404
        </p>
        <h1 className="mt-3 font-display text-[2rem] font-bold tracking-[-0.035em] sm:text-[2.6rem]">
          Сигнал потерян
        </h1>
        <p className="mt-3 max-w-md text-[0.95rem] leading-relaxed text-muted">
          Такой страницы нет или она переехала. Попробуйте начать с поиска — Радар подскажет, что
          происходит с объявлениями.
        </p>

        <div className="mt-7 flex flex-wrap items-center justify-center gap-2.5">
          <Link href="/search" className={buttonClasses({ size: "md" })}>
            <Search className="h-4 w-4" aria-hidden="true" />
            Начать поиск
          </Link>
          <Link href="/" className={buttonClasses({ variant: "secondary", size: "md" })}>
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            На главную
          </Link>
        </div>
      </div>
    </section>
  );
}
