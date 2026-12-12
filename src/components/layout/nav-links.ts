export interface NavLink {
  href: string;
  label: string;
}

/** Пункты основной навигации. Якоря ведут на главную, чтобы работать с любой страницы. */
export const NAV_LINKS: NavLink[] = [
  { href: "/#how", label: "Как это работает" },
  { href: "/#analysis", label: "Что анализируем" },
  { href: "/#reviews", label: "Риск накрутки" },
];
