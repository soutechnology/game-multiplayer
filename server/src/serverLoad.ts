import { statfs } from "node:fs/promises";
import { cpus, freemem, totalmem } from "node:os";
import { performance } from "node:perf_hooks";
import { sql } from "kysely";
import { LOADS, upgradesOf, type Load, type LoadDay, type LoadPoint, type LoadStats, type Machine } from "@game/shared";
import type { Db } from "./db.ts";
import { dayOf } from "./ledger.ts";

/** Đo, ghi và đọc số người trực tuyến cùng sức máy chủ theo thời gian. */

const MINUTE = 60_000;
const DAY = 1_440 * MINUTE;
const SLOT = 5 * MINUTE;
/** Tính lời khuyên nâng máy từ chừng này ngày gần nhất. */
const ADVICE_DAYS = 3;
export const SAMPLE_MS = MINUTE;

/** Tổng thời gian chạy và thời gian rảnh của mọi nhân. Trong Docker con số này vẫn là của cả máy. */
function cpuTimes(): { all: number; idle: number } {
  let [all, idle] = [0, 0];
  for (const { times } of cpus()) {
    all += times.user + times.nice + times.sys + times.idle + times.irq;
    idle += times.idle;
  }
  return { all, idle };
}

/** Đo sức máy. CPU là mức trung bình kể từ lần đo trước. */
export class LoadMeter {
  private times = cpuTimes();
  private loop = performance.eventLoopUtilization();
  private last: Load | null = null;

  async measure(): Promise<Load> {
    const times = cpuTimes();
    const loop = performance.eventLoopUtilization();
    const all = times.all - this.times.all;
    const { used } = await diskSpace();
    this.last = { cpu: all > 0 ? 1 - (times.idle - this.times.idle) / all : 0, busy: performance.eventLoopUtilization(loop, this.loop).utilization, ram: 1 - freemem() / totalmem(), disk: used };
    [this.times, this.loop] = [times, loop];
    return this.last;
  }
  /** Lần đo gần nhất. Máy chủ vừa bật thì đo luôn. */
  async latest(): Promise<Load> { return this.last ?? this.measure(); }
}
async function diskSpace(): Promise<{ size: number; used: number }> {
  const { blocks, bsize, bfree, bavail } = await statfs("/");
  // Giống lệnh df: phần hệ điều hành giữ riêng không tính là chỗ trống.
  return { size: blocks * bsize, used: (blocks - bfree) / Math.max(1, blocks - bfree + bavail) };
}
export const machine = async (): Promise<Machine> => ({ cores: cpus().length, ram: totalmem(), disk: (await diskSpace()).size });

/** Mỗi khoảng 5 phút giữ lại mức cao nhất, nên máy chủ khởi động lại cũng không làm mất số cũ. */
export async function recordLoad(db: Db, point: Load & { online: number }, now = Date.now()): Promise<void> {
  const { online, cpu, busy, ram, disk } = point;
  const top = (column: "online" | keyof Load) => sql<number>`greatest(server_loads.${sql.ref(column)}, excluded.${sql.ref(column)})`;
  await db.insertInto("server_loads").values({ at: new Date(now - (now % SLOT)), online, cpu, busy, ram, disk })
    .onConflict((oc) => oc.column("at").doUpdateSet({ online: top("online"), cpu: top("cpu"), busy: top("busy"), ram: top("ram"), disk: top("disk") })).execute();
}

const COLUMNS = ["online", ...LOADS] as const;
function highest(points: readonly LoadPoint[]): Omit<LoadPoint, "at"> | null {
  if (!points.length) return null;
  return Object.fromEntries(COLUMNS.map((key) => [key, points.reduce((top, p) => Math.max(top, p[key]), 0)])) as Omit<LoadPoint, "at">;
}
const busiest = (points: readonly LoadPoint[]) => points.reduce<LoadPoint | null>((top, p) => (!top || p.online > top.online ? p : top), null);

/** Một ngày thì vẽ từng 5 phút của 24 giờ qua. Nhiều ngày thì vẽ từng giờ, tính từ 0 giờ của ngày đầu. */
export async function loadStats(db: Db, count: number, now = Date.now()): Promise<Omit<LoadStats, "now" | "machine">> {
  const days = Array.from({ length: count }, (_, i) => dayOf(now - i * DAY));
  const midnight = Date.parse(`${days.at(-1)!}T00:00:00+07:00`);
  const from = count === 1 ? now - DAY : midnight;
  const step = count === 1 ? SLOT : 60 * MINUTE;
  const [rows, played, record] = await Promise.all([
    // Lấy dư để so được với giờ này hôm qua, và đủ ngày cho lời khuyên nâng máy.
    db.selectFrom("server_loads").selectAll().where("at", ">=", new Date(Math.min(midnight, now - ADVICE_DAYS * DAY))).orderBy("at").execute(),
    db.selectFrom("player_days").select([sql<string>`day::text`.as("day"), sql<number>`count(*)::int`.as("players")]).where("day", ">=", days.at(-1)!).where("commands", ">", 0).groupBy("player_days.day").execute(),
    db.selectFrom("server_loads").select(["at", "online"]).orderBy("online", "desc").orderBy("at").limit(1).executeTakeFirst(),
  ]);
  const all = rows.map((r): LoadPoint => ({ ...r, at: r.at.getTime() }));
  const slots = Map.groupBy(all.filter((p) => p.at >= from), (p) => p.at - (p.at % step));
  const byDay = Map.groupBy(all, (p) => dayOf(p.at));
  const then = now - DAY;
  return {
    from, to: now, step,
    points: [...slots].map(([at, points]) => ({ at, ...highest(points)! })),
    record: record ? { at: record.at.getTime(), online: record.online } : null,
    yesterday: all.find((p) => p.at === then - (then % SLOT))?.online ?? null,
    days: days.map((day): LoadDay => {
      const points = byDay.get(day) ?? [];
      const top = busiest(points);
      return { day, top: highest(points), busiestAt: top?.at ?? null, average: points.length ? points.reduce((n, p) => n + p.online, 0) / points.length : 0, players: played.find((p) => p.day === day)?.players ?? 0 };
    }),
    upgrades: upgradesOf(all.filter((p) => p.at >= now - ADVICE_DAYS * DAY)),
  };
}
