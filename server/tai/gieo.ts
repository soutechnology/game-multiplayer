/** Tạo sẵn một thế giới đông người trong cơ sở dữ liệu thử tải, ghi vé vào cửa của họ ra tệp cho dan.ts dùng. */
import { randomBytes } from "node:crypto";
import { writeFileSync } from "node:fs";
import pg from "pg";
import { FACTIONS, LEADERS, ORIGINS } from "@game/shared";
import { hashToken } from "../src/auth.ts";
import { connect } from "../src/db.ts";
import { migrate } from "../src/migrate.ts";
import { World } from "../src/world.ts";
import { branchesIn, schemaOf } from "../src/worlds.ts";
import { TICKETS, databaseUrl } from "./chung.ts";

const want = Number(process.argv[2] ?? 1_000);
/** Số người trong mỗi liên minh. Bảy phần mười số người chơi có liên minh. */
const CREW = 40;

const db = connect(databaseUrl);
const sql = new pg.Client({ connectionString: databaseUrl });
await sql.connect();
await sql.query("drop schema public cascade; create schema public");
for (const world of await branchesIn(db)) await sql.query(`drop schema ${schemaOf(world)} cascade`);
await migrate(databaseUrl);
await sql.query("insert into lands (id, seed, inner_radius, outer_radius) values (0, 20261225, 0, 680)");

// Đăng ký bằng đúng đường của game, chỉ bỏ bước băm mật khẩu, nên cũng đo được thế giới hết chỗ ở người thứ mấy.
const world = await World.load(db);
const began = performance.now();
let made = 0;
let slowest = 0;
const full = new Map<string, string>();
while (made < want && full.size < FACTIONS.length) {
  for (const [i, faction] of FACTIONS.entries()) {
    if (made >= want) break;
    const from = performance.now();
    try {
      await world.register(`tai${made}`, "khong-dang-nhap-duoc", faction, ORIGINS[made % ORIGINS.length]!, LEADERS[(made + i) % LEADERS.length]!);
      made++;
      full.delete(faction);
    } catch (error) {
      full.set(faction, (error as Error).message);
    }
    slowest = Math.max(slowest, performance.now() - from);
  }
  if (made % 500 < FACTIONS.length) console.log(`${made} người, ${Math.round((performance.now() - began) / 1_000)} giây, lượt chậm nhất ${Math.round(slowest)} ms`);
}
if (full.size) console.log(`Dừng ở ${made} người:`, Object.fromEntries(full));
await db.destroy();

// Trại cỡ giữa mùa: ba đạo, đủ lính và lương để ra ngoài liên tục.
await sql.query(`update camps set food = 5e6, wood = 5e6, stone = 5e6, flint = 1e5, stamina = 100,
  buildings = jsonb_set(jsonb_set(buildings, '{trai_bo,level}', '3'), '{nha_lien_minh,level}', '1'),
  craft = jsonb_set(craft, '{ranks,quay_quan}', '18'), troops = '{"sao_vot:1": 600}'`);
// Mỗi người đã dò được một khoảng quanh trại.
await sql.query(`insert into explored select p.id, bx, by, decode(repeat('ff', 128), 'hex') from players p
  cross join lateral generate_series(floor((p.camp_x - 100) / 320.0)::int, floor((p.camp_x + 100) / 320.0)::int) bx
  cross join lateral generate_series(floor((p.camp_y - 100) / 320.0)::int, floor((p.camp_y + 100) / 320.0)::int) by
  on conflict (player_id, bx, by) do update set bits = excluded.bits`);
await sql.query(`with crews as (
    select id, faction, (row_number() over (partition by faction order by atan2(camp_y, camp_x), id) - 1) / ${CREW} as crew,
      (row_number() over (partition by faction order by atan2(camp_y, camp_x), id) - 1) % ${CREW} as seat from players
  ), made as (
    insert into alliances (id, name, tag, color, faction, open, treasury, levels)
    select uuidv7(), 'Hội ' || faction || ' ' || crew, left(faction, 1) || crew, 0, faction, true,
      '{"luong":0,"go":0,"da":0,"quang":0}', '{"khai_thac":0,"luyen_binh":0,"nghien_cuu":0,"cam_co":0}'
    from crews where crew % 10 < 7 group by faction, crew returning id, name
  )
  insert into alliance_members (player_id, alliance_id, rank, given, day, given_today)
  select c.id, m.id, case when seat = 0 then 'chu' else 'thanh_vien' end, 0, 0, 0 from crews c join made m on m.name = 'Hội ' || c.faction || ' ' || c.crew`);

const { rows } = await sql.query<{ id: string; camp_x: number; camp_y: number }>("select id, camp_x, camp_y from players order by id");
const tickets = rows.map(({ id, camp_x, camp_y }) => ({ token: randomBytes(32).toString("base64url"), id, x: camp_x, y: camp_y }));
for (let i = 0; i < tickets.length; i += 1_000) {
  const part = tickets.slice(i, i + 1_000);
  await sql.query("insert into sessions select h, a, now() + interval '30 days' from unnest($1::bytea[], $2::uuid[]) t(h, a)", [part.map((t) => hashToken(t.token)), part.map((t) => t.id)]);
}
await sql.query("analyze");
writeFileSync(TICKETS, JSON.stringify(tickets));
await sql.end();
console.log(`Xong: ${tickets.length} người, vé ở ${TICKETS}`);
process.exit(0);
