import Link from "next/link";
import type { LucideIcon } from "lucide-react";
import { ArrowRight, Gauge, MessageSquareText, Radar, ShieldCheck } from "lucide-react";

import { buttonClasses } from "@/components/ui/button";
import { Card } from "@/components/ui/card";

import { SectionHeading } from "./section-heading";

const steps: Array<{ icon: LucideIcon; title: string; description: string }> = [
  {
    icon: MessageSquareText,
    title: "Опишите запрос",
    description:
      "«iPhone 13 до 45 000 ₽ в Москве» — Радар сам разберёт модель, цену, город и категорию. Без сложных фильтров.",
  },
  {
    icon: Radar,
    title: "Соберите объявления",
    description:
      "Приводим выдачу к единому виду, убираем дубли и сравниваем предложения по шести факторам.",
  },
  {
    icon: ShieldCheck,
    title: "Проверьте продавца",
    description:
      "Смотрим возраст аккаунта, активность, сделки и отзывы. Ищем статистические сигналы накрутки.",
  },
  {
    icon: Gauge,
    title: "Получите балл",
    description:
      "Показываем итоговую оценку, вклад каждого фактора и предупреждения — без «чёрного ящика».",
  },
];

export function HowItWorks() {
  return (
    <section id="how" aria-labelledby="how-title" className="scroll-mt-24">
      <div className="container-page py-16 sm:py-24">
        <SectionHeading
          id="how-title"
          eyebrow="Процесс"
          title="От запроса до объяснимого балла"
          description="Четыре шага, которые превращают поток объявлений в понятное решение. Каждый вывод можно раскрыть и проверить."
          action={
            <Link href="/search" className={buttonClasses({ variant: "secondary", size: "sm" })}>
              Попробовать поиск
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          }
        />

        <ol className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {steps.map((step, index) => {
            const Icon = step.icon;
            return (
              <li key={step.title} className="h-full">
                <Card className="group relative h-full overflow-hidden p-5 transition-[border-color,box-shadow,transform] duration-200 hover:-translate-y-0.5 hover:border-accent/35 hover:shadow-lift sm:p-6">
                  <div className="flex items-start justify-between">
                    <span
                      aria-hidden="true"
                      className="flex h-11 w-11 items-center justify-center rounded-2xl border border-accent/15 bg-accent-soft text-accent-strong"
                    >
                      <Icon className="h-5 w-5" strokeWidth={1.8} />
                    </span>
                    <span
                      aria-hidden="true"
                      className="flex h-7 min-w-7 items-center justify-center rounded-full border border-border bg-surface-muted px-1.5 font-display text-[0.7rem] font-bold tabular-nums leading-none text-muted"
                    >
                      {String(index + 1).padStart(2, "0")}
                    </span>
                  </div>
                  <h3 className="mt-5 font-display text-[1.05rem] font-semibold tracking-tight">{step.title}</h3>
                  <p className="mt-2 text-[0.83rem] leading-relaxed text-muted">{step.description}</p>
                </Card>
              </li>
            );
          })}
        </ol>
      </div>
    </section>
  );
}
