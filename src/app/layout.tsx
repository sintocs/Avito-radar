import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";

import { SiteFooter } from "@/components/layout/site-footer";
import { SiteHeader } from "@/components/layout/site-header";
import { ThemeProvider } from "@/components/providers/theme-provider";
import { APP_NAME_RU, APP_TAGLINE } from "@/lib/constants";
import { getCurrentUser } from "@/server/auth/session";
import { getNotifications } from "@/server/services/saved-searches";

import "./globals.css";

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  applicationName: APP_NAME_RU,
  title: {
    default: "Авито Радар — поиск объявлений с объяснимым анализом надёжности",
    template: "%s — Авито Радар",
  },
  description:
    "Ищите объявления Avito на естественном языке. Радар объясняет балл каждого предложения: соответствие запросу, цена, описание, фото, продавец и риск накрутки отзывов.",
  keywords: [
    "Авито",
    "поиск объявлений",
    "проверка продавца",
    "анализ отзывов",
    "риск накрутки",
    "безопасная сделка",
    "Авито Радар",
  ],
  authors: [{ name: "Авито Радар" }],
  creator: "Авито Радар",
  openGraph: {
    type: "website",
    locale: "ru_RU",
    url: "/",
    siteName: APP_NAME_RU,
    title: "Авито Радар — поиск, который объясняет, чему можно доверять",
    description: APP_TAGLINE,
  },
  twitter: {
    card: "summary",
    title: "Авито Радар",
    description: APP_TAGLINE,
  },
  robots: {
    index: true,
    follow: true,
  },
  formatDetection: { telephone: false },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#F7F7F3" },
    { media: "(prefers-color-scheme: dark)", color: "#0B0F14" },
  ],
  colorScheme: "light dark",
  width: "device-width",
  initialScale: 1,
};

export default async function RootLayout({ children }: Readonly<{ children: ReactNode }>) {
  const user = await getCurrentUser();
  let unreadCount = 0;

  if (user) {
    try {
      const notifications = await getNotifications(user.id);
      unreadCount = notifications.filter((notification) => notification.readAt === null).length;
    } catch {
      unreadCount = 0;
    }
  }

  return (
    <html lang="ru" suppressHydrationWarning>
      <body className="flex min-h-dvh flex-col">
        <ThemeProvider attribute="class" defaultTheme="system" enableSystem disableTransitionOnChange>
          <a
            href="#main-content"
            className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[100] focus:rounded-full focus:bg-accent focus:px-5 focus:py-3 focus:text-sm focus:font-medium focus:text-accent-foreground focus:shadow-lift"
          >
            Перейти к содержимому
          </a>
          <SiteHeader user={user} unreadCount={unreadCount} />
          <main id="main-content" className="flex-1">
            {children}
          </main>
          <SiteFooter />
        </ThemeProvider>
      </body>
    </html>
  );
}
