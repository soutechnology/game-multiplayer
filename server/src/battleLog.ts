import { randomUUID } from "node:crypto";
import { KEEP_BATTLE_DAYS, countTroops, fighters, ringAt, type BattleResult, type BattleSide, type Beast, type Faction, type Ground, type LeadSide, type Report, type Ring, type Troops } from "@game/shared";
import { sql } from "kysely";
import type { Db } from "./db.ts";
import type { Draft, StoredArmy } from "./world.ts";

/** Trận xong trước lúc này thì không giữ nữa. */
export const battlesSince = (now = Date.now()): number => now - KEEP_BATTLE_DAYS * 86_400_000;
/** Báo cáo trận trong Nhật ký của người chơi. */
export const BATTLE_REPORTS = ["battle", "duel", "boss"] as const satisfies readonly Report["kind"][];

/** Một bên là người chơi, đúng như lúc vào trận. */
export interface LoggedArmy {
  player: string;
  /** Đạo quân, để tra chéo với sổ biến động của người chơi. */
  unit: string;
  faction: Faction;
  alliance: { id: string; tag: string } | null;
  /** Quân thật sự tham gia và quân gục theo từng loại, bậc. Tướng đi một mình thì cả hai trống. */
  troops: Troops;
  fallen: Troops;
  /** Số quân lúc đầu và lúc cuối. Tướng đi một mình được tính như một tốp lính. */
  start: number;
  left: number;
  solo: boolean;
  /** Chủ tướng, phó tướng, kỹ năng, nhịp ra lệnh và mức hợp quân. */
  lead: LeadSide | null;
  hungry: boolean;
  /** Sức quân, từ 0 tới 100. */
  vigor: number;
  /** Phần sức cộng thêm nhờ đội bay và thuyền ném đậu gần. */
  support: number;
  /** Hệ số sức đánh cuối cùng, đã gồm nghề, bữa ăn, mỏi, hỗ trợ và chỗ đứng. Chưa gồm đói, tướng và địa hình. */
  power: number;
  /** Nhịp đầu mạnh thêm, và vỡ trận muộn hơn. */
  first: number;
  hold: number;
  /** Chỉ có khi trận đánh qua mép nước. */
  shore?: BattleSide["shore"];
}
export interface LoggedBeast { beast: Beast; level: number; bandit: boolean; troops: Troops; start: number; left: number }

export interface BattleEntry {
  id: string;
  /** Lúc vào trận, và lúc trận xong: quân gục và phần thưởng chỉ tính từ lúc xong. */
  at: number;
  ends_at: number;
  /** field: gặp nhau ngoài đồng. siege: giành cờ hay vây trại. */
  kind: "beast" | "field" | "siege";
  /** Bản chỉ số trận đang dùng, 0 là bộ số có sẵn của game. */
  tuning: number;
  x: number;
  y: number;
  /** Vành của vùng giữa, null là vùng nhà. */
  ring: Ring | null;
  ground: Ground | null;
  /** Bên đánh thắng. */
  won: boolean;
  beats: number;
  attacker: LoggedArmy;
  defender: LoggedArmy | LoggedBeast;
}

export const loggedArmy = (
  who: Pick<LoggedArmy, "player" | "unit" | "faction" | "alliance" | "vigor" | "support">, side: BattleSide, result: BattleResult,
): LoggedArmy => ({
  ...who, troops: side.troops, fallen: result.fallen, start: countTroops(fighters(side)), left: result.left, solo: countTroops(side.troops) === 0,
  lead: side.lead ?? null, hungry: side.hungry ?? false, power: side.power ?? 1, first: side.first ?? 0, hold: side.hold ?? 0, ...(side.shore && { shore: side.shore }),
});

export const battleEntry = (
  at: number, ends_at: number, place: { x: number; y: number }, ground: Ground | undefined, tuning: number, kind: BattleEntry["kind"],
  result: BattleResult, attacker: LoggedArmy, defender: BattleEntry["defender"],
): BattleEntry => {
  const [x, y] = [Math.floor(place.x), Math.floor(place.y)];
  return { id: randomUUID(), at, ends_at, kind, tuning, x, y, ring: ringAt(place.x, place.y), ground: ground ?? null, won: result.won, beats: result.beats, attacker, defender };
};

async function writeBattles(db: Db, entries: readonly BattleEntry[]): Promise<void> {
  if (!entries.length) return;
  await db.insertInto("battle_log").values(entries.map(({ at, ends_at, attacker, defender, ...row }) => (
    { ...row, at: new Date(at), ends_at: new Date(ends_at), attacker: JSON.stringify(attacker), defender: JSON.stringify(defender) }
  )))
    // Có viện binh nhập trận thì trận được tính lại: dòng cũ đổi theo, giữ lúc bắt đầu.
    .onConflict((oc) => oc.column("id").doUpdateSet((eb) => ({
      ends_at: eb.ref("excluded.ends_at"), won: eb.ref("excluded.won"), beats: eb.ref("excluded.beats"), attacker: eb.ref("excluded.attacker"), defender: eb.ref("excluded.defender"),
    }))).execute();
}

/** Đạo quân trong phần kết, bỏ những gì máy chủ chỉ dùng để vẽ hay tính tạm. */
export type SeenArmy = Omit<StoredArmy, "battle" | "harvest">;
const seen = ({ battle: _, harvest: __, ...army }: StoredArmy): SeenArmy => army;
/** Diễn biến trận tính lại được từ sổ, nên không chép thêm. */
const brief = (report: Report): object => { const { history: _, orders: __, ...rest } = report as Report & { history?: unknown; orders?: unknown }; return rest; };

export interface BossEvent {
  boss: string;
  at: number;
  event: "open" | "join" | "leave" | "tick" | "move" | "down" | "face" | "rest" | "supply" | "grab" | "result" | "reward";
  player?: string;
  unit?: string;
  data: object;
}

export async function writeBossEvents(db: Db, events: readonly BossEvent[]): Promise<void> {
  if (!events.length) return;
  await db.insertInto("boss_log").values(events.map(({ boss, at, event, player, unit, data }) => (
    { boss_id: boss, at: new Date(at), event, player: player ?? null, unit: unit ?? null, data: JSON.stringify(data) }
  ))).execute();
}

/**
 * Ghi mọi trận một thay đổi làm bắt đầu hay kết thúc. So đạo quân trước và sau ở một chỗ này,
 * nên trận kết thúc bằng đường nào (đánh xong, mất trại, tướng tử trận) cũng có dòng kết.
 */
export async function logFights(db: Db, player: string, draft: Draft): Promise<void> {
  await writeBattles(db, draft.battles);
  const events: BossEvent[] = [];
  for (const unit of new Set([...draft.units.keys(), ...draft.removed])) {
    const before = draft.before.get(unit)?.army ?? null;
    const after = draft.removed.has(unit) ? null : draft.units.get(unit)!.army;
    const battle = before?.battle?.log;
    if (before && battle && after?.battle?.log !== battle) {
      const report = draft.reports.find((r) => "battle" in r && r.battle === battle);
      // Sổ không được làm hỏng trận, nên trùng khóa thì giữ dòng đầu.
      await db.insertInto("battle_ends").values({
        battle_id: battle, unit, player, at: new Date(draft.now), before: JSON.stringify(seen(before)), after: after && JSON.stringify(seen(after)), report: report ? JSON.stringify(brief(report)) : null,
      }).onConflict((oc) => oc.doNothing()).execute();
    }
    const [was, is] = [before, after].map((army) => (army?.task.kind === "boss" && army.task.since !== null ? army.task : null));
    if (was && was.boss !== is?.boss) events.push({ boss: was.boss, at: draft.now, event: "leave", player, unit, data: { face: was.face, since: was.since, before: seen(before!), after: after && seen(after) } });
    if (is && was?.boss !== is.boss) events.push({ boss: is.boss, at: draft.now, event: "join", player, unit, data: { face: is.face, army: seen(after!) } });
  }
  await writeBossEvents(db, [...events, ...draft.bossEvents.map((e) => ({ ...e, at: draft.now, player }))]);
}

export async function dropOldBattles(db: Db, weekOpened: number): Promise<void> {
  const since = new Date(battlesSince());
  for (const table of ["battle_ends", "boss_log", "battle_log"] as const) await db.deleteFrom(table).where("at", "<", since).execute();
  // Bảng đua săn thú đọc báo cáo của cả tuần, nên tuần chưa chốt thì chưa xóa báo cáo của tuần đó.
  await db.deleteFrom("reports").where("created_at", "<", new Date(Math.min(since.getTime(), weekOpened))).where(sql<string>`body->>'kind'`, "in", BATTLE_REPORTS).execute();
}
