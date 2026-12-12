import Image from "next/image";
import Link from "next/link";
import {
  Check,
  Copy,
  FileWarning,
  ImageIcon,
  Sparkles,
  Target,
  TriangleAlert,
} from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { scoreTone } from "@/components/ui/tone";
import type { ListingWithAnalysis } from "@/lib/types";
import { cn } from "@/lib/utils";

export interface DescriptionSectionProps {
  item: ListingWithAnalysis;
  query?: string;
}

/** Описание, характеристики, релевантность и текстовые сигналы. */
export function DescriptionSection({ item, query }: DescriptionSectionProps) {
  const { listing, analysis } = item;
  const quality = analysis.descriptionQuality;
  const duplicate = quality.duplicateOf;
  const suspicious = quality.suspiciousPhrases ?? [];

  return (
    <Card className="p-5 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="font-display text-base font-semibold tracking-tight">Описание объявления</h2>
        <Badge tone="neutral" size="sm">
          {quality.wordCount} слов
        </Badge>
      </div>

      {query ? (
        <div className="mt-4 rounded-2xl border border-accent/20 bg-accent-soft/45 p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="flex items-center gap-1.5 text-[0.78rem] font-semibold text-accent-strong">
              <Target className="h-3.5 w-3.5" aria-hidden="true" />
              Соответствие запросу
            </p>
            <Badge tone={scoreTone(analysis.relevance.score)} size="sm">
              {analysis.relevance.score} / 100
            </Badge>
          </div>
          <p className="mt-2 text-[0.76rem] leading-relaxed text-foreground/80">{analysis.relevance.explanation}</p>
          <div className="mt-2.5 flex flex-wrap gap-1.5">
            {analysis.relevance.titleMatch ? (
              <span className="inline-flex items-center gap-1 rounded-full border border-success/25 bg-success-soft/60 px-2 py-0.5 text-[0.65rem] text-success">
                <Check className="h-3 w-3" strokeWidth={3} aria-hidden="true" />
                Заголовок совпадает
              </span>
            ) : null}
            {analysis.relevance.matchedTerms.slice(0, 8).map((term) => (
              <span
                key={`matched-${term}`}
                className="rounded-full border border-success/20 bg-success-soft/40 px-2 py-0.5 text-[0.65rem] text-success"
              >
                {term}
              </span>
            ))}
            {analysis.relevance.missingTerms.slice(0, 8).map((term) => (
              <span
                key={`missing-${term}`}
                className="rounded-full border border-warning/25 bg-warning-soft/50 px-2 py-0.5 text-[0.65rem] text-warning"
              >
                нет: {term}
              </span>
            ))}
          </div>
        </div>
      ) : null}

      <p className="mt-4 whitespace-pre-line break-words text-[0.9rem] leading-relaxed text-foreground/85">
        {listing.description}
      </p>

      {listing.characteristics.length > 0 ? (
        <div className="mt-5">
          <h3 className="text-[0.72rem] font-semibold uppercase tracking-[0.12em] text-muted">Характеристики</h3>
          <dl className="mt-2.5 grid gap-x-6 sm:grid-cols-2">
            {listing.characteristics.map((characteristic) => (
              <div
                key={`${characteristic.label}-${characteristic.value}`}
                className="flex items-baseline justify-between gap-3 border-b border-border/70 py-2 text-sm last:border-b-0"
              >
                <dt className="text-muted">{characteristic.label}</dt>
                <dd className="text-right font-medium text-foreground/90">{characteristic.value}</dd>
              </div>
            ))}
          </dl>
        </div>
      ) : null}

      <div className="mt-5 space-y-2.5">
        {duplicate ? (
          <div className="rounded-2xl border border-warning/30 bg-warning-soft/50 p-4">
            <div className="flex items-start gap-2.5">
              <Copy className="mt-0.5 h-4 w-4 shrink-0 text-warning" aria-hidden="true" />
              <div>
                <p className="text-[0.78rem] font-semibold text-warning">Описание скопировано</p>
                <p className="mt-1 text-[0.75rem] leading-relaxed text-foreground/80">
                  Текст совпадает с{" "}
                  <Link
                    href={`/listing/${duplicate.listingId}${query ? `?q=${encodeURIComponent(query)}` : ""}`}
                    className="font-medium text-accent-strong underline-offset-4 hover:underline"
                  >
                    «{duplicate.title}»
                  </Link>{" "}
                  на {duplicate.similarityPercent}%. Это повод сравнить объявления и продавцов.
                </p>
              </div>
            </div>
          </div>
        ) : null}

        {suspicious.length > 0 ? (
          <div className="rounded-2xl border border-danger/25 bg-danger-soft/45 p-4">
            <div className="flex items-start gap-2.5">
              <TriangleAlert className="mt-0.5 h-4 w-4 shrink-0 text-danger" aria-hidden="true" />
              <div>
                <p className="text-[0.78rem] font-semibold text-danger">Подозрительные формулировки</p>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {suspicious.map((phrase) => (
                    <span
                      key={phrase}
                      className="rounded-full border border-danger/25 bg-surface px-2 py-0.5 text-[0.65rem] font-medium text-danger"
                    >
                      {phrase}
                    </span>
                  ))}
                </div>
                <p className="mt-2 text-[0.72rem] leading-relaxed text-foreground/75">
                  Такие фразы не доказывают обман, но повышают риск. Не переводите предоплату без проверки.
                </p>
              </div>
            </div>
          </div>
        ) : null}

        {quality.missingSpecs.length > 0 ? (
          <div className="rounded-2xl border border-border bg-surface-muted/45 p-4">
            <div className="flex items-start gap-2.5">
              <FileWarning className="mt-0.5 h-4 w-4 shrink-0 text-muted" aria-hidden="true" />
              <div>
                <p className="text-[0.78rem] font-semibold text-foreground">Не хватает характеристик</p>
                <p className="mt-1 text-[0.72rem] leading-relaxed text-muted">
                  В описании нет: {quality.missingSpecs.join(", ")}. Запросите эти детали у продавца.
                </p>
              </div>
            </div>
          </div>
        ) : null}

        {!duplicate && suspicious.length === 0 && quality.missingSpecs.length === 0 ? (
          <div className="flex items-start gap-2.5 rounded-2xl border border-success/25 bg-success-soft/40 p-3.5">
            <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-success" aria-hidden="true" />
            <p className="text-[0.75rem] leading-relaxed text-foreground/80">
              В описании нет очевидных текстовых сигналов риска, обязательные характеристики указаны.
            </p>
          </div>
        ) : null}
      </div>
    </Card>
  );
}

export interface PhotosSectionProps {
  item: ListingWithAnalysis;
}

/** Анализ фото и превью снимков. */
export function PhotosSection({ item }: PhotosSectionProps) {
  const { listing, analysis } = item;
  const photos = analysis.photos;
  const tone = photos.mismatch || photos.count === 0 ? "danger" : scoreTone(photos.score);

  return (
    <Card className="p-5 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="flex items-center gap-2 font-display text-base font-semibold tracking-tight">
          <ImageIcon className="h-4 w-4 text-accent" aria-hidden="true" />
          Фотографии
        </h2>
        <div className="flex items-center gap-2">
          <Badge tone="neutral" size="sm">
            {photos.count} фото
          </Badge>
          <Badge tone={tone} size="sm">
            Оценка {photos.score} / 100
          </Badge>
        </div>
      </div>

      <p className="mt-2 text-[0.82rem] leading-relaxed text-muted">{photos.explanation}</p>

      {listing.images.length > 0 ? (
        <div className="mt-4 flex gap-2 overflow-x-auto pb-1">
          {listing.images.slice(0, 6).map((image, index) => (
            <div
              key={`${image}-${index}`}
              className="relative h-20 w-28 shrink-0 overflow-hidden rounded-xl border border-border bg-surface-muted"
            >
              <Image
                src={image}
                alt={`${listing.title} — фото ${index + 1}`}
                fill
                sizes="112px"
                className="object-cover"
              />
            </div>
          ))}
        </div>
      ) : (
        <div className="mt-4 rounded-2xl border border-border bg-surface-muted/45 p-4 text-[0.78rem] text-muted">
          Снимков нет — попросите продавца показать товар и дефекты на фото или видео.
        </div>
      )}

      {photos.notes.length > 0 ? (
        <ul className="mt-3 space-y-1.5">
          {photos.notes.map((note) => (
            <li key={note} className="flex items-start gap-2 text-[0.73rem] leading-relaxed text-muted">
              <span
                aria-hidden="true"
                className={cn("mt-1.5 h-1 w-1 shrink-0 rounded-full", photos.mismatch ? "bg-danger" : "bg-accent/70")}
              />
              {note}
            </li>
          ))}
        </ul>
      ) : null}

      {photos.mismatch ? (
        <div className="mt-3 flex items-start gap-2 rounded-xl border border-danger/25 bg-danger-soft/50 p-3 text-danger">
          <TriangleAlert className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <p className="text-[0.74rem] leading-relaxed">
            Содержимое фото не совпадает с заявленной категорией. Проверьте, что на снимках именно этот товар.
          </p>
        </div>
      ) : null}
    </Card>
  );
}
