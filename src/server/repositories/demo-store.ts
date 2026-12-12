import { createHash, randomUUID } from "node:crypto";
import { mkdir, readFile, rename, writeFile } from "node:fs/promises";
import path from "node:path";
import type { AppNotification, AuthUser, SavedSearch } from "../../lib/types";
import type { StoreContract } from "./contracts";

interface StoredUser extends AuthUser {
  createdAt: string;
  welcomeSentAt?: string;
}

interface DemoState {
  users: StoredUser[];
  savedSearches: SavedSearch[];
  notifications: AppNotification[];
}

interface StoreRuntime {
  state: DemoState | null;
  queue: Promise<unknown>;
  memoryOnly: boolean;
}

type GlobalWithStore = typeof globalThis & {
  __avitoRadarDemoStore?: StoreRuntime;
};

function runtime(): StoreRuntime {
  const globalStore = globalThis as GlobalWithStore;
  if (!globalStore.__avitoRadarDemoStore) {
    globalStore.__avitoRadarDemoStore = { state: null, queue: Promise.resolve(), memoryOnly: false };
  }
  return globalStore.__avitoRadarDemoStore;
}

function emptyState(): DemoState {
  return { users: [], savedSearches: [], notifications: [] };
}

function stateFilePath(): string {
  const configured = process.env.DEMO_STATE_PATH?.trim();
  if (configured) return path.isAbsolute(configured) ? configured : path.join(process.cwd(), configured);
  return path.join(process.cwd(), ".data", "demo-state.json");
}

function normalizeSavedSearch(search: SavedSearch): SavedSearch {
  return {
    ...search,
    seenListingIds: Array.isArray(search.seenListingIds)
      ? search.seenListingIds.filter((id): id is string => typeof id === "string")
      : [],
  };
}

function sanitizeState(raw: unknown): DemoState {
  if (!raw || typeof raw !== "object") return emptyState();
  const record = raw as Record<string, unknown>;
  const users = Array.isArray(record.users)
    ? record.users.filter(
        (item): item is StoredUser =>
          Boolean(item) &&
          typeof item === "object" &&
          typeof (item as StoredUser).id === "string" &&
          typeof (item as StoredUser).email === "string",
      )
    : [];
  const savedSearches = Array.isArray(record.savedSearches)
    ? record.savedSearches
        .filter(
          (item): item is SavedSearch =>
            Boolean(item) &&
            typeof item === "object" &&
            typeof (item as SavedSearch).id === "string" &&
            typeof (item as SavedSearch).userId === "string",
        )
        .map(normalizeSavedSearch)
    : [];
  const notifications = Array.isArray(record.notifications)
    ? record.notifications.filter(
        (item): item is AppNotification =>
          Boolean(item) &&
          typeof item === "object" &&
          typeof (item as AppNotification).id === "string" &&
          typeof (item as AppNotification).userId === "string",
      )
    : [];
  return { users, savedSearches, notifications };
}

async function getState(): Promise<DemoState> {
  const store = runtime();
  if (store.state) return store.state;
  try {
    const raw = await readFile(stateFilePath(), "utf8");
    store.state = sanitizeState(JSON.parse(raw));
  } catch {
    store.state = emptyState();
  }
  return store.state;
}

async function persist(state: DemoState): Promise<void> {
  const store = runtime();
  if (store.memoryOnly) return;
  const filePath = stateFilePath();
  const tempPath = `${filePath}.${process.pid}.${Date.now()}.tmp`;
  try {
    await mkdir(path.dirname(filePath), { recursive: true });
    await writeFile(tempPath, JSON.stringify(state, null, 2), "utf8");
    await rename(tempPath, filePath);
  } catch {
    store.memoryOnly = true;
    console.warn("Демо-хранилище недоступно для записи — переключаюсь на память процесса.");
  }
}

async function readState(): Promise<DemoState> {
  const store = runtime();
  await store.queue;
  return getState();
}

async function mutate<T>(operation: (state: DemoState) => T | Promise<T>): Promise<T> {
  const store = runtime();
  const run = store.queue.then(async () => {
    const state = await getState();
    const result = await operation(state);
    await persist(state);
    return result;
  });
  store.queue = run.then(
    () => undefined,
    () => undefined,
  );
  return run;
}

function userIdForEmail(email: string): string {
  return `usr_${createHash("sha256").update(email).digest("hex").slice(0, 16)}`;
}

/**
 * Демо-хранилище пользователей, сохранённых поисков и уведомлений.
 * Атомарная запись JSON + безопасный fallback в память. Интерфейс совместим
 * с будущей заменой на Prisma-репозиторий.
 */
export const demoStore: StoreContract = {
  async findUserByEmail(email: string): Promise<AuthUser | null> {
    const normalized = email.trim().toLowerCase();
    const state = await readState();
    const user = state.users.find((item) => item.email === normalized);
    return user ? { id: user.id, email: user.email, name: user.name } : null;
  },

  async findOrCreateUser(email: string): Promise<AuthUser> {
    const normalized = email.trim().toLowerCase();
    return mutate((state) => {
      const existing = state.users.find((item) => item.email === normalized);
      if (existing) return { id: existing.id, email: existing.email, name: existing.name };
      const user: StoredUser = {
        id: userIdForEmail(normalized),
        email: normalized,
        createdAt: new Date().toISOString(),
      };
      state.users.push(user);
      return { id: user.id, email: user.email, name: user.name };
    });
  },

  async getUserById(id: string): Promise<AuthUser | null> {
    const state = await readState();
    const user = state.users.find((item) => item.id === id);
    return user ? { id: user.id, email: user.email, name: user.name } : null;
  },

  /**
   * Атомарно «занимает» одно приветственное уведомление на пользователя.
   * Учитывает и welcomeSentAt, и уже существующее system-уведомление с тем же title.
   */
  async claimWelcomeNotification(userId: string, title: string): Promise<boolean> {
    return mutate((state) => {
      const user = state.users.find((item) => item.id === userId);
      if (!user) return false;
      const alreadyNotified = state.notifications.some(
        (notification) =>
          notification.userId === userId &&
          notification.kind === "system" &&
          notification.title === title,
      );
      if (user.welcomeSentAt || alreadyNotified) {
        if (!user.welcomeSentAt) user.welcomeSentAt = new Date().toISOString();
        return false;
      }
      user.welcomeSentAt = new Date().toISOString();
      return true;
    });
  },

  async getSavedSearches(userId: string): Promise<SavedSearch[]> {
    const state = await readState();
    return state.savedSearches
      .filter((search) => search.userId === userId)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      .map(normalizeSavedSearch);
  },

  async countSavedSearches(userId: string): Promise<number> {
    const state = await readState();
    return state.savedSearches.filter((search) => search.userId === userId).length;
  },

  async createSavedSearch(input: Omit<SavedSearch, "id" | "createdAt" | "lastCheckedAt" | "newMatchesCount">): Promise<SavedSearch> {
    return mutate((state) => {
      const now = new Date().toISOString();
      const search: SavedSearch = normalizeSavedSearch({
        ...input,
        id: `ss_${randomUUID()}`,
        createdAt: now,
        lastCheckedAt: now,
        newMatchesCount: 0,
        seenListingIds: Array.isArray(input.seenListingIds) ? input.seenListingIds : [],
      });
      state.savedSearches.push(search);
      return search;
    });
  },

  async updateSavedSearch(
    userId: string,
    id: string,
    patch: Partial<Pick<SavedSearch, "notify" | "lastCheckedAt" | "newMatchesCount" | "seenListingIds">>,
  ): Promise<SavedSearch | null> {
    return mutate((state) => {
      const search = state.savedSearches.find((item) => item.id === id && item.userId === userId);
      if (!search) return null;
      Object.assign(search, patch);
      return normalizeSavedSearch(search);
    });
  },

  async deleteSavedSearch(userId: string, id: string): Promise<boolean> {
    return mutate((state) => {
      const index = state.savedSearches.findIndex((item) => item.id === id && item.userId === userId);
      if (index < 0) return false;
      state.savedSearches.splice(index, 1);
      return true;
    });
  },

  async listNotifySavedSearches(): Promise<SavedSearch[]> {
    const state = await readState();
    return state.savedSearches.filter((search) => search.notify).map(normalizeSavedSearch);
  },

  async listNotifications(userId: string): Promise<AppNotification[]> {
    const state = await readState();
    return state.notifications
      .filter((notification) => notification.userId === userId)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  },

  async createNotification(
    input: Omit<AppNotification, "id" | "createdAt" | "readAt">,
  ): Promise<AppNotification> {
    return mutate((state) => {
      const notification: AppNotification = {
        ...input,
        id: `ntf_${randomUUID()}`,
        createdAt: new Date().toISOString(),
        readAt: null,
      };
      state.notifications.push(notification);
      return notification;
    });
  },

  async markNotificationsRead(userId: string, ids?: string[]): Promise<number> {
    return mutate((state) => {
      const now = new Date().toISOString();
      let updated = 0;
      for (const notification of state.notifications) {
        if (notification.userId !== userId || notification.readAt) continue;
        if (ids && !ids.includes(notification.id)) continue;
        notification.readAt = now;
        updated += 1;
      }
      return updated;
    });
  },

  async hasNotificationSince(userId: string, href: string, sinceIso: string): Promise<boolean> {
    const state = await readState();
    return state.notifications.some(
      (notification) =>
        notification.userId === userId &&
        notification.href === href &&
        notification.createdAt >= sinceIso,
    );
  },
};
