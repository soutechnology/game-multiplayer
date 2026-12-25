import { randomUUID } from "node:crypto";
import { readFileSync, readdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { afterAll, beforeAll, expect, it } from "vitest";
import pg from "pg";
import { BARRACKS, BUILDING, BUILDINGS, CRAFTS, SETTINGS, batchLimit, buildingShare, campRow, campScale, gatherBonus, levelRow, marksOf, settle, wardCapacity, type Building, type CampState } from "@game/shared";
import { rowToCamp } from "../src/db.ts";
import { databaseUrl } from "./device.ts";

/**
 * Chuyển trại của bản cũ, lớn lên theo cấp nhà, sang năm nghề.
 * Mọi thứ nằm trong một giao dịch không bao giờ được ghi lại, nên bài này không để lại gì trong cơ sở dữ liệu.
 */
const dir = new URL("../migrations/", import.meta.url);
const files = readdirSync(fileURLToPath(dir)).sort();
const at = files.findIndex((f) => f.includes("lam_gi_gioi_nay"));
const [up, down] = readFileSync(new URL(files[at]!, dir), "utf8").split("-- Down Migration") as [string, string];
const db = new pg.Client({ connectionString: databaseUrl });

const NOW = Date.now();
/** Trại đúng như bản cũ lưu: level là cấp nhà từ 0 tới 25. */
async function old(name: string, main: number, levels: Partial<Record<Building, number>>, more: { economy?: number; jobs?: object[]; war?: object; claimed?: string[] } = {}): Promise<string> {
  const { rows: [{ id }] } = await db.query("insert into accounts (name, password_hash) values ($1, 'x') returning id", [name]);
  await db.query("insert into players (id, faction, camp_x, camp_y, origin, leader) values ($1, 'sa_lu', (select count(*) from players), 0, 'hai_luom', 'le_hai_trieu')", [id]);
  const buildings = Object.fromEntries(BUILDINGS.map((b) => [b, { level: b === "nha_chinh" ? main : (levels[b] ?? 0), x: BUILDING[b].at[0], y: BUILDING[b].at[1] }]));
  const row = {
    player_id: id, at: new Date(NOW), seen_at: new Date(NOW), food: 1234, wood: 5, stone: 6, flint: 7, people: 900, away: 3, stamina: 100, speedup_minutes: 12, tier: 3, economy: more.economy ?? 0,
    buildings: JSON.stringify(buildings), troops: '{"vach_da:3": 321}', wounded: '{"cung_bup:1": 4}', jobs: JSON.stringify(more.jobs ?? []),
    stats: JSON.stringify({ trained: 9, trainedTier2: 1, healed: 2, wins: 3, bestBeast: 4, trips: 5, scouted: 6, armiesOut: 1, web: 1, mobile: 0 }),
    claimed: JSON.stringify(more.claimed ?? []), gather: '{"day": 0, "count": 0}', gems: 8, war: JSON.stringify(more.war ?? {}),
  };
  const keys = Object.keys(row);
  await db.query(`insert into camps (${keys.join()}) values (${keys.map((_, i) => `$${i + 1}`).join()})`, Object.values(row));
  return id;
}
async function load(id: string): Promise<CampState> {
  const { rows: [row] } = await db.query("select * from camps where player_id = $1", [id]);
  return rowToCamp(row, { region: "moc_khe", since: 0, leader: "le_hai_trieu", bornAt: 0 });
}
const job = (kind: string, more: object) => ({ id: randomUUID(), kind, startAt: NOW, endAt: NOW + 3_600_000, paid: {}, ...more });

beforeAll(async () => {
  await db.connect();
  await db.query("begin");
  await db.query("create schema trai_cu");
  await db.query("set local search_path = trai_cu");
  for (const file of files.slice(0, at)) await db.query(readFileSync(new URL(file, dir), "utf8").split("-- Down Migration")[0]!);
});
afterAll(async () => {
  await db.query("rollback");
  await db.end();
});

it("mọi cấp nhà cũ đổi sang mà không yếu đi, tài sản và quân còn nguyên, quay lui rồi chạy lại vẫn được", async () => {
  const camps: { id: string; main: number; level: number }[] = [];
  const studied = (main: number) => Math.min(10, Math.floor(main / 3));
  for (let main = 1; main <= 25; main++) for (const level of new Set([1, Math.ceil(main / 2), Math.max(1, main - 2), main])) {
    camps.push({ main, level, id: await old(`Trại ${main}-${level}`, main, Object.fromEntries(BUILDINGS.map((b) => [b, level])), { economy: studied(main) }) });
  }
  const razed = await old("Bị Hủy", 1, {}, { war: { best: { nha_chinh: 15, ruong: 15, trai_bo: 6 }, command: { level: 15, until: NOW + 1e9 }, shieldUntil: 77 } });
  const busy = await old("Đang Bận", 9, { ruong: 9, hoc_vien: 5, trai_bo: 9 }, { economy: 1, jobs: [
    job("build", { building: "nha_chinh" }), job("build", { building: "kho" }), job("study", { study: "doi_song" }), job("study", { study: "bac_linh" }),
    job("train", { barracks: "trai_bo", branch: "vach_da", tier: 1, count: 10 }),
  ] });
  const learner = await old("Tân Thủ", 3, { ruong: 1 }, { claimed: ["ruong_1", "xuong_go_1", "tuong_1", "nha_chinh_2", "trai_bo_1", "trained_20", "wins_1", "trips_1", "trai_bo_2", "tuong_2", "benh_xa_1"] });
  await db.query(`insert into server_settings (key, value) values ('vien_tro', '{"trips": 2, "fee": 0.1, "level": 13}')`);
  await db.query(`insert into setting_changes (key, version, admin_name, note, before, after, at) values ('vien_tro', 1, 'a', '', '{"trips": 1, "fee": 0.05, "level": 10}', '{"trips": 2, "fee": 0.1, "level": 13}', now())`);
  await db.query("insert into rank_weeks (player_id, week, base, peak) select player_id, 1, 100000, 100000 from camps");

  await db.query(up);
  for (const { id, main, level } of camps) {
    const camp = await load(id);
    const what = `Lều cấp ${main}, nhà cấp ${level}`;
    const was = levelRow(level);
    expect(campScale(camp), what).toBeGreaterThanOrEqual(main);
    expect(campRow(camp).output * buildingShare(camp, "ruong"), what).toBeGreaterThanOrEqual(was.output);
    expect(campRow(camp).trip * buildingShare(camp, "kho"), what).toBeGreaterThanOrEqual(was.trip);
    expect(campRow(camp).capacity * buildingShare(camp, "tuong"), what).toBeGreaterThanOrEqual(was.capacity);
    expect(wardCapacity(camp), what).toBeGreaterThanOrEqual(was.capacity);
    for (const b of BARRACKS) expect(batchLimit(camp, b), what).toBeGreaterThanOrEqual(Math.floor(was.capacity * 0.25));
    expect(gatherBonus(camp, "hai_luom", null, "da"), what).toBeGreaterThanOrEqual(1 + 0.03 * studied(main) - 1e-9);
    expect(Math.max(...CRAFTS.map((c) => camp.craft.ranks[c]))).toBeLessThanOrEqual(20);
    expect(camp).toMatchObject({
      resources: { luong: 1234, go: 5, da: 6, quang: 7 }, people: 900, away: 3, tier: 3, gems: 8, speedupMinutes: 12,
      troops: { "vach_da:3": 321 }, wounded: { "cung_bup:1": 4 }, stats: { trained: 9, scouted: 6, tidied: 0, friends: 0 },
    });
    expect(camp.craft.resplit).toBe(marksOf(camp) > 0);
    // Chạy tiếp được bằng luật mới.
    settle(camp, NOW + 7_200_000, true);
    expect(camp.resources.go).toBeGreaterThan(5);
  }

  const lost = await load(razed);
  expect(marksOf(lost)).toBe(30);
  expect(lost.war).toMatchObject({ best: { ruong: 3, trai_bo: 1 }, shieldUntil: 77 });
  expect(lost.war).not.toHaveProperty("command");
  expect(lost.war.best).not.toHaveProperty("nha_chinh");

  // Lều đang lên cấp 10 và bài đời sống thì tính là xong. Nhà mới đang dựng, bài học bậc lính và mẻ lính thì chạy tiếp.
  const working = await load(busy);
  expect(marksOf(working)).toBe(18);
  expect(working.craft.ranks.hai_luom).toBeGreaterThanOrEqual(4);
  expect(working.buildings.hoc_vien.level).toBe(3);
  expect(working.jobs.map((j) => j.kind)).toEqual(["build", "study", "train"]);
  settle(working, NOW + 7_200_000, true);
  expect(working).toMatchObject({ tier: 4, jobs: [], buildings: { kho: { level: 1 } }, troops: { "vach_da:1": 10 } });

  // Đã nhận hết chương 1 cũ thì chương 1 mới coi như xong, các chương sau chỉ giữ những việc còn trùng.
  expect([...(await load(learner)).claimed].sort()).toEqual(["benh_xa_1", "marks_1", "marks_2", "ruong_1", "trai_bo_1", "trained_20", "trips_1", "tuong_1", "wins_1", "xuong_go_1"]);

  expect(SETTINGS.vien_tro.parse((await db.query("select value from server_settings where key = 'vien_tro'")).rows[0].value)).toEqual({ trips: 2, fee: 0.1, marks: 24 });
  expect((await db.query("select before, after from setting_changes")).rows).toEqual([{ before: { trips: 1, fee: 0.05, marks: 18 }, after: { trips: 2, fee: 0.1, marks: 24 } }]);

  await db.query(down);
  const { rows } = await db.query("select c.* from camps c join accounts a on a.id = c.player_id where a.name = 'Trại 12-12'");
  expect(rows[0]).toMatchObject({ economy: 4, buildings: { nha_chinh: { level: 12 }, ruong: { level: 12 } } });
  expect((await db.query("select value from server_settings where key = 'vien_tro'")).rows[0].value.level).toBe(13);
  await db.query(up);
  for (const { id, main } of camps) expect(campScale(await load(id))).toBeGreaterThanOrEqual(main);
}, 60_000);
