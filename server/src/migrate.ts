import { fileURLToPath } from "node:url";
import { runner } from "node-pg-migrate";
import { config } from "./config.ts";

export async function migrate(databaseUrl: string): Promise<void> {
  await runner({
    databaseUrl,
    dir: fileURLToPath(new URL("../migrations", import.meta.url)),
    direction: "up",
    migrationsTable: "migrations",
    log: () => {},
  });
}

if (import.meta.main) {
  await migrate(config.databaseUrl);
  console.log("Cơ sở dữ liệu đã ở phiên bản mới nhất.");
}
