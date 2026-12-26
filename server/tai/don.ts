/** Dồn quân của N người đầu tiên vào một chỗ ở biên viễn, để thử cảnh cả trăm đạo nhìn thấy nhau. Chạy sau gieo.ts, lúc máy chủ đang tắt. */
import { randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";
import pg from "pg";
import { START_RADIUS } from "@game/shared";
import { Terrain } from "../src/terrain.ts";
import { TICKETS, databaseUrl, type Ticket } from "./chung.ts";

const people = (JSON.parse(readFileSync(TICKETS, "utf8")) as Ticket[]).slice(0, Number(process.argv[2] ?? 800));
const sql = new pg.Client({ connectionString: databaseUrl });
await sql.connect();
const { rows: [land] } = await sql.query<{ seed: number }>("select seed from lands where id = 0");
const terrain = new Terrain([{ id: 0, seed: land!.seed, innerRadius: 0, outerRadius: START_RADIUS }]);
const [cx, cy] = terrain.nearest(-340, 210, (x, y) => {
  for (let dy = -10; dy <= 10; dy += 2) for (let dx = -10; dx <= 10; dx += 2) if (!terrain.onMainland(x + dx, y + dy)) return false;
  return true;
})!;
const spots = people.map(() => [cx + 0.5 + Math.round((Math.random() - 0.5) * 18), cy + 0.5 + Math.round((Math.random() - 0.5) * 18)]);
const army = JSON.stringify({ troops: { "sao_vot:1": 120 }, wounded: {}, task: { kind: "hold" }, load: null, food: 1e6, fedAt: Date.now() });
await sql.query("insert into units (id, player_id, kind, x, y, march, army) select i, p, 'army', x, y, null, $5::jsonb from unnest($1::uuid[], $2::uuid[], $3::float8[], $4::float8[]) t(i, p, x, y)",
  [people.map(() => randomUUID()), people.map((p) => p.id), spots.map((s) => s[0]), spots.map((s) => s[1]), army]);
await sql.query("update camps set away = away + 120 where player_id = any($1::uuid[])", [people.map((p) => p.id)]);
await sql.query(`insert into explored select p, bx, by, decode(repeat('ff', 128), 'hex') from unnest($1::uuid[]) p, generate_series($2::int, $3::int) bx, generate_series($4::int, $5::int) by on conflict (player_id, bx, by) do update set bits = excluded.bits`,
  [people.map((p) => p.id), Math.floor((cx - 20) / 320), Math.floor((cx + 20) / 320), Math.floor((cy - 20) / 320), Math.floor((cy + 20) / 320)]);
await sql.end();
console.log(`${people.length} đạo quân đang đứng quanh (${cx}, ${cy})`);
