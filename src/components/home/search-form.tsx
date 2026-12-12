import Link from "next/link";
import { ArrowRight, Search } from "lucide-react";

import { buttonClasses } from "@/components/ui/button";
import { POPULAR_QUERIES } from "@/lib/constants";
import { searchHref } from "@/lib/search-params";
import { cn } from "@/lib/utils";

export interface SearchFormProps {
  /** Уникальный id, чтобы label и input были связаны на странице. */
  id: string;
  tone?: "light" | "dark";
  showChips?: boolean;
  showHint?: boolean;
  placeholder?: string;
  defaultValue?: string;
  className?: string;
}

/** Поисковая форма главной: GET /search?q=... — работает без JavaScript. */
export function SearchForm({
  id,
  tone = "light",
  showChips = true,
  showHint = true,
  placeholder = "iPhone 13 до 45 000 ₽",
  defaultValue,
  className,
}: SearchFormProps) {
  const isDark = tone === "dark";

  return (
    <div className={cn("w-full max-w-xl", className)}>
      <form action="/search" method="get" role="search" aria-label="Поиск объявлений">
        <div
          className={cn(
            "flex items-center gap-1.5 rounded-full border p-1.5 transition-[border-color,box-shadow] duration-150 focus-within:ring-4",
            isDark
              ? "border-white/15 bg-white/[0.07] backdrop-blur focus-within:border-white/35 focus-within:ring-white/10"
              : "border-border bg-surface shadow-lift focus-within:border-accent focus-within:ring-accent/15",
          )}
        >
          <label htmlFor={id} className="sr-only">
            Что вы ищете?
          </label>
          <Search
            aria-hidden="true"
            className={cn("ml-2.5 hidden h-[1.15rem] w-[1.15rem] shrink-0 sm:block", isDark ? "text-white/50" : "text-muted")}
          />
          <input
            id={id}
            name="q"
            type="search"
            enterKeyHint="search"
            autoComplete="off"
            defaultValue={defaultValue}
            placeholder={placeholder}
            className={cn(
              "h-11 min-w-0 flex-1 bg-transparent px-3 text-[0.93rem] outline-none focus-visible:outline-none sm:px-1.5",
              isDark
                ? "text-white placeholder:text-white/60"
                : "text-foreground placeholder:text-muted",
            )}
          />
          {showHint ? (
            <kbd
              aria-hidden="true"
              className={cn(
                "hidden shrink-0 items-center rounded-md border px-1.5 py-0.5 font-sans text-[0.65rem] font-medium lg:inline-flex",
                isDark ? "border-white/15 text-white/70" : "border-border bg-surface-muted text-muted",
              )}
            >
              Enter
            </kbd>
          ) : null}
          <button
            type="submit"
            className={buttonClasses({
              variant: isDark ? "inverted" : "primary",
              size: "md",
              className: "h-11 shrink-0 px-4 sm:px-5",
            })}
          >
            Найти
            <ArrowRight className="hidden h-4 w-4 sm:block" aria-hidden="true" />
          </button>
        </div>
      </form>

      {showChips ? (
        <div className="mt-3.5 flex flex-wrap items-center gap-x-1 gap-y-0.5">
          <span className={cn("mr-1 text-[0.72rem] font-medium", isDark ? "text-white/70" : "text-muted")}>
            Популярное:
          </span>
          {POPULAR_QUERIES.map((query) => (
            <Link
              key={query}
              href={searchHref({ q: query })}
              className={cn(
                "relative inline-flex min-h-8 items-center rounded-full border px-2.5 py-1 text-[0.72rem] transition-colors duration-150 after:absolute after:inset-x-0 after:-inset-y-1.5 after:content-[''] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2",
                isDark
                  ? "border-white/15 text-white/70 hover:border-white/30 hover:text-white focus-visible:ring-offset-[#0B0F14]"
                  : "border-border bg-surface/70 text-muted hover:border-input/70 hover:text-foreground focus-visible:ring-offset-background",
              )}
            >
              {query}
            </Link>
          ))}
        </div>
      ) : null}
    </div>
  );
}
