import { TrendingUp } from "lucide-react";

import { Card } from "@/components/ui/card";
import type { RatingHistoryPoint } from "@/lib/types";
import { cn } from "@/lib/utils";

const monthFormatter = new Intl.DateTimeFormat("ru-RU", { month: "short" });

function monthLabel(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  return monthFormatter.format(date).replace(".", "");
}

function ratingLabel(value: number): string {
  return value.toFixed(1).replace(".", ",");
}

interface Point {
  x: number;
  y: number;
  rating: number;
  reviews: number;
  label: string;
  period: string;
}

function smoothPath(points: Point[]): string {
  if (points.length === 0) return "";
  if (points.length === 1) return `M ${points[0].x} ${points[0].y}`;
  let path = `M ${points[0].x} ${points[0].y}`;
  for (let index = 1; index < points.length; index += 1) {
    const previous = points[index - 1];
    const current = points[index];
    const middle = (previous.x + current.x) / 2;
    path += ` C ${middle} ${previous.y}, ${middle} ${current.y}, ${current.x} ${current.y}`;
  }
  return path;
}

export interface RatingHistoryChartProps {
  history: RatingHistoryPoint[];
  sellerName: string;
  className?: string;
}

/** График рейтинга и накопленных отзывов без внешних библиотек. */
export function RatingHistoryChart({ history, sellerName, className }: RatingHistoryChartProps) {
  const sorted = [...history].sort(
    (a, b) => new Date(a.period).getTime() - new Date(b.period).getTime(),
  );

  if (sorted.length < 2) {
    return (
      <Card className={cn("p-5 sm:p-6", className)}>
        <h2 className="font-display text-base font-semibold tracking-tight">История рейтинга</h2>
        <p className="mt-2 text-sm text-muted">Недостаточно данных, чтобы построить график.</p>
      </Card>
    );
  }

  const width = 720;
  const height = 280;
  const left = 56;
  const right = 24;
  const top = 22;
  const plotBottom = 176;
  const barsTop = 194;
  const barsHeight = 30;
  const labelsY = 244;
  const innerWidth = width - left - right;
  const innerHeight = plotBottom - top;

  const ratings = sorted.map((point) => point.rating);
  const counts = sorted.map((point) => point.reviewsCount);
  const minRating = Math.min(...ratings);
  const maxRating = Math.max(...ratings);
  let yMin = Math.max(0, Math.floor((minRating - 0.2) * 2) / 2);
  const yMax = Math.min(5, Math.ceil((maxRating + 0.2) * 2) / 2);
  if (yMax - yMin < 0.8) yMin = Math.max(0, Math.round((yMax - 1) * 2) / 2);
  const yRange = yMax - yMin || 1;
  const maxReviews = Math.max(...counts, 1);
  const countScale = Math.max(1, maxReviews);
  const step = sorted.length > 1 ? innerWidth / (sorted.length - 1) : 0;

  const points: Point[] = sorted.map((point, index) => ({
    x: left + index * step,
    y: top + innerHeight - ((point.rating - yMin) / yRange) * innerHeight,
    rating: point.rating,
    reviews: point.reviewsCount,
    label: monthLabel(point.period),
    period: point.period,
  }));

  const path = smoothPath(points);
  const areaPath = `${path} L ${points[points.length - 1].x} ${plotBottom} L ${points[0].x} ${plotBottom} Z`;
  const ticks = Array.from({ length: 4 }, (_, index) => yMin + (yRange * index) / 3);
  const first = sorted[0];
  const last = sorted[sorted.length - 1];
  const change = Math.round((last.rating - first.rating) * 10) / 10;
  const summary =
    change > 0
      ? `Рейтинг вырос с ${ratingLabel(first.rating)} до ${ratingLabel(last.rating)} за ${sorted.length} периодов, всего ${last.reviewsCount} отзывов.`
      : change < 0
        ? `Рейтинг снизился с ${ratingLabel(first.rating)} до ${ratingLabel(last.rating)}, всего ${last.reviewsCount} отзывов.`
        : `Рейтинг стабилен на уровне ${ratingLabel(last.rating)}, всего ${last.reviewsCount} отзывов.`;

  return (
    <Card className={cn("p-5 sm:p-6", className)}>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="font-display text-base font-semibold tracking-tight">История рейтинга</h2>
          <p className="mt-1 text-xs leading-relaxed text-muted">{summary}</p>
        </div>
        <div className="flex items-center gap-3 text-[0.68rem] text-muted">
          <span className="inline-flex items-center gap-1.5">
            <span aria-hidden="true" className="h-0.5 w-4 rounded-full bg-accent" />
            Рейтинг
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span aria-hidden="true" className="h-2 w-2 rounded-sm bg-accent/35" />
            Отзывы
          </span>
        </div>
      </div>

      <figure className="mt-3">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="h-auto w-full"
          role="img"
          aria-label={`История рейтинга продавца ${sellerName}. ${summary}`}
        >
          <defs>
            <linearGradient id="rating-area" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="rgb(var(--accent))" stopOpacity="0.22" />
              <stop offset="1" stopColor="rgb(var(--accent))" stopOpacity="0.02" />
            </linearGradient>
          </defs>

          {ticks.map((tick) => {
            const y = top + innerHeight - ((tick - yMin) / yRange) * innerHeight;
            return (
              <g key={tick}>
                <line
                  x1={left}
                  x2={width - right}
                  y1={y}
                  y2={y}
                  className="stroke-border"
                  strokeWidth="1"
                  strokeDasharray="3 5"
                />
                <text
                  x={left - 8}
                  y={y + 4}
                  textAnchor="end"
                  className="fill-muted text-[24px] sm:text-[12px] md:text-[11px] lg:text-[9px] xl:text-[8px]"
                >
                  {ratingLabel(tick)}
                </text>
              </g>
            );
          })}

          <line
            x1={left}
            x2={width - right}
            y1={barsTop + barsHeight}
            y2={barsTop + barsHeight}
            className="stroke-border"
            strokeWidth="1"
          />

          <path d={areaPath} fill="url(#rating-area)" />
          <path
            d={path}
            fill="none"
            className="stroke-accent"
            strokeWidth="4"
            strokeLinecap="round"
            strokeLinejoin="round"
          />

          {points.map((point, index) => {
            const barHeight = Math.max(3, (point.reviews / countScale) * barsHeight);
            return (
              <g key={point.period}>
                <rect
                  x={point.x - 9}
                  y={barsTop + barsHeight - barHeight}
                  width="18"
                  height={barHeight}
                  rx="4"
                  className={index === points.length - 1 ? "fill-accent/60" : "fill-accent/25"}
                />
                <circle cx={point.x} cy={point.y} r="6" className="fill-accent stroke-surface" strokeWidth="3" />
                <text
                  x={point.x}
                  y={labelsY}
                  textAnchor="middle"
                  className="fill-muted text-[24px] sm:text-[12px] md:text-[11px] lg:text-[9px] xl:text-[8px]"
                >
                  {point.label}
                </text>
              </g>
            );
          })}

        </svg>
      </figure>

      <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-[0.68rem] text-muted">
        <span className="inline-flex items-center gap-1.5">
          <TrendingUp className="h-3.5 w-3.5 text-accent" aria-hidden="true" />
          {change === 0 ? "Без изменений" : change > 0 ? `+${ratingLabel(change)} за период` : `${ratingLabel(change)} за период`}
        </span>
        <span>
          {ratingLabel(first.rating)} → {ratingLabel(last.rating)}
        </span>
        <span>отзывов: {last.reviewsCount}</span>
      </div>

      <table className="sr-only">
        <caption>История рейтинга и отзывов продавца {sellerName}</caption>
        <thead>
          <tr>
            <th scope="col">Период</th>
            <th scope="col">Рейтинг</th>
            <th scope="col">Отзывов</th>
          </tr>
        </thead>
        <tbody>
          {sorted.map((point) => (
            <tr key={point.period}>
              <td>{point.period.slice(0, 7)}</td>
              <td>{ratingLabel(point.rating)}</td>
              <td>{point.reviewsCount}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </Card>
  );
}
