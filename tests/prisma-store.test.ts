import type {
  Notification as DbNotification,
  PrismaClient,
  SavedSearch as DbSavedSearch,
} from "@prisma/client";
import { describe, expect, it, vi } from "vitest";
import { demoStore, getStore, PrismaStore } from "../src/server/repositories";
import { toSavedSearch } from "../src/server/repositories/prisma-store";

function savedSearchRow(overrides: Partial<DbSavedSearch> = {}): DbSavedSearch {
  return {
    id: "ss_1",
    userId: "usr_1",
    title: "iPhone 13",
    queryString: "q=iPhone+13&maxPrice=45000",
    filters: { q: "iPhone 13", maxPrice: 45000, sort: "price_asc" },
    notify: true,
    createdAt: new Date("2026-04-01T10:00:00.000Z"),
    lastCheckedAt: new Date("2026-04-01T10:05:00.000Z"),
    newMatchesCount: 2,
    seenListingIds: ["lst-1", "lst-2"],
    ...overrides,
  };
}

function notificationRow(overrides: Partial<DbNotification> = {}): DbNotification {
  return {
    id: "ntf_1",
    userId: "usr_1",
    kind: "system",
    title: "Добро пожаловать",
    body: "Текст",
    href: "/saved",
    imageUrl: null,
    readAt: null,
    createdAt: new Date("2026-04-01T10:00:00.000Z"),
    ...overrides,
  };
}

function createMocks() {
  const user = {
    findUnique: vi.fn(),
    upsert: vi.fn(),
    updateMany: vi.fn(),
  };
  const savedSearch = {
    findMany: vi.fn(),
    count: vi.fn(),
    create: vi.fn(),
    updateMany: vi.fn(),
    findFirst: vi.fn(),
    deleteMany: vi.fn(),
  };
  const notification = {
    findFirst: vi.fn(),
    findMany: vi.fn(),
    create: vi.fn(),
    updateMany: vi.fn(),
  };
  const client = { user, savedSearch, notification } as unknown as PrismaClient;
  return { client, user, savedSearch, notification };
}

describe("PrismaStore: пользователи", () => {
  it("findOrCreateUser нормализует email и делает upsert с usr_ id", async () => {
    const { client, user } = createMocks();
    user.upsert.mockResolvedValue({ id: "usr_db", email: "user@example.com", name: null });
    const store = new PrismaStore(client);

    const result = await store.findOrCreateUser("  User@Example.COM ");

    expect(user.upsert).toHaveBeenCalledWith({
      where: { email: "user@example.com" },
      update: {},
      create: {
        id: expect.stringMatching(/^usr_[0-9a-f-]{36}$/),
        email: "user@example.com",
      },
      select: { id: true, email: true, name: true },
    });
    expect(result).toEqual({ id: "usr_db", email: "user@example.com", name: undefined });
  });

  it("findUserByEmail/getUserById возвращают AuthUser или null", async () => {
    const { client, user } = createMocks();
    const store = new PrismaStore(client);
    user.findUnique
      .mockResolvedValueOnce({ id: "usr_1", email: "a@example.com", name: "Анна" })
      .mockResolvedValueOnce(null);

    await expect(store.findUserByEmail("A@Example.com ")).resolves.toEqual({
      id: "usr_1",
      email: "a@example.com",
      name: "Анна",
    });
    expect(user.findUnique).toHaveBeenCalledWith({
      where: { email: "a@example.com" },
      select: { id: true, email: true, name: true },
    });

    await expect(store.getUserById("missing")).resolves.toBeNull();
    expect(user.findUnique).toHaveBeenLastCalledWith({
      where: { id: "missing" },
      select: { id: true, email: true, name: true },
    });
  });

  it("claimWelcomeNotification атомарно claim-ит через updateMany", async () => {
    const { client, notification, user } = createMocks();
    const store = new PrismaStore(client);

    notification.findFirst.mockResolvedValue(null);
    user.updateMany.mockResolvedValueOnce({ count: 1 }).mockResolvedValueOnce({ count: 0 });

    await expect(store.claimWelcomeNotification("usr_1", "Welcome")).resolves.toBe(true);
    expect(user.updateMany).toHaveBeenCalledWith({
      where: { id: "usr_1", welcomeSentAt: null },
      data: { welcomeSentAt: expect.any(Date) },
    });

    await expect(store.claimWelcomeNotification("usr_1", "Welcome")).resolves.toBe(false);
  });

  it("claimWelcomeNotification не дублирует legacy welcome", async () => {
    const { client, notification, user } = createMocks();
    const store = new PrismaStore(client);
    notification.findFirst.mockResolvedValue({ id: "ntf_legacy" });
    user.updateMany.mockResolvedValue({ count: 1 });

    await expect(store.claimWelcomeNotification("usr_1", "Welcome")).resolves.toBe(false);
    expect(notification.findFirst).toHaveBeenCalledWith({
      where: { userId: "usr_1", kind: "system", title: "Welcome" },
      select: { id: true },
    });
  });
});

describe("PrismaStore: сохранённые поиски", () => {
  it("getSavedSearches фильтрует по userId и сериализует filters/даты/seen", async () => {
    const { client, savedSearch } = createMocks();
    savedSearch.findMany.mockResolvedValue([savedSearchRow()]);
    const store = new PrismaStore(client);

    const result = await store.getSavedSearches("usr_1");

    expect(savedSearch.findMany).toHaveBeenCalledWith({
      where: { userId: "usr_1" },
      orderBy: { createdAt: "desc" },
    });
    expect(result).toHaveLength(1);
    expect(result[0]).toMatchObject({
      id: "ss_1",
      userId: "usr_1",
      createdAt: "2026-04-01T10:00:00.000Z",
      lastCheckedAt: "2026-04-01T10:05:00.000Z",
      seenListingIds: ["lst-1", "lst-2"],
    });
    expect(result[0].filters).toMatchObject({ q: "iPhone 13", maxPrice: 45000, sort: "price_asc" });
  });

  it("createSavedSearch сохраняет seenListingIds и фильтры JSON", async () => {
    const { client, savedSearch } = createMocks();
    savedSearch.create.mockResolvedValue(savedSearchRow());
    const store = new PrismaStore(client);

    const result = await store.createSavedSearch({
      userId: "usr_1",
      title: "iPhone 13",
      queryString: "q=iPhone+13&maxPrice=45000",
      filters: { q: "iPhone 13", maxPrice: 45000 },
      notify: true,
      seenListingIds: ["ext-1"],
    });

    expect(savedSearch.create).toHaveBeenCalledWith({
      data: expect.objectContaining({
        id: expect.stringMatching(/^ss_[0-9a-f-]{36}$/),
        userId: "usr_1",
        notify: true,
        seenListingIds: ["ext-1"],
        filters: expect.objectContaining({ q: "iPhone 13", maxPrice: 45000 }),
      }),
    });
    expect(result.seenListingIds).toEqual(["lst-1", "lst-2"]);
  });

  it("updateSavedSearch/deleteSavedSearch всегда ограничены userId (IDOR)", async () => {
    const { client, savedSearch } = createMocks();
    savedSearch.updateMany.mockResolvedValue({ count: 1 });
    savedSearch.findFirst.mockResolvedValue(savedSearchRow({ notify: false }));
    savedSearch.deleteMany.mockResolvedValue({ count: 1 });
    const store = new PrismaStore(client);

    const updated = await store.updateSavedSearch("usr_1", "ss_1", {
      notify: false,
      lastCheckedAt: "2026-04-02T09:00:00.000Z",
      newMatchesCount: 5,
      seenListingIds: ["lst-3"],
    });

    expect(savedSearch.updateMany).toHaveBeenCalledWith({
      where: { id: "ss_1", userId: "usr_1" },
      data: {
        notify: false,
        lastCheckedAt: new Date("2026-04-02T09:00:00.000Z"),
        newMatchesCount: 5,
        seenListingIds: ["lst-3"],
      },
    });
    expect(savedSearch.findFirst).toHaveBeenCalledWith({ where: { id: "ss_1", userId: "usr_1" } });
    expect(updated?.notify).toBe(false);

    await expect(store.deleteSavedSearch("usr_1", "ss_1")).resolves.toBe(true);
    expect(savedSearch.deleteMany).toHaveBeenCalledWith({ where: { id: "ss_1", userId: "usr_1" } });
  });

  it("updateSavedSearch возвращает null при чужом id и не читает запись", async () => {
    const { client, savedSearch } = createMocks();
    savedSearch.updateMany.mockResolvedValue({ count: 0 });
    const store = new PrismaStore(client);

    await expect(store.updateSavedSearch("usr_2", "ss_1", { notify: false })).resolves.toBeNull();
    expect(savedSearch.updateMany).toHaveBeenCalledWith({
      where: { id: "ss_1", userId: "usr_2" },
      data: { notify: false },
    });
    expect(savedSearch.findFirst).not.toHaveBeenCalled();
  });

  it("update без полей просто читает запись по userId", async () => {
    const { client, savedSearch } = createMocks();
    savedSearch.findFirst.mockResolvedValue(savedSearchRow());
    const store = new PrismaStore(client);

    const result = await store.updateSavedSearch("usr_1", "ss_1", {});
    expect(savedSearch.updateMany).not.toHaveBeenCalled();
    expect(savedSearch.findFirst).toHaveBeenCalledWith({ where: { id: "ss_1", userId: "usr_1" } });
    expect(result?.id).toBe("ss_1");
  });
});

describe("PrismaStore: уведомления", () => {
  it("createNotification/listNotifications работают в рамках userId", async () => {
    const { client, notification } = createMocks();
    notification.create.mockResolvedValue(notificationRow());
    notification.findMany.mockResolvedValue([notificationRow()]);
    const store = new PrismaStore(client);

    const created = await store.createNotification({
      userId: "usr_1",
      kind: "system",
      title: "Добро пожаловать",
      body: "Текст",
      href: "/saved",
    });
    expect(notification.create).toHaveBeenCalledWith({
      data: expect.objectContaining({
        id: expect.stringMatching(/^ntf_[0-9a-f-]{36}$/),
        userId: "usr_1",
        kind: "system",
        imageUrl: null,
      }),
    });
    expect(created.readAt).toBeNull();

    await store.listNotifications("usr_1");
    expect(notification.findMany).toHaveBeenCalledWith({
      where: { userId: "usr_1" },
      orderBy: { createdAt: "desc" },
    });
  });

  it("markNotificationsRead ограничивает updateMany userId/ids", async () => {
    const { client, notification } = createMocks();
    notification.updateMany.mockResolvedValue({ count: 2 });
    const store = new PrismaStore(client);

    await expect(store.markNotificationsRead("usr_1", ["ntf_1", "ntf_2"])).resolves.toBe(2);
    expect(notification.updateMany).toHaveBeenCalledWith({
      where: { userId: "usr_1", readAt: null, id: { in: ["ntf_1", "ntf_2"] } },
      data: { readAt: expect.any(Date) },
    });

    await expect(store.markNotificationsRead("usr_1", [])).resolves.toBe(0);
    expect(notification.updateMany).toHaveBeenCalledTimes(1);
  });

  it("hasNotificationSince проверяет userId/href/дату", async () => {
    const { client, notification } = createMocks();
    notification.findFirst
      .mockResolvedValueOnce({ id: "ntf_1" })
      .mockResolvedValueOnce(null);
    const store = new PrismaStore(client);

    await expect(store.hasNotificationSince("usr_1", "/saved", "2026-04-01T00:00:00.000Z")).resolves.toBe(true);
    expect(notification.findFirst).toHaveBeenCalledWith({
      where: {
        userId: "usr_1",
        href: "/saved",
        createdAt: { gte: new Date("2026-04-01T00:00:00.000Z") },
      },
      select: { id: true },
    });
    await expect(store.hasNotificationSince("usr_1", "/saved", "not-a-date")).resolves.toBe(false);
  });
});

describe("PrismaStore: mapping и выбор store", () => {
  it("toSavedSearch корректно маппит JSON и ISO-даты", () => {
    const mapped = toSavedSearch(savedSearchRow());
    expect(mapped.filters.maxPrice).toBe(45000);
    expect(mapped.createdAt).toBe("2026-04-01T10:00:00.000Z");
    expect(mapped.seenListingIds).toEqual(["lst-1", "lst-2"]);
  });

  it("getStore выбирает demoStore для demo и PrismaStore для database", () => {
    const previous = process.env.DATA_MODE;
    try {
      delete process.env.DATA_MODE;
      expect(getStore()).toBe(demoStore);

      process.env.DATA_MODE = "database";
      expect(getStore()).toBeInstanceOf(PrismaStore);
      expect(getStore()).not.toBe(demoStore);
    } finally {
      if (previous === undefined) delete process.env.DATA_MODE;
      else process.env.DATA_MODE = previous;
    }
  });
});
