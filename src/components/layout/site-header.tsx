"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Bell, Menu, Search, X } from "lucide-react";

import { SellerAvatar } from "@/components/ui/seller-avatar";
import { buttonClasses } from "@/components/ui/button";
import type { AuthUser } from "@/lib/types";
import { cn, pluralize } from "@/lib/utils";

import { Logo } from "./logo";
import { MobileNav } from "./mobile-nav";
import { NAV_LINKS } from "./nav-links";
import { ThemeToggle } from "./theme-toggle";

export interface SiteHeaderProps {
  user: AuthUser | null;
  unreadCount: number;
}

export function SiteHeader({ user, unreadCount }: SiteHeaderProps) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const displayName = user?.name?.trim() || user?.email.split("@")[0] || "Профиль";

  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!open) return;
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") setOpen(false);
    }
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [open]);

  return (
    <header className="sticky top-0 z-50 border-b border-border/70 bg-background/85 backdrop-blur-xl supports-[backdrop-filter]:bg-background/70">
      <div className="container-page flex h-16 items-center justify-between gap-3">
        <Logo />

        <nav aria-label="Основная навигация" className="hidden items-center gap-0.5 lg:flex">
          {NAV_LINKS.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className="inline-flex h-11 items-center rounded-full px-3.5 text-sm text-muted transition-colors duration-150 hover:bg-surface-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
            >
              {link.label}
            </Link>
          ))}
        </nav>

        <div className="flex items-center gap-1.5 sm:gap-2">
          <ThemeToggle />

          {user ? (
            <>
              <Link
                href="/saved#notifications"
                aria-label={
                  unreadCount > 0
                    ? `Уведомления: ${unreadCount} ${pluralize(unreadCount, ["непрочитанное", "непрочитанных", "непрочитанных"])}`
                    : "Уведомления"
                }
                title={unreadCount > 0 ? `${unreadCount} ${pluralize(unreadCount, ["непрочитанное уведомление", "непрочитанных уведомления", "непрочитанных уведомлений"])}` : "Уведомления"}
                className="relative inline-flex h-11 w-11 items-center justify-center rounded-full text-muted transition-colors hover:bg-surface-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
              >
                <Bell className="h-[1.15rem] w-[1.15rem]" aria-hidden="true" />
                {unreadCount > 0 ? (
                  <span
                    aria-hidden="true"
                    className="absolute right-2 top-2 h-2 w-2 rounded-full bg-accent ring-2 ring-background"
                  />
                ) : null}
              </Link>
              <Link
                href="/saved"
                aria-current={pathname.startsWith("/saved") ? "page" : undefined}
                aria-label={`Мои поиски${user.email ? ` — ${user.email}` : ""}`}
                title={displayName}
                className="hidden h-11 items-center gap-2 rounded-full border border-border bg-surface pl-1.5 pr-1.5 text-sm font-medium text-foreground transition-colors hover:bg-surface-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent sm:inline-flex xl:pr-3.5"
              >
                <SellerAvatar name={user.name ?? user.email} size="sm" />
                <span className="hidden max-w-28 truncate xl:block">Мои поиски</span>
              </Link>
            </>
          ) : (
            <Link
              href="/login"
              aria-current={pathname === "/login" ? "page" : undefined}
              className="hidden h-11 items-center rounded-full px-3.5 text-sm font-medium text-muted transition-colors duration-150 hover:bg-surface-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent sm:inline-flex"
            >
              Войти
            </Link>
          )}

          <Link href="/search" className={buttonClasses({ size: "sm", className: "hidden sm:inline-flex" })}>
            <Search className="h-4 w-4" aria-hidden="true" />
            Найти
          </Link>
          <button
            type="button"
            onClick={() => setOpen((value) => !value)}
            aria-expanded={open}
            aria-controls="mobile-navigation"
            aria-label={open ? "Закрыть меню" : "Открыть меню"}
            className={cn(
              "inline-flex h-11 w-11 items-center justify-center rounded-full border border-transparent text-foreground transition-colors duration-150 hover:bg-surface-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent lg:hidden",
              open && "bg-surface-muted",
            )}
          >
            {open ? <X className="h-5 w-5" aria-hidden="true" /> : <Menu className="h-5 w-5" aria-hidden="true" />}
          </button>
        </div>
      </div>

      <MobileNav open={open} onClose={() => setOpen(false)} user={user} unreadCount={unreadCount} />
    </header>
  );
}
