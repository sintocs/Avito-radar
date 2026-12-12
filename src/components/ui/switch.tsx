"use client";

import { useState } from "react";

import { cn } from "@/lib/utils";

export interface SwitchProps {
  checked?: boolean;
  defaultChecked?: boolean;
  onCheckedChange?: (checked: boolean) => void;
  label?: string;
  description?: string;
  disabled?: boolean;
  className?: string;
  id?: string;
}

/** Доступный переключатель (role="switch") с большой зоной нажатия. */
export function Switch({
  checked,
  defaultChecked = false,
  onCheckedChange,
  label,
  description,
  disabled = false,
  className,
  id,
}: SwitchProps) {
  const [internal, setInternal] = useState(defaultChecked);
  const isControlled = checked !== undefined;
  const value = isControlled ? checked : internal;

  function toggle() {
    const next = !value;
    if (!isControlled) setInternal(next);
    onCheckedChange?.(next);
  }

  const track = (
    <span
      aria-hidden="true"
      className={cn(
        "relative inline-flex h-6 w-11 shrink-0 items-center rounded-full border transition-colors duration-200",
        value ? "border-accent bg-accent" : "border-input/70 bg-surface-muted",
      )}
    >
      <span
        className={cn(
          "h-[1.1rem] w-[1.1rem] rounded-full bg-white shadow-sm ring-1 ring-black/10 transition-transform duration-200 dark:ring-white/10",
          value ? "translate-x-[1.45rem]" : "translate-x-[0.17rem]",
        )}
      />
    </span>
  );

  if (!label) {
    return (
      <button
        type="button"
        id={id}
        role="switch"
        aria-checked={value}
        aria-label={description ?? "Переключатель"}
        disabled={disabled}
        onClick={toggle}
        className={cn(
          "inline-flex h-11 w-11 items-center justify-center rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2",
          disabled && "cursor-not-allowed opacity-50",
          className,
        )}
      >
        {track}
      </button>
    );
  }

  return (
    <button
      type="button"
      id={id}
      role="switch"
      aria-checked={value}
      disabled={disabled}
      onClick={toggle}
      className={cn(
        "flex w-full items-center justify-between gap-5 rounded-2xl border border-border bg-surface px-4 py-3 text-left transition-colors duration-150 hover:bg-surface-muted/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-background",
        disabled && "cursor-not-allowed opacity-60",
        className,
      )}
    >
      <span className="min-w-0">
        <span className="block text-sm font-medium text-foreground">{label}</span>
        {description ? <span className="mt-0.5 block text-xs leading-relaxed text-muted">{description}</span> : null}
      </span>
      {track}
    </button>
  );
}
