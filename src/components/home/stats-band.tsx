import { Badge } from "@/components/ui/badge";
import { formatNumber } from "@/lib/utils";

export interface CatalogStats {
  listings: number;
  sellers: number;
  reviews: number;
  cities: number;
  demo: boolean;
}

export interface StatsBandProps {
  meta: CatalogStats;
}

/** Фактические метрики текущего каталога, а не выдуманный масштаб. */
export function StatsBand({ meta }: StatsBandProps) {
  const stats = [
    {
      value: meta.listings,
      label: meta.demo ? "объявлений в демо-каталоге" : "объявлений в каталоге",
      note: "доступно для поиска",
    },
    { value: meta.sellers, label: "продавцов с историей", note: "профили и отзывы" },
    { value: meta.reviews, label: "отзывов проанализировано", note: "сигналы накрутки" },
    { value: meta.cities, label: "городов в выборке", note: "в текущем каталоге" },
  ];

  return (
    <section aria-labelledby="stats-title" className="border-y border-border bg-surface/50">
      <div className="container-page py-9 sm:py-11">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 id="stats-title" className="eyebrow">
            Радар в цифрах
          </h2>
          <Badge tone="neutral" dot size="sm">
            {meta.demo ? "Демо-данные" : "Данные каталога"}
          </Badge>
        </div>

        <dl className="mt-7 grid grid-cols-2 gap-x-6 gap-y-8 md:grid-cols-4 md:gap-x-0">
          {stats.map((stat, index) => (
            <div
              key={stat.label}
              className={
                index === 0
                  ? "md:pr-6"
                  : "md:border-l md:border-border md:pl-6 md:pr-6 md:last:pr-0"
              }
            >
              <dt className="text-xs leading-relaxed text-muted">{stat.label}</dt>
              <dd className="mt-1.5">
                <span className="block font-display text-[1.85rem] font-bold leading-none tracking-[-0.04em] tabular-nums text-tabular sm:text-[2.2rem]">
                  {formatNumber(stat.value)}
                </span>
                <span className="mt-2 block text-[0.68rem] font-medium uppercase tracking-[0.12em] text-muted">
                  {stat.note}
                </span>
              </dd>
            </div>
          ))}
        </dl>

        <p className="mt-6 text-[0.68rem] leading-relaxed text-muted">
          {meta.demo
            ? "Цифры демонстрационные: сервис работает на ограниченном наборе данных и не отражает реальный объём Avito."
            : "Показатели рассчитаны по текущему каталогу сервиса."}
        </p>
      </div>
    </section>
  );
}
