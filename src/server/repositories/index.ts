import { getDataMode } from "../config";
import type { StoreContract } from "./contracts";
import { demoStore } from "./demo-store";
import { PrismaStore } from "./prisma-store";

export type { StoreContract } from "./contracts";
export { demoStore } from "./demo-store";
export { PrismaStore, createPrismaStore } from "./prisma-store";

let prismaStore: StoreContract | null = null;

/**
 * Единая точка выбора хранилища пользовательских данных.
 * demo (по умолчанию) — file-store; database — PrismaStore.
 * PrismaStore не импортирует @prisma/client в runtime и подключает клиент
 * только при первом вызове метода, поэтому demo/tests не требуют БД.
 */
export function getStore(): StoreContract {
  if (getDataMode() === "database") {
    if (!prismaStore) prismaStore = new PrismaStore();
    return prismaStore;
  }
  return demoStore;
}
