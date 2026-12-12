"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Bookmark, Check, LogIn } from "lucide-react";

import { Button, buttonClasses } from "@/components/ui/button";
import { readApiError } from "@/lib/client-api";
import { cn } from "@/lib/utils";

export interface SaveSearchButtonProps {
  queryString: string;
  isAuthenticated: boolean;
  /** Есть ли запрос или хотя бы один фильтр — пустой поиск сохранять нельзя. */
  canSave: boolean;
  className?: string;
}

/** Сохранение текущей выдачи: для гостя — вход, для пользователя — POST в API. */
export function SaveSearchButton({ queryString, isAuthenticated, canSave, className }: SaveSearchButtonProps) {
  const [status, setStatus] = useState<"idle" | "loading" | "success" | "error">("idle");
  const [error, setError] = useState<string | null>(null);

  // При смене запроса/фильтров/сортировки сохранённый результат больше не актуален.
  useEffect(() => {
    setStatus("idle");
    setError(null);
  }, [queryString]);

  if (!canSave) {
    return (
      <Button
        type="button"
        variant="secondary"
        size="sm"
        disabled
        title="Добавьте запрос или фильтр, чтобы сохранить поиск"
        className={cn("shrink-0", className)}
      >
        <Bookmark className="h-4 w-4" aria-hidden="true" />
        Сохранить поиск
      </Button>
    );
  }

  if (!isAuthenticated) {
    return (
      <Link
        href="/login"
        title="Сохранение поисков доступно после входа"
        className={buttonClasses({
          variant: "secondary",
          size: "sm",
          className: cn("shrink-0", className),
        })}
      >
        <LogIn className="h-4 w-4" aria-hidden="true" />
        Войти и сохранить
      </Link>
    );
  }

  if (status === "success") {
    return (
      <Link
        href="/saved"
        className={buttonClasses({
          variant: "secondary",
          size: "sm",
          className: cn("shrink-0 border-success/30 bg-success-soft/70 text-success hover:bg-success-soft", className),
        })}
      >
        <Check className="h-4 w-4" aria-hidden="true" />
        Сохранено · к поискам
      </Link>
    );
  }

  async function save() {
    if (!canSave) return;
    setStatus("loading");
    setError(null);
    try {
      const response = await fetch("/api/saved-searches", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ queryString, notify: true }),
      });
      if (!response.ok) {
        setError(await readApiError(response, "Не удалось сохранить поиск. Попробуйте ещё раз."));
        setStatus("error");
        return;
      }
      setStatus("success");
    } catch {
      setError("Сервис сохранений временно недоступен. Попробуйте ещё раз.");
      setStatus("error");
    }
  }

  return (
    <div className={cn("flex flex-col items-end gap-1", className)}>
      <Button
        type="button"
        variant="secondary"
        size="sm"
        onClick={() => void save()}
        disabled={!canSave}
        title={canSave ? undefined : "Добавьте запрос или фильтр, чтобы сохранить поиск"}
        className="shrink-0"
      >
        <Bookmark className="h-4 w-4" aria-hidden="true" />
        Сохранить поиск
      </Button>
      {error ? (
        <p role="alert" className="max-w-[16rem] text-right text-[0.68rem] leading-snug text-danger">
          {error}
        </p>
      ) : null}
    </div>
  );
}
