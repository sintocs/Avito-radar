"use client";

import Link from "next/link";
import { ArrowRight, Bell, Bookmark, LogIn, Search } from "lucide-react";

import { buttonClasses } from "@/components/ui/button";
import { SellerAvatar } from "@/components/ui/seller-avatar";
import type { AuthUser } from "@/lib/types";
import { cn } from "@/lib/utils";

import { NAV_LINKS } from "./nav-links";

export interface MobileNavProps {
  open: boolean;
  onClose: () => void;
  user: AuthUser | null;
  unreadCount: number;
  className?: string;
}

/** Выпадающее мобильное меню под шапкой. */
export function MobileNav({ open, onClose, user, unreadCount, className }: MobileNavProps) {
  return (
    <div
      id="mobile-navigation"
      hidden={!open}
      className={cn(
        "absolute inset-x-0 top-full border-b border-border bg-surface shadow-lift lg:hidden",
        open && "animate-fade-in",
        className,
      )}
    >
      <nav aria-label="Мобильная навигация" className="container-page py-5">
        {user ? (
          <div className="mb-4 flex items-center gap-3 rounded-2xl border border-border bg-surface-muted/40 p-3">
            <SellerAvatar name={user.name ?? user.email} size="md" />
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold">{user.name ?? "Мои поиски"}</p>
              <p className="break-all text-[0.7rem] text-muted">{user.email}</p>
            </div>
          </div>
        ) : null}

        <ul className="space-y-1">
          {NAV_LINKS.map((link) => (
            <li key={link.href}>
              <Link
                href={link.href}
                onClick={onClose}
                className="flex min-h-11 items-center justify-between rounded-xl px-3 py-2.5 text-[0.95rem] font-medium text-foreground transition-colors hover:bg-surface-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
              >
                {link.label}
                <ArrowRight className="h-4 w-4 text-muted" aria-hidden="true" />
              </Link>
            </li>
          ))}
        </ul>

        <div className="mt-4 h-px bg-border" />

        <div className="mt-4 grid gap-2.5">
          <Link
            href="/search"
            onClick={onClose}
            className={buttonClasses({ size: "md", fullWidth: true })}
          >
            <Search className="h-4 w-4" aria-hidden="true" />
            Найти объявление
          </Link>
          <div className="grid grid-cols-2 gap-2.5">
            <Link
              href="/saved"
              onClick={onClose}
              className={buttonClasses({ variant: "secondary", size: "md", fullWidth: true })}
            >
              <Bookmark className="h-4 w-4" aria-hidden="true" />
              {user ? "Мои поиски" : "Сохранённые"}
            </Link>
            {user ? (
              <Link
                href="/saved#notifications"
                onClick={onClose}
                className={buttonClasses({ variant: "secondary", size: "md", fullWidth: true })}
              >
                <span className="relative inline-flex">
                  <Bell className="h-4 w-4" aria-hidden="true" />
                  {unreadCount > 0 ? (
                    <span
                      aria-hidden="true"
                      className="absolute -right-0.5 -top-0.5 h-1.5 w-1.5 rounded-full bg-accent ring-2 ring-surface"
                    />
                  ) : null}
                </span>
                Уведомления
              </Link>
            ) : (
              <Link
                href="/login"
                onClick={onClose}
                className={buttonClasses({ variant: "secondary", size: "md", fullWidth: true })}
              >
                <LogIn className="h-4 w-4" aria-hidden="true" />
                Войти
              </Link>
            )}
          </div>
        </div>

        <p className="mt-4 px-3 text-xs leading-relaxed text-muted">
          Демо-версия. Оценки носят информационный характер и не гарантируют безопасность сделки.
        </p>
      </nav>
    </div>
  );
}
