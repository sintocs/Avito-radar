import type { CSSProperties } from "react";
import { Info } from "lucide-react";

import { isDemoMode } from "@/server/config";

import { SearchForm } from "./search-form";

export function FinalCta() {
  const demo = isDemoMode();

  return (
    <section aria-labelledby="cta-title" className="container-page pb-16 pt-16 sm:pb-24 sm:pt-20">
      <div className="relative overflow-hidden rounded-[2rem] bg-[#0B1017] px-6 py-10 text-white shadow-lift sm:px-10 sm:py-14 lg:px-14">
        <div aria-hidden="true" className="absolute inset-0 bg-ink opacity-90" />
        <div
          aria-hidden="true"
          style={{ "--radar-x": "86%", "--radar-y": "30%" } as CSSProperties}
          className="absolute inset-0 bg-radar opacity-60"
        />
        <div aria-hidden="true" className="absolute inset-0 opacity-[0.06] [--foreground:255_255_255] bg-grid" />

        <svg
          aria-hidden="true"
          viewBox="0 0 420 420"
          className="pointer-events-none absolute -right-10 top-1/2 hidden h-[27rem] w-[27rem] -translate-y-1/2 opacity-80 lg:block"
        >
          <circle cx="210" cy="210" r="190" fill="none" stroke="white" strokeOpacity="0.07" />
          <circle cx="210" cy="210" r="140" fill="none" stroke="white" strokeOpacity="0.09" />
          <circle cx="210" cy="210" r="90" fill="none" stroke="white" strokeOpacity="0.11" />
          <circle cx="210" cy="210" r="40" fill="none" stroke="white" strokeOpacity="0.14" />
          <path d="M210 210 L210 20" stroke="white" strokeOpacity="0.12" />
          <path d="M210 210 L382 155" stroke="white" strokeOpacity="0.08" />
          <circle cx="210" cy="210" r="4" fill="#19B8B0" />
          <circle cx="210" cy="210" r="10" fill="#19B8B0" fillOpacity="0.15" />
          <circle cx="285" cy="125" r="4.5" fill="#8B7DFF" />
          <circle cx="285" cy="125" r="11" fill="#8B7DFF" fillOpacity="0.16" />
          <circle cx="150" cy="270" r="3.5" fill="#4ADE80" />
          <circle cx="150" cy="270" r="9" fill="#4ADE80" fillOpacity="0.14" />
          <circle cx="315" cy="255" r="3" fill="white" fillOpacity="0.5" />
        </svg>

        <div className="relative max-w-xl">
          <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/[0.06] px-3 py-1 text-[0.7rem] font-medium text-white/70">
            <span aria-hidden="true" className="h-1.5 w-1.5 animate-pulse-soft rounded-full bg-signal" />
            Готово к запросу
          </span>
          <h2
            id="cta-title"
            className="mt-5 font-display text-[2rem] font-bold leading-[1.08] tracking-[-0.035em] text-white sm:text-[2.6rem]"
          >
            Опишите, что ищете. Остальное Радар объяснит.
          </h2>
          <p className="mt-4 max-w-lg text-[0.9rem] leading-relaxed text-white/60">
            Один запрос — и вы видите не просто список, а аргументы за и против каждого предложения.
          </p>

          <div className="mt-7">
            <SearchForm id="cta-search" tone="dark" showChips={false} showHint={false} placeholder="Например: MacBook" />
          </div>

          <p className="mt-5 flex items-start gap-2 text-[0.68rem] leading-relaxed text-white/60">
            <Info className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            {demo
              ? "Демо-версия с ограниченным каталогом. Оценки информационные и не гарантируют безопасность сделки."
              : "Оценки информационные и не гарантируют безопасность сделки."}{" "}
            Для поиска регистрация не нужна.
          </p>
        </div>
      </div>
    </section>
  );
}
