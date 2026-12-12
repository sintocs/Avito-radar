import { randomUUID } from "node:crypto";
import type {
  Notification as PrismaNotification,
  Prisma,
  PrismaClient,
  SavedSearch as PrismaSavedSearch,
  User as PrismaUser,
} from "@prisma/client";
import type { AppNotification, AuthUser, SavedSearch, SearchFilters } from "../../lib/types";
import type { StoreContract } from "./contracts";

function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

function readString(record: Record<string, unknown>, key: string): string | undefined {
  const value = record[key];
  return typeof value === "string" ? value : undefined;
}

function readNumber(record: Record<string, unknown>, key: string): number | undefined {
  const value = record[key];
  return typeof value === "number" && Number.isFinite(value) ? value : undefined;
}

/** JSON из БД → SearchFilters. Неизвестные/битые поля безопасно игнорируются. */
export function toSearchFilters(value: Prisma.JsonValue): SearchFilters {
  if (!isRecord(value)) return { q: "" };
  return {
    q: readString(value, "q") ?? "",
    minPrice: readNumber(value, "minPrice"),
    maxPrice: readNumber(value, "maxPrice"),
    city: readString(value, "city"),
    radiusKm: readNumber(value, "radiusKm"),
    condition: readString(value, "condition") as SearchFilters["condition"],
    category: readString(value, "category") as SearchFilters["category"],
    delivery: readString(value, "delivery") as SearchFilters["delivery"],
    minSellerRating: readNumber(value, "minSellerRating"),
    publishedWithinDays: readNumber(value, "publishedWithinDays"),
    sort: readString(value, "sort") as SearchFilters["sort"],
    page: readNumber(value, "page"),
  };
}

function toJsonFilters(filters: SearchFilters): Prisma.InputJsonValue {
  const serialized: unknown = JSON.parse(JSON.stringify(filters));
  return serialized as Prisma.InputJsonValue;
}

function toAuthUser(user: Pick<PrismaUser, "id" | "email" | "name">): AuthUser {
  return { id: user.id, email: user.email, name: user.name ?? undefined };
}

export function toSavedSearch(row: PrismaSavedSearch): SavedSearch {
  return {
    id: row.id,
    userId: row.userId,
    title: row.title,
    filters: toSearchFilters(row.filters),
    queryString: row.queryString,
    notify: row.notify,
    createdAt: row.createdAt.toISOString(),
    lastCheckedAt: row.lastCheckedAt.toISOString(),
    newMatchesCount: row.newMatchesCount,
    seenListingIds: [...row.seenListingIds],
  };
}

export function toAppNotification(row: PrismaNotification): AppNotification {
  return {
    id: row.id,
    userId: row.userId,
    kind: row.kind as AppNotification["kind"],
    title: row.title,
    body: row.body,
    href: row.href,
    imageUrl: row.imageUrl ?? undefined,
    readAt: row.readAt ? row.readAt.toISOString() : null,
    createdAt: row.createdAt.toISOString(),
  };
}

/**
 * Prisma-реализация StoreContract для PostgreSQL.
 * Клиент можно передать в конструктор (тесты), иначе он лениво импортируется
 * из src/server/db/client — demo-режим не создаёт PrismaClient.
 */
export class PrismaStore implements StoreContract {
  private lazyClient: Promise<PrismaClient> | null = null;

  constructor(private readonly injectedClient?: PrismaClient) {}

  private async db(): Promise<PrismaClient> {
    if (this.injectedClient) return this.injectedClient;
    if (!this.lazyClient) {
      this.lazyClient = import("../db/client").then((module) => module.prisma);
    }
    return this.lazyClient;
  }

  async findUserByEmail(email: string): Promise<AuthUser | null> {
    const client = await this.db();
    const user = await client.user.findUnique({
      where: { email: normalizeEmail(email) },
      select: { id: true, email: true, name: true },
    });
    return user ? toAuthUser(user) : null;
  }

  async findOrCreateUser(email: string): Promise<AuthUser> {
    const client = await this.db();
    const normalized = normalizeEmail(email);
    const user = await client.user.upsert({
      where: { email: normalized },
      update: {},
      create: { id: `usr_${randomUUID()}`, email: normalized },
      select: { id: true, email: true, name: true },
    });
    return toAuthUser(user);
  }

  async getUserById(id: string): Promise<AuthUser | null> {
    const client = await this.db();
    const user = await client.user.findUnique({
      where: { id },
      select: { id: true, email: true, name: true },
    });
    return user ? toAuthUser(user) : null;
  }

  async claimWelcomeNotification(userId: string, title: string): Promise<boolean> {
    const client = await this.db();
    // Legacy-пользователи: welcome уже мог быть создан до появления флага.
    const existing = await client.notification.findFirst({
      where: { userId, kind: "system", title },
      select: { id: true },
    });
    const claimed = await client.user.updateMany({
      where: { id: userId, welcomeSentAt: null },
      data: { welcomeSentAt: new Date() },
    });
    return !existing && claimed.count === 1;
  }

  async getSavedSearches(userId: string): Promise<SavedSearch[]> {
    const client = await this.db();
    const rows = await client.savedSearch.findMany({
      where: { userId },
      orderBy: { createdAt: "desc" },
    });
    return rows.map(toSavedSearch);
  }

  async countSavedSearches(userId: string): Promise<number> {
    const client = await this.db();
    return client.savedSearch.count({ where: { userId } });
  }

  async createSavedSearch(
    input: Omit<SavedSearch, "id" | "createdAt" | "lastCheckedAt" | "newMatchesCount">,
  ): Promise<SavedSearch> {
    const client = await this.db();
    const row = await client.savedSearch.create({
      data: {
        id: `ss_${randomUUID()}`,
        userId: input.userId,
        title: input.title,
        queryString: input.queryString,
        filters: toJsonFilters(input.filters),
        notify: input.notify,
        seenListingIds: input.seenListingIds ?? [],
      },
    });
    return toSavedSearch(row);
  }

  async updateSavedSearch(
    userId: string,
    id: string,
    patch: Partial<Pick<SavedSearch, "notify" | "lastCheckedAt" | "newMatchesCount" | "seenListingIds">>,
  ): Promise<SavedSearch | null> {
    const client = await this.db();
    const data: {
      notify?: boolean;
      lastCheckedAt?: Date;
      newMatchesCount?: number;
      seenListingIds?: string[];
    } = {};

    if (patch.notify !== undefined) data.notify = patch.notify;
    if (patch.lastCheckedAt !== undefined) data.lastCheckedAt = new Date(patch.lastCheckedAt);
    if (patch.newMatchesCount !== undefined) data.newMatchesCount = patch.newMatchesCount;
    if (patch.seenListingIds !== undefined) data.seenListingIds = [...patch.seenListingIds];

    if (Object.keys(data).length > 0) {
      const updated = await client.savedSearch.updateMany({
        where: { id, userId },
        data,
      });
      if (updated.count === 0) return null;
    }

    const row = await client.savedSearch.findFirst({ where: { id, userId } });
    return row ? toSavedSearch(row) : null;
  }

  async deleteSavedSearch(userId: string, id: string): Promise<boolean> {
    const client = await this.db();
    const deleted = await client.savedSearch.deleteMany({ where: { id, userId } });
    return deleted.count > 0;
  }

  async listNotifySavedSearches(): Promise<SavedSearch[]> {
    const client = await this.db();
    const rows = await client.savedSearch.findMany({
      where: { notify: true },
      orderBy: { createdAt: "asc" },
    });
    return rows.map(toSavedSearch);
  }

  async listNotifications(userId: string): Promise<AppNotification[]> {
    const client = await this.db();
    const rows = await client.notification.findMany({
      where: { userId },
      orderBy: { createdAt: "desc" },
    });
    return rows.map(toAppNotification);
  }

  async createNotification(
    input: Omit<AppNotification, "id" | "createdAt" | "readAt">,
  ): Promise<AppNotification> {
    const client = await this.db();
    const row = await client.notification.create({
      data: {
        id: `ntf_${randomUUID()}`,
        userId: input.userId,
        kind: input.kind,
        title: input.title,
        body: input.body,
        href: input.href,
        imageUrl: input.imageUrl ?? null,
      },
    });
    return toAppNotification(row);
  }

  async markNotificationsRead(userId: string, ids?: string[]): Promise<number> {
    if (ids && ids.length === 0) return 0;
    const client = await this.db();
    const where: Prisma.NotificationWhereInput = { userId, readAt: null };
    if (ids) where.id = { in: ids };
    const updated = await client.notification.updateMany({
      where,
      data: { readAt: new Date() },
    });
    return updated.count;
  }

  async hasNotificationSince(userId: string, href: string, sinceIso: string): Promise<boolean> {
    const since = new Date(sinceIso);
    if (!Number.isFinite(since.getTime())) return false;
    const client = await this.db();
    const row = await client.notification.findFirst({
      where: { userId, href, createdAt: { gte: since } },
      select: { id: true },
    });
    return Boolean(row);
  }
}

export function createPrismaStore(client: PrismaClient): StoreContract {
  return new PrismaStore(client);
}
