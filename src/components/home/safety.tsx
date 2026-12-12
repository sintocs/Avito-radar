import Link from "next/link";
import { ArrowUpRight, ShieldCheck } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { buttonClasses } from "@/components/ui/button";
import { DISCLAIMER_FULL } from "@/lib/constants";

export function Safety() {
  return (
    <section id="safety" aria-labelledby="safety-title" className="scroll-mt-24 border-t border-border bg-surface/40">
      <div className="container-page py-16 sm:py-24">
        <div className="relative overflow-hidden rounded-[2rem] border border-border bg-surface p-6 shadow-card sm:p-10">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-24 -top-32 h-[26rem] w-[26rem] rounded-full bg-radar opacity-50"
          />
          <div className="relative grid gap-10 lg:grid-cols-[0.85fr_1.15fr] lg:gap-14">
            <div>
              <Badge tone="accent" icon={<ShieldCheck />}>
                Безопасность
              </Badge>
              <h2
                id="safety-title"
                className="mt-4 font-display text-[1.8rem] font-bold leading-[1.14] tracking-[-0.03em] sm:text-[2.2rem]"
              >
                Оценка помогает, но не заменяет здравый смысл
              </h2>
              <p className="mt-4 text-[0.92rem] leading-relaxed text-muted">
                Радар — навигатор по объявлениям, а не гарант сделки. Мы показываем сигналы, чтобы вы
                задали продавцу правильные вопросы и не переводили предоплату вслепую.
              </p>

              <div className="mt-6 flex flex-wrap gap-2.5">
                <Link href="/search" className={buttonClasses({ size: "sm" })}>
                  Открыть поиск
                  <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                </Link>
                <Link
                  href="/#reviews"
                  className={buttonClasses({ variant: "secondary", size: "sm" })}
                >
                  Как мы считаем риск
                </Link>
              </div>

              <p className="mt-6 max-w-sm text-[0.72rem] leading-relaxed text-muted">
                Никогда не отправляйте предоплату по просьбе незнакомого продавца и проверяйте товар
                при встрече.
              </p>
            </div>

            <div
              id="disclaimer"
              className="flex h-full scroll-mt-24 flex-col rounded-2xl border border-border bg-surface-muted/60 p-5 sm:p-6"
            >
              <h3 className="font-display text-sm font-semibold tracking-tight">Дисклеймер</h3>
              <ol className="mt-4 space-y-3.5">
                {DISCLAIMER_FULL.map((item, index) => (
                  <li key={item} className="flex gap-3">
                    <span
                      aria-hidden="true"
                      className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border border-border bg-surface text-[0.6rem] font-semibold tabular-nums text-muted"
                    >
                      {index + 1}
                    </span>
                    <p className="text-[0.78rem] leading-relaxed text-foreground/80">{item}</p>
                  </li>
                ))}
              </ol>
              <div className="mt-5 flex flex-wrap items-center justify-between gap-2 border-t border-border/80 pt-4 text-[0.68rem] text-muted sm:mt-auto">
                <span>Оценки обновляются автоматически при каждом запросе</span>
                <Link
                  href="/#reviews"
                  className="inline-flex min-h-11 items-center font-semibold text-accent-strong underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
                >
                  О методике
                </Link>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
