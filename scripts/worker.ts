import { getWorkerIntervalMs } from "../src/server/config";
import { runRefresh } from "../src/server/jobs/refresh";

function loadEnvironment(): void {
  try {
    // Node 20.6+: подхватываем .env для локального запуска воркера.
    (process as NodeJS.Process & { loadEnvFile?: (path?: string) => void }).loadEnvFile?.(".env");
  } catch {
    // .env может отсутствовать — это нормально для demo.
  }
}

loadEnvironment();

let stopped = false;
let running = false;
let timer: ReturnType<typeof setInterval> | null = null;

async function tick(): Promise<void> {
  if (running || stopped) return;
  running = true;
  try {
    const result = await runRefresh();
    console.log(
      `[worker] проверено ${result.checked}, уведомлений ${result.notificationsCreated}, пропущено ${result.skipped}, demo=${result.demo}`,
    );
  } catch (error) {
    console.error("[worker] ошибка проверки сохранённых поисков:", error);
  } finally {
    running = false;
  }
}

function shutdown(signal: string): void {
  if (stopped) return;
  stopped = true;
  if (timer) clearInterval(timer);
  console.log(`[worker] получен ${signal}, останавливаюсь…`);
  process.exit(0);
}

process.on("SIGINT", () => shutdown("SIGINT"));
process.on("SIGTERM", () => shutdown("SIGTERM"));

console.log(`[worker] запущен, интервал ${getWorkerIntervalMs()} мс`);
void tick();
timer = setInterval(() => void tick(), getWorkerIntervalMs());
