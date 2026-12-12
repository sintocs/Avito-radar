import type { AppNotification, AuthUser, SavedSearch } from "../../lib/types";

/**
 * Контракты хранилищ. Реализации: demo-store.ts (JSON) и prisma-store.ts (PostgreSQL),
 * выбор — через getStore() в repositories/index.ts.
 */
export interface UserRepository {
  findUserByEmail(email: string): Promise<AuthUser | null>;
  findOrCreateUser(email: string): Promise<AuthUser>;
  getUserById(id: string): Promise<AuthUser | null>;
  claimWelcomeNotification(userId: string, title: string): Promise<boolean>;
}

export interface SavedSearchRepository {
  getSavedSearches(userId: string): Promise<SavedSearch[]>;
  countSavedSearches(userId: string): Promise<number>;
  createSavedSearch(input: Omit<SavedSearch, "id" | "createdAt" | "lastCheckedAt" | "newMatchesCount">): Promise<SavedSearch>;
  updateSavedSearch(
    userId: string,
    id: string,
    patch: Partial<Pick<SavedSearch, "notify" | "lastCheckedAt" | "newMatchesCount" | "seenListingIds">>,
  ): Promise<SavedSearch | null>;
  deleteSavedSearch(userId: string, id: string): Promise<boolean>;
  listNotifySavedSearches(): Promise<SavedSearch[]>;
}

export interface NotificationRepository {
  listNotifications(userId: string): Promise<AppNotification[]>;
  createNotification(input: Omit<AppNotification, "id" | "createdAt" | "readAt">): Promise<AppNotification>;
  markNotificationsRead(userId: string, ids?: string[]): Promise<number>;
  hasNotificationSince(userId: string, href: string, sinceIso: string): Promise<boolean>;
}

export type StoreContract = UserRepository & SavedSearchRepository & NotificationRepository;
