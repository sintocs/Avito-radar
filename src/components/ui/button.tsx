import { forwardRef } from "react";
import type { ButtonHTMLAttributes } from "react";
import { Loader2 } from "lucide-react";

import { cn } from "@/lib/utils";

export type ButtonVariant = "primary" | "secondary" | "ghost" | "outline" | "danger" | "inverted";
export type ButtonSize = "sm" | "md" | "lg" | "icon";

const variantClasses: Record<ButtonVariant, string> = {
  primary:
    "bg-accent text-accent-foreground shadow-[0_10px_24px_-12px_rgb(var(--accent)/0.8)] hover:bg-accent-strong active:translate-y-px",
  secondary:
    "border border-border bg-surface text-foreground shadow-sm hover:border-input/60 hover:bg-surface-muted active:translate-y-px",
  ghost: "text-muted hover:bg-surface-muted hover:text-foreground active:bg-surface-muted",
  outline:
    "border border-accent/35 bg-transparent text-accent-strong hover:border-accent/60 hover:bg-accent-soft/60 active:translate-y-px",
  danger: "bg-danger text-white shadow-sm hover:opacity-90 active:translate-y-px dark:text-[#210A0C]",
  inverted:
    "bg-white text-[#0D1219] shadow-[0_14px_30px_-14px_rgba(0,0,0,0.6)] hover:bg-white/90 active:translate-y-px",
};

const sizeClasses: Record<ButtonSize, string> = {
  sm: "h-11 px-4 text-[0.82rem] gap-1.5",
  md: "h-12 px-5 text-sm gap-2",
  lg: "h-14 px-7 text-[0.95rem] gap-2.5",
  icon: "h-11 w-11 p-0",
};

/** Классы кнопки — чтобы ссылки выглядели и вели себя так же, как кнопки. */
export function buttonClasses(options: {
  variant?: ButtonVariant;
  size?: ButtonSize;
  fullWidth?: boolean;
  className?: string;
} = {}) {
  const { variant = "primary", size = "md", fullWidth = false, className } = options;
  return cn(
    "inline-flex select-none items-center justify-center whitespace-nowrap rounded-full font-medium transition-[background-color,border-color,color,box-shadow,transform] duration-150",
    "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-background",
    "disabled:pointer-events-none disabled:opacity-55",
    variantClasses[variant],
    sizeClasses[size],
    fullWidth && "w-full",
    className,
  );
}

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  loading?: boolean;
  fullWidth?: boolean;
}

/** Основная кнопка системы. Всегда нативный <button> с видимым фокусом. */
export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  {
    className,
    variant = "primary",
    size = "md",
    loading = false,
    fullWidth = false,
    disabled,
    children,
    type = "button",
    ...props
  },
  ref,
) {
  return (
    <button
      ref={ref}
      type={type}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      className={buttonClasses({ variant, size, fullWidth, className })}
      {...props}
    >
      {loading ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : null}
      {children}
    </button>
  );
});
