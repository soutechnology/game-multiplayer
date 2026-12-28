import { fileURLToPath } from "node:url";
import { runner } from "node-pg-migrate";
import { config } from "./config.ts";
import { schemaOf } from "./worlds.ts";

export async function migrate(databaseUrl: string, world = 1): Promise<void> {
  await runner({
    databaseUrl,
    dir: fileURLToPath(new URL("../migrations", import.meta.url)),
    direction: "up",
    migrationsTable: "migrations",
    // Hai nhánh làm song song có thể gộp ngược thứ tự số, nên tệp số nhỏ hơn mà tới sau vẫn phải chạy được.
    checkOrder: false,
    log: () => {},
    ...(world > 1 && { schema: schemaOf(world), createSchema: true, migrationsSchema: schemaOf(world) }),
  });
}

if (import.meta.main) {
  await migrate(config.databaseUrl);
  console.log("Cơ sở dữ liệu đã ở phiên bản mới nhất.");
}
