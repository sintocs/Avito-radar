import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

/** Склеивает className с корректным разрешением конфликтов Tailwind. */
export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

const priceFormatter = new Intl.NumberFormat("ru-RU", {
  maximumFractionDigits: 0,
});

export function formatPrice(value: number): string {
  return `${priceFormatter.format(Math.round(value))} ₽`;
}

export function formatCompactNumber(value: number): string {
  return new Intl.NumberFormat("ru-RU", { notation: "compact", maximumFractionDigits: 1 }).format(value);
}

export function formatNumber(value: number): string {
  return new Intl.NumberFormat("ru-RU").format(value);
}

const dateFormatter = new Intl.DateTimeFormat("ru-RU", {
  day: "numeric",
  month: "long",
  year: "numeric",
});

const shortDateFormatter = new Intl.DateTimeFormat("ru-RU", {
  day: "numeric",
  month: "short",
});

export function formatDate(iso: string): string {
  return dateFormatter.format(new Date(iso));
}

export function formatShortDate(iso: string): string {
  return shortDateFormatter.format(new Date(iso));
}

/** Относительная дата публикации: «сегодня», «вчера», «3 дня назад», затем дата. */
export function formatPublishedAt(iso: string, now = new Date()): string {
  const date = new Date(iso);
  const diffMs = now.getTime() - date.getTime();
  const days = Math.floor(diffMs / 86_400_000);

  if (days <= 0) return "сегодня";
  if (days === 1) return "вчера";
  if (days < 7) return `${days} ${pluralize(days, ["день", "дня", "дней"])} назад`;
  if (days < 30) {
    const weeks = Math.floor(days / 7);
    return `${weeks} ${pluralize(weeks, ["неделю", "недели", "недель"])} назад`;
  }
  if (days < 365) {
    const months = Math.floor(days / 30);
    return `${months} ${pluralize(months, ["месяц", "месяца", "месяцев"])} назад`;
  }
  return formatDate(iso);
}

export function pluralize(count: number, forms: [string, string, string]): string {
  const abs = Math.abs(count) % 100;
  const last = abs % 10;
  if (abs > 10 && abs < 20) return forms[2];
  if (last > 1 && last < 5) return forms[1];
  if (last === 1) return forms[0];
  return forms[2];
}

export function reviewsLabel(count: number): string {
  return `${formatNumber(count)} ${pluralize(count, ["отзыв", "отзыва", "отзывов"])}`;
}

export function daysSince(iso: string, now = new Date()): number {
  return Math.max(0, Math.floor((now.getTime() - new Date(iso).getTime()) / 86_400_000));
}

export function formatAge(days: number): string {
  if (days < 31) return `${days} ${pluralize(days, ["день", "дня", "дней"])}`;
  const months = Math.floor(days / 30.44);
  if (months < 12) return `${months} ${pluralize(months, ["месяц", "месяца", "месяцев"])}`;
  const years = Math.floor(days / 365.25);
  const restMonths = Math.floor((days - years * 365.25) / 30.44);
  return restMonths > 0
    ? `${years} ${pluralize(years, ["год", "года", "лет"])} ${restMonths} мес.`
    : `${years} ${pluralize(years, ["год", "года", "лет"])}`;
}

export function getInitials(name: string): string {
  return name
    .replace(/[«»"]/g, "")
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");
}

export function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

export function percent(value: number, fractionDigits = 0): string {
  return `${value.toFixed(fractionDigits).replace(".", ",")}%`;
}
