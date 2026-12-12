import Link from "next/link";

import { APP_TAGLINE, DISCLAIMER_SHORT } from "@/lib/constants";
import { isDemoMode } from "@/server/config";

import { Logo } from "./logo";

const footerGroups = [
  {
    title: "Продукт",
    links: [
      { href: "/search", label: "Поиск объявлений" },
      { href: "/saved", label: "Сохранённые поиски" },
      { href: "/login", label: "Вход по коду" },
    ],
  },
  {
    title: "Как работает",
    links: [
      { href: "/#how", label: "Четыре шага" },
      { href: "/#analysis", label: "Что анализируем" },
      { href: "/#reviews", label: "Риск накрутки" },
    ],
  },
  {
    title: "Доверие",
    links: [
      { href: "/#safety", label: "Безопасность сделки" },
      { href: "/#reviews", label: "Методика оценки" },
      { href: "/#disclaimer", label: "Дисклеймер" },
    ],
  },
];

export function SiteFooter() {
  const demo = isDemoMode();

  return (
    <footer className="mt-auto border-t border-border bg-surface/40">
      <div className="container-page py-12 sm:py-16">
        <div className="grid grid-cols-2 gap-x-6 gap-y-10 lg:grid-cols-[1.5fr_1fr_1fr_1fr] lg:gap-8">
          <div className="col-span-2 max-w-sm lg:col-span-1">
            <Logo />
            <p className="mt-4 font-display text-[0.95rem] font-medium leading-relaxed tracking-tight text-foreground">
              {APP_TAGLINE}
            </p>
            <p className="mt-3 text-xs leading-relaxed text-muted">{DISCLAIMER_SHORT}</p>
            <span className="mt-5 inline-flex items-center gap-2 rounded-full border border-border bg-surface px-3 py-1 text-[0.7rem] font-medium text-muted">
              <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-signal" />
              {demo ? "Демо-версия · 2026" : "Версия 1.0 · 2026"}
            </span>
          </div>

          {footerGroups.map((group) => (
            <nav key={group.title} aria-label={group.title}>
              <h2 className="font-display text-xs font-bold uppercase tracking-[0.16em] text-muted">
                {group.title}
              </h2>
              <ul className="mt-4 space-y-0.5">
                {group.links.map((link) => (
                  <li key={`${group.title}-${link.href}-${link.label}`}>
                    <Link
                      href={link.href}
                      className="inline-flex min-h-11 items-center rounded-md pr-2 text-sm text-foreground/80 transition-colors duration-150 hover:text-foreground hover:underline hover:underline-offset-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
                    >
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          ))}
        </div>

        <div className="mt-12 flex flex-col gap-3 border-t border-border pt-6 text-xs text-muted sm:flex-row sm:items-center sm:justify-between">
          <p>
            © 2026 Авито Радар. Независимый {demo ? "демо-проект" : "проект"}, не связан с Avito.
          </p>
          <p className="max-w-lg sm:text-right">
            Оценки формируются автоматически и не являются обвинением продавца. Проверяйте товар лично
            и не переводите предоплату незнакомым продавцам.
          </p>
        </div>
      </div>
    </footer>
  );
}
