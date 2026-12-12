"use client";

import { useEffect, useRef } from "react";
import type { ReactNode } from "react";
import { SlidersHorizontal, X } from "lucide-react";

import { Button } from "@/components/ui/button";

export interface FiltersDialogProps {
  children: ReactNode;
  activeCount: number;
}

/** Мобильные фильтры в нативном dialog: фокус-трап и Escape работают из коробки. */
export function FiltersDialog({ children, activeCount }: FiltersDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    const unlock = () => {
      document.body.style.overflow = "";
    };
    dialog.addEventListener("close", unlock);
    return () => {
      dialog.removeEventListener("close", unlock);
      unlock();
    };
  }, []);

  function open() {
    const dialog = dialogRef.current;
    if (!dialog || dialog.open) return;
    dialog.showModal();
    document.body.style.overflow = "hidden";
  }

  function close() {
    dialogRef.current?.close();
  }

  return (
    <>
      <Button
        type="button"
        variant="secondary"
        size="sm"
        onClick={open}
        aria-haspopup="dialog"
        aria-controls="filters-dialog"
        className="lg:hidden"
      >
        <SlidersHorizontal className="h-4 w-4" aria-hidden="true" />
        Фильтры
        {activeCount > 0 ? (
          <span
            aria-label={`Активных фильтров: ${activeCount}`}
            className="ml-0.5 inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-accent px-1 text-[0.65rem] font-bold text-accent-foreground"
          >
            {activeCount}
          </span>
        ) : null}
      </Button>

      <dialog
        ref={dialogRef}
        id="filters-dialog"
        aria-labelledby="filters-dialog-title"
        onClick={(event) => {
          if (event.target === dialogRef.current) close();
        }}
        className="fixed inset-0 z-[70] m-0 h-dvh max-h-none w-full max-w-none overflow-hidden border-0 bg-background p-0 text-foreground [&[open]]:flex [&[open]]:flex-col [&::backdrop]:bg-black/50 [&::backdrop]:backdrop-blur-sm lg:hidden"
      >
        <div className="flex items-center justify-between gap-3 border-b border-border px-5 py-3.5">
          <div>
            <h2 id="filters-dialog-title" className="font-display text-lg font-semibold tracking-tight">
              Фильтры
            </h2>
            <p className="text-xs text-muted">
              {activeCount > 0 ? `Активно: ${activeCount}` : "Подберите параметры под запрос"}
            </p>
          </div>
          <button
            type="button"
            onClick={close}
            aria-label="Закрыть фильтры"
            className="inline-flex h-11 w-11 items-center justify-center rounded-full text-muted transition-colors hover:bg-surface-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>
        <div className="flex-1 overflow-y-auto overscroll-contain px-5 py-5">{children}</div>
      </dialog>
    </>
  );
}
