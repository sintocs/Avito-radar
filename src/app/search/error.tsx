"use client";

import { useEffect } from "react";
import Link from "next/link";
import { Home, RefreshCw, Search, TriangleAlert } from "lucide-react";

import { Button, buttonClasses } from "@/components/ui/button";

export default function SearchError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <section className="relative overflow-hidden">
      <div aria-hidden="true" className="absolute inset-0 -z-20 bg-mesh opacity-60" />
      <div className="container-page flex flex-col items-center py-20 text-center sm:py-28">
        <span
          aria-hidden="true"
          className="flex h-16 w-16 items-center justify-center rounded-2xl border border-danger/30 bg-danger-soft text-danger shadow-sm"
        >
          <TriangleAlert className="h-7 w-7" />
        </span>
        <h1 className="mt-6 font-display text-[2rem] font-bold tracking-[-0.035em] sm:text-[2.5rem]">
          Не удалось загрузить поиск
        </h1>
        <p className="mt-3 max-w-md text-[0.95rem] leading-relaxed text-muted">
          Возможно, каталог временно недоступен. Попробуйте обновить запрос — фильтры и текущая
          выдача сохранятся в адресе страницы.
        </p>
        <div className="mt-7 flex flex-wrap items-center justify-center gap-2.5">
          <Button size="md" onClick={reset}>
            <RefreshCw className="h-4 w-4" aria-hidden="true" />
            Попробовать снова
          </Button>
          <Link href="/search" className={buttonClasses({ variant: "secondary", size: "md" })}>
            <Search className="h-4 w-4" aria-hidden="true" />
            Новый поиск
          </Link>
          <Link href="/" className={buttonClasses({ variant: "ghost", size: "md" })}>
            <Home className="h-4 w-4" aria-hidden="true" />
            На главную
          </Link>
        </div>
        {error.digest ? (
          <p className="mt-5 font-mono text-[0.65rem] text-muted">Код ошибки: {error.digest}</p>
        ) : null}
      </div>
    </section>
  );
}
