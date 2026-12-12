"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowUpRight, Bookmark, Loader2, Trash2 } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button, buttonClasses } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { Switch } from "@/components/ui/switch";
import {
  CATEGORIES,
  CONDITIONS,
  DELIVERY_TYPES,
  PUBLISHED_WITHIN_OPTIONS,
  RADIUS_OPTIONS,
  SELLER_RATING_OPTIONS,
} from "@/lib/constants";
import { readApiError } from "@/lib/client-api";
import type { SavedSearch, SearchFilters } from "@/lib/types";
import { formatDate, formatNumber, formatPrice, pluralize } from "@/lib/utils";

function filterChips(filters: SearchFilters): string[] {
  const chips: string[] = [];
  if (filters.q.trim()) chips.push(`«${filters.q.trim()}»`);
  if (filters.minPrice !== undefined || filters.maxPrice !== undefined) {
    chips.push(
      filters.minPrice !== undefined && filters.maxPrice !== undefined
        ? `${formatPrice(filters.minPrice)} — ${formatPrice(filters.maxPrice)}`
        : filters.maxPrice !== undefined
          ? `до ${formatPrice(filters.maxPrice)}`
          : `от ${formatPrice(filters.minPrice ?? 0)}`,
    );
  }
  if (filters.city) {
    const radius = filters.radiusKm && filters.radiusKm > 0
      ? `, ${RADIUS_OPTIONS.find((item) => item.value === filters.radiusKm)?.label.toLowerCase() ?? `${filters.radiusKm} км`}`
      : "";
    chips.push(`${filters.city}${radius}`);
  }
  if (filters.category) chips.push(CATEGORIES[filters.category].label);
  if (filters.condition) chips.push(CONDITIONS[filters.condition].short);
  if (filters.delivery) chips.push(DELIVERY_TYPES[filters.delivery].short);
  if (filters.minSellerRating !== undefined) {
    chips.push(`Рейтинг ${SELLER_RATING_OPTIONS.find((item) => item.value === filters.minSellerRating)?.label ?? `${filters.minSellerRating}+`}`);
  }
  if (filters.publishedWithinDays !== undefined) {
    chips.push(PUBLISHED_WITHIN_OPTIONS.find((item) => item.value === filters.publishedWithinDays)?.label ?? `За ${filters.publishedWithinDays} дн.`);
  }
  return chips;
}

export interface SavedSearchesListProps {
  initialSearches: SavedSearch[];
}

export function SavedSearchesList({ initialSearches }: SavedSearchesListProps) {
  const router = useRouter();
  const [items, setItems] = useState(initialSearches);
  const [pendingToggle, setPendingToggle] = useState<string | null>(null);
  const [confirmId, setConfirmId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function toggleNotify(search: SavedSearch) {
    const nextNotify = !search.notify;
    setError(null);
    setPendingToggle(search.id);
    setItems((current) =>
      current.map((item) => (item.id === search.id ? { ...item, notify: nextNotify } : item)),
    );

    try {
      const response = await fetch(`/api/saved-searches/${search.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ notify: nextNotify }),
      });
      if (!response.ok) {
        setItems((current) =>
          current.map((item) => (item.id === search.id ? { ...item, notify: search.notify } : item)),
        );
        setError(await readApiError(response, "Не удалось изменить уведомления."));
      }
    } catch {
      setItems((current) =>
        current.map((item) => (item.id === search.id ? { ...item, notify: search.notify } : item)),
      );
      setError("Не удалось изменить уведомления: сервис недоступен.");
    } finally {
      setPendingToggle(null);
    }
  }

  async function remove(search: SavedSearch) {
    setError(null);
    setDeletingId(search.id);
    try {
      const response = await fetch(`/api/saved-searches/${search.id}`, { method: "DELETE" });
      if (!response.ok) {
        setError(await readApiError(response, "Не удалось удалить поиск."));
        return;
      }
      setItems((current) => current.filter((item) => item.id !== search.id));
      setConfirmId(null);
      router.refresh();
    } catch {
      setError("Не удалось удалить поиск: сервис недоступен.");
    } finally {
      setDeletingId(null);
    }
  }

  if (items.length === 0) {
    return (
      <EmptyState
        icon={<Bookmark />}
        title="Пока нет сохранённых поисков"
        description="Найдите нужное через поиск и нажмите «Сохранить поиск» — Радар будет проверять новые совпадения и покажет их здесь."
        action={
          <Link href="/search" className={buttonClasses({ size: "sm" })}>
            Перейти к поиску
            <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        }
      />
    );
  }

  return (
    <div className="space-y-3">
      {error ? (
        <p role="alert" className="rounded-xl border border-danger/30 bg-danger-soft px-3.5 py-2.5 text-[0.78rem] leading-relaxed text-danger">
          {error}
        </p>
      ) : null}

      {items.map((search) => {
        const chips = filterChips(search.filters);
        const isConfirming = confirmId === search.id;
        return (
          <Card key={search.id} className="p-4 sm:p-5">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div className="min-w-0">
                <h3 className="break-words font-display text-[1rem] font-semibold tracking-tight">{search.title}</h3>
                <p className="mt-0.5 text-[0.68rem] text-muted">
                  Создан {formatDate(search.createdAt)} · проверен {formatDate(search.lastCheckedAt)}
                </p>
              </div>
              {search.newMatchesCount > 0 ? (
                <Badge
                  tone="accent"
                  size="sm"
                  dot
                  title="Новые объявления, найденные при последней проверке"
                >
                  {formatNumber(search.newMatchesCount)}{" "}
                  {pluralize(search.newMatchesCount, [
                    "новое совпадение",
                    "новых совпадения",
                    "новых совпадений",
                  ])}
                </Badge>
              ) : (
                <Badge
                  tone="neutral"
                  size="sm"
                  title="С последней проверки новых объявлений не появилось"
                >
                  Пока нет новых
                </Badge>
              )}
            </div>

            {chips.length > 0 ? (
              <div className="mt-2.5 flex flex-wrap gap-1.5">
                {chips.map((chip) => (
                  <span
                    key={chip}
                    className="rounded-full border border-border bg-surface-muted/50 px-2.5 py-1 text-[0.66rem] text-muted"
                  >
                    {chip}
                  </span>
                ))}
              </div>
            ) : null}

            <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-border/80 pt-3">
              <div className="flex items-center gap-2">
                <Switch
                  checked={search.notify}
                  onCheckedChange={() => void toggleNotify(search)}
                  disabled={pendingToggle === search.id || deletingId === search.id}
                  description={`Уведомления для поиска «${search.title}»`}
                />
                <span className="text-[0.72rem] text-muted">
                  {pendingToggle === search.id ? (
                    <span className="inline-flex items-center gap-1.5">
                      <Loader2 className="h-3 w-3 animate-spin" aria-hidden="true" />
                      Сохраняем…
                    </span>
                  ) : search.notify ? (
                    "Уведомления включены"
                  ) : (
                    "Уведомления выключены"
                  )}
                </span>
              </div>

              {isConfirming ? (
                <div className="flex items-center gap-2">
                  <span className="text-[0.7rem] font-medium text-danger">Удалить поиск?</span>
                  <Button
                    variant="danger"
                    size="sm"
                    autoFocus
                    loading={deletingId === search.id}
                    onClick={() => void remove(search)}
                  >
                    Удалить
                  </Button>
                  <Button variant="ghost" size="sm" onClick={() => setConfirmId(null)}>
                    Отмена
                  </Button>
                </div>
              ) : (
                <div className="flex items-center gap-1.5">
                  <Link
                    href={`/search?${search.queryString}`}
                    className={buttonClasses({ variant: "secondary", size: "sm" })}
                  >
                    Открыть
                    <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </Link>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => setConfirmId(search.id)}
                    aria-label={`Удалить поиск «${search.title}»`}
                    className="text-muted hover:text-danger"
                  >
                    <Trash2 className="h-4 w-4" aria-hidden="true" />
                  </Button>
                </div>
              )}
            </div>
          </Card>
        );
      })}
    </div>
  );
}
