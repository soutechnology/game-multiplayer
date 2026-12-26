import { randomUUID } from "node:crypto";
import { countTroops, fighters, ringAt, type BattleResult, type BattleSide, type Beast, type Faction, type Ground, type LeadSide, type Ring, type Troops } from "@game/shared";
import type { Db } from "./db.ts";

/** Hơn một mùa 70 ngày một tháng, để đầu mùa sau còn so được với mùa trước. */
export const KEEP_BATTLE_DAYS = 100;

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
  lead: side.lead ?? null, hungry: side.hungry ?? false, power: side.power ?? 1, first: side.first ?? 0, hold: side.hold ?? 0,
});

export const battleEntry = (
  at: number, ends_at: number, place: { x: number; y: number }, ground: Ground | undefined, tuning: number, kind: BattleEntry["kind"],
  result: BattleResult, attacker: LoggedArmy, defender: BattleEntry["defender"],
): BattleEntry => {
  const [x, y] = [Math.floor(place.x), Math.floor(place.y)];
  return { id: randomUUID(), at, ends_at, kind, tuning, x, y, ring: ringAt(place.x, place.y), ground: ground ?? null, won: result.won, beats: result.beats, attacker, defender };
};

export async function writeBattles(db: Db, entries: readonly BattleEntry[]): Promise<void> {
  if (!entries.length) return;
  await db.insertInto("battle_log").values(entries.map(({ at, ends_at, attacker, defender, ...row }) => (
    { ...row, at: new Date(at), ends_at: new Date(ends_at), attacker: JSON.stringify(attacker), defender: JSON.stringify(defender) }
  ))).execute();
}

export async function dropOldBattles(db: Db): Promise<void> {
  await db.deleteFrom("battle_log").where("at", "<", new Date(Date.now() - KEEP_BATTLE_DAYS * 86_400_000)).execute();
}
