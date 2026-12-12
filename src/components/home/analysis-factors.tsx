import type { LucideIcon } from "lucide-react";
import { Check, FileText, Images, MessagesSquare, Target, UserCheck, Wallet } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";

import { SectionHeading } from "./section-heading";

const factors: Array<{
  icon: LucideIcon;
  title: string;
  description: string;
  checks: [string, string];
  weight?: number;
  separate?: boolean;
}> = [
  {
    icon: Target,
    title: "Соответствие запросу",
    description:
      "Проверяем, что объявление действительно про то, что вы ищете. Несовпадения показываем отдельно, а не прячем.",
    checks: ["Модель, память, цвет и комплектация", "Город и район из запроса"],
    weight: 30,
  },
  {
    icon: Wallet,
    title: "Цена и рынок",
    description:
      "Сравниваем с медианой похожих предложений и объясняем отклонение — без ложных «рыночных» обещаний.",
    checks: ["Медиана и размер выборки", "Насколько цена ниже или выше рынка"],
    weight: 20,
  },
  {
    icon: FileText,
    title: "Описание",
    description:
      "Оцениваем конкретику: характеристики, состояние, дефекты. Ищем дубли и противоречия с фотографиями.",
    checks: ["Есть ли ключевые характеристики", "Нет ли копипаста и расхождений"],
    weight: 10,
  },
  {
    icon: Images,
    title: "Фотографии",
    description:
      "Смотрим количество, качество и повторы снимков. Отмечаем, если фото не соответствует заявленному товару.",
    checks: ["Количество и разнообразие ракурсов", "Признаки чужих или стоковых фото"],
    weight: 10,
  },
  {
    icon: UserCheck,
    title: "Продавец",
    description:
      "Собираем историю профиля: как долго на площадке, сколько сделок, как быстро отвечает и что говорят покупатели.",
    checks: ["Возраст аккаунта и активность", "Закрытые сделки, рейтинг, ответы"],
    weight: 25,
  },
  {
    icon: MessagesSquare,
    title: "Отзывы и накрутка",
    description:
      "Отдельный вероятностный анализ: ищем аномальные всплески, шаблонные тексты и слабые аккаунты авторов.",
    checks: ["Статистические сигналы накрутки", "Противоречия между оценкой и текстом"],
    separate: true,
  },
];

export function AnalysisFactors() {
  return (
    <section id="analysis" aria-labelledby="analysis-title" className="scroll-mt-24 border-y border-border bg-surface/40">
      <div className="container-page py-16 sm:py-24">
        <SectionHeading
          id="analysis-title"
          eyebrow="Что анализируем"
          title="Шесть факторов, из которых складывается доверие"
          description="Пять факторов входят в балл объявления, шестой — риск накрутки отзывов — считается отдельным индексом. Плюс свежесть публикации добавляет 5% к итоговой оценке."
          action={
            <Badge tone="neutral" size="sm" icon={<span className="font-semibold">+</span>}>
              Прозрачные веса
            </Badge>
          }
        />

        <ul className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {factors.map((factor) => {
            const Icon = factor.icon;
            return (
              <li key={factor.title} className="h-full">
                <Card className="group flex h-full flex-col p-5 transition-[border-color,box-shadow,transform] duration-200 hover:-translate-y-0.5 hover:border-accent/30 hover:shadow-lift sm:p-6">
                  <div className="flex items-start justify-between gap-3">
                    <span
                      aria-hidden="true"
                      className="flex h-11 w-11 items-center justify-center rounded-2xl border border-accent/15 bg-accent-soft text-accent-strong"
                    >
                      <Icon className="h-5 w-5" strokeWidth={1.8} />
                    </span>
                    {factor.weight !== undefined ? (
                      <span className="rounded-full border border-border bg-surface-muted px-2.5 py-1 text-[0.65rem] font-semibold tabular-nums text-muted">
                        вес {factor.weight}%
                      </span>
                    ) : factor.separate ? (
                      <Badge tone="neutral" size="sm">
                        отдельный индекс
                      </Badge>
                    ) : null}
                  </div>

                  <h3 className="mt-5 font-display text-[1.05rem] font-semibold tracking-tight">{factor.title}</h3>
                  <p className="mt-2 flex-1 text-[0.83rem] leading-relaxed text-muted">{factor.description}</p>

                  <ul className="mt-4 space-y-1.5 border-t border-border/80 pt-3.5">
                    {factor.checks.map((check) => (
                      <li key={check} className="flex items-start gap-2 text-[0.72rem] leading-relaxed text-foreground/80">
                        <Check className="mt-0.5 h-3 w-3 shrink-0 text-success" strokeWidth={3} aria-hidden="true" />
                        {check}
                      </li>
                    ))}
                  </ul>
                </Card>
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}
