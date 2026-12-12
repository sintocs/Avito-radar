import type { CSSProperties } from "react";
import { Check, Info } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { DISCLAIMER_SHORT } from "@/lib/constants";

import { AnalysisPreview } from "./analysis-preview";
import { SearchForm } from "./search-form";

const trustPoints = ["6 факторов с весами", "Проверка отзывов", "Объяснение каждого вывода"];

export function Hero() {
  return (
    <section className="relative overflow-hidden">
      <div aria-hidden="true" className="absolute inset-0 -z-20 bg-mesh" />
      <div aria-hidden="true" className="absolute inset-0 -z-10 bg-grid opacity-70 mask-fade-b" />
      <div
        aria-hidden="true"
        style={{ "--radar-x": "88%", "--radar-y": "10%" } as CSSProperties}
        className="absolute inset-x-0 top-0 -z-10 h-[38rem] bg-radar opacity-60"
      />
      <div aria-hidden="true" className="absolute -left-24 top-1/2 -z-10 h-64 w-64 rounded-full bg-signal/[0.07] blur-3xl" />

      <div className="container-page relative grid items-center gap-12 pb-16 pt-10 sm:pt-14 lg:grid-cols-[1.02fr_0.98fr] lg:gap-14 lg:pb-24 lg:pt-20">
        <div className="animate-fade-up">
          <Badge tone="accent" dot>
            Анализ объявлений и продавцов
          </Badge>

          <h1 className="mt-5 max-w-[39rem] font-display text-[2.35rem] font-bold leading-[1.06] tracking-[-0.04em] sm:text-5xl md:text-[3.4rem] xl:text-[4rem]">
            Поиск, который{" "}
            <span className="relative whitespace-nowrap text-accent-strong">
              объясняет
              <span
                aria-hidden="true"
                className="absolute -bottom-1 left-0.5 right-0.5 h-[3px] rounded-full bg-signal/75"
              />
            </span>
            , чему можно доверять.
          </h1>

          <p className="mt-6 max-w-xl text-[0.98rem] leading-relaxed text-muted sm:text-[1.05rem]">
            Опишите товар обычными словами — Радар найдёт объявления на Avito и соберёт их в понятный
            балл: цена, описание, фото, продавец и отзывы. С объяснением каждого вывода.
          </p>

          <div className="mt-7 sm:mt-8">
            <SearchForm id="hero-search" />
          </div>

          <ul className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-2">
            {trustPoints.map((point) => (
              <li key={point} className="flex items-center gap-1.5 text-xs font-medium text-muted">
                <span
                  aria-hidden="true"
                  className="flex h-4 w-4 items-center justify-center rounded-full bg-success-soft text-success"
                >
                  <Check className="h-2.5 w-2.5" strokeWidth={3} />
                </span>
                {point}
              </li>
            ))}
          </ul>

          <p className="mt-6 flex max-w-lg items-start gap-2 text-[0.68rem] leading-relaxed text-muted">
            <Info className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            {DISCLAIMER_SHORT}
          </p>
        </div>

        <div className="animate-fade-up animation-delay-200 lg:pl-2">
          <AnalysisPreview />
        </div>
      </div>
    </section>
  );
}
