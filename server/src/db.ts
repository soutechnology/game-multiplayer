import { Kysely, PostgresDialect, type ColumnType, type Generated } from "kysely";
import pg from "pg";
import type { Faction, March, UnitKind } from "@game/shared";

type Json<T> = ColumnType<T, string | null, string | null>;

export interface Database {
  accounts: { id: Generated<string>; name: string; password_hash: string; created_at: Generated<Date> };
  sessions: { token_hash: Buffer; account_id: string; expires_at: Date };
  lands: { id: number; seed: number; inner_radius: number; outer_radius: number; opened_at: Generated<Date> };
  players: { id: string; faction: Faction; camp_x: number; camp_y: number };
  units: { id: Generated<string>; player_id: string; kind: UnitKind; x: number; y: number; march: Json<March | null> };
  explored: { player_id: string; bx: number; by: number; bits: Buffer };
  commands: { player_id: string; id: string; created_at: Generated<Date> };
}

export type Db = Kysely<Database>;

export function connect(databaseUrl: string): Db {
  const pool = new pg.Pool({ connectionString: databaseUrl, max: 10 });
  // Mất kết nối lúc rảnh: pool tự nối lại, chỉ cần không để tiến trình chết vì lỗi không ai bắt.
  pool.on("error", (error) => console.error("Mất kết nối PostgreSQL:", error.message));
  return new Kysely<Database>({ dialect: new PostgresDialect({ pool }) });
}
