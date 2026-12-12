"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";

import { Select } from "@/components/ui/select";
import { SORT_OPTIONS } from "@/lib/constants";
import { searchHref } from "@/lib/search-params";
import type { SearchFilters, SortKey } from "@/lib/types";
import { cn } from "@/lib/utils";

export interface SortSelectProps {
  filters: SearchFilters;
  value: SortKey;
  className?: string;
}

/** Смена сортировки без перезагрузки страницы; фильтры сохраняются. */
export function SortSelect({ filters, value, className }: SortSelectProps) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  return (
    <div className={cn("relative", className)}>
      <Select
        aria-label="Сортировка результатов"
        value={value}
        disabled={pending}
        onChange={(event) => {
          const next = event.target.value as SortKey;
          startTransition(() => {
            router.push(searchHref(filters, { sort: next, page: 1 }), { scroll: false });
          });
        }}
        className="h-11 pr-14 text-sm"
        wrapperClassName="w-full"
      >
        {SORT_OPTIONS.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </Select>
      {pending ? (
        <Loader2
          className="pointer-events-none absolute right-9 top-1/2 h-3.5 w-3.5 -translate-y-1/2 animate-spin text-muted"
          aria-hidden="true"
        />
      ) : null}
    </div>
  );
}
