import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";

import { searchHref } from "@/lib/search-params";
import type { SearchFilters } from "@/lib/types";
import { cn } from "@/lib/utils";

type PageItem = number | "gap";

function pageItems(current: number, total: number): PageItem[] {
  if (total <= 7) return Array.from({ length: total }, (_, index) => index + 1);

  const items: PageItem[] = [];
  let previous: PageItem | null = null;
  for (let page = 1; page <= total; page += 1) {
    const visible = page === 1 || page === total || Math.abs(page - current) <= 1;
    if (visible) {
      items.push(page);
      previous = page;
    } else if (previous !== "gap") {
      items.push("gap");
      previous = "gap";
    }
  }
  return items;
}

export interface SearchPaginationProps {
  filters: SearchFilters;
  page: number;
  totalPages: number;
}

export function SearchPagination({ filters, page, totalPages }: SearchPaginationProps) {
  if (totalPages <= 1) return null;
  const items = pageItems(page, totalPages);

  const base =
    "inline-flex h-11 min-w-11 items-center justify-center rounded-full border px-3 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-background";

  return (
    <nav aria-label="Пагинация результатов" className="flex flex-wrap items-center justify-between gap-3">
      <p className="text-xs text-muted sm:hidden">
        Страница {page} из {totalPages}
      </p>
      <div className="flex w-full flex-wrap items-center justify-center gap-1.5 sm:w-auto">
        {page > 1 ? (
          <Link
            href={searchHref(filters, { page: page - 1 })}
            aria-label="Предыдущая страница"
            className={cn(base, "border-border bg-surface text-foreground hover:bg-surface-muted")}
            scroll
          >
            <ChevronLeft className="mr-1 h-4 w-4" aria-hidden="true" />
            <span className="hidden sm:inline">Назад</span>
          </Link>
        ) : (
          <span
            aria-disabled="true"
            aria-label="Предыдущая страница недоступна"
            className={cn(base, "cursor-not-allowed border-border/60 text-muted")}
          >
            <ChevronLeft className="mr-1 h-4 w-4" aria-hidden="true" />
            <span className="hidden sm:inline">Назад</span>
          </span>
        )}

        {items.map((item, index) =>
          item === "gap" ? (
            <span key={`gap-${index}`} aria-hidden="true" className="px-1 text-sm text-muted">
              …
            </span>
          ) : item === page ? (
            <span
              key={item}
              aria-current="page"
              aria-label={`Страница ${item}`}
              className={cn(base, "border-accent bg-accent text-accent-foreground")}
            >
              {item}
            </span>
          ) : (
            <Link
              key={item}
              href={searchHref(filters, { page: item })}
              aria-label={`Страница ${item}`}
              className={cn(base, "border-border bg-surface text-foreground hover:bg-surface-muted")}
            >
              {item}
            </Link>
          ),
        )}

        {page < totalPages ? (
          <Link
            href={searchHref(filters, { page: page + 1 })}
            aria-label="Следующая страница"
            className={cn(base, "border-border bg-surface text-foreground hover:bg-surface-muted")}
          >
            <span className="hidden sm:inline">Вперёд</span>
            <ChevronRight className="ml-1 h-4 w-4" aria-hidden="true" />
          </Link>
        ) : (
          <span
            aria-disabled="true"
            aria-label="Следующая страница недоступна"
            className={cn(base, "cursor-not-allowed border-border/60 text-muted")}
          >
            <span className="hidden sm:inline">Вперёд</span>
            <ChevronRight className="ml-1 h-4 w-4" aria-hidden="true" />
          </span>
        )}
      </div>
      <p className="hidden text-xs text-muted sm:block">
        Страница {page} из {totalPages}
      </p>
    </nav>
  );
}
