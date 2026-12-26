import { randomInt } from "node:crypto";
import { BOSS_RULE, DRAINED_RADIUS, FACTIONS, SITES, type Boss, type Faction, type Point } from "@game/shared";
import type { Terrain } from "./terrain.ts";

/** Một mảnh hình quạt của bản đồ. turn: từ đâu tới đâu tính bằng phần đất của một phe, 0 là mép trái của phe đầu tiên. radius: cách tâm bao xa. */
interface Zone { turn: readonly [number, number]; radius: readonly [number, number] }
type Free = (x: number, y: number) => boolean;

/** Bốc thử chừng này ô trước khi đi dò từng ô. */
const TRIES = 400;
/** Chừa lại hai bên ranh giới, tính bằng phần đất của một phe, và ở hai vành, tính bằng ô. */
const EDGE = { turn: 0.03, radius: 15 } as const;
/** Chỗ dừng của cua, từ Đáy cạn ra Biên viễn, và mỗi chỗ xê dịch được bao nhiêu. */
const CRAB = { radii: [205, 260, 315, 370, 425], radius: 15, turn: 0.03 } as const;
/** Hai tướng đứng hai đầu Rốn Nước, xê dịch được bao nhiêu. Dưới 0,25 thì mười tướng của năm phe không lẫn chỗ nhau. */
const PAIR = { radius: [55, 100], turn: 0.18 } as const;
const GUARD_RADIUS = 95;

/** Số ngẫu nhiên không đoán trước được từ những lần trước, để không ai tính ra chỗ trùm sắp tới. */
const between = (from: number, to: number) => from + (randomInt(2 ** 32) / 2 ** 32) * (to - from);
/** Rải đều theo diện tích, không dồn về phía tâm. */
function spotIn({ turn, radius: [from, to] }: Zone): Point {
  const angle = (between(...turn) / FACTIONS.length - 0.25) * 2 * Math.PI;
  const radius = Math.sqrt(between(from ** 2, to ** 2));
  return [Math.floor(Math.cos(angle) * radius), Math.floor(Math.sin(angle) * radius)];
}
function within({ turn: [left, right], radius: [from, to] }: Zone, x: number, y: number): boolean {
  const n = FACTIONS.length;
  const turn = ((Math.atan2(y, x) / (2 * Math.PI) + 1.25) % 1) * n;
  const radius = Math.hypot(x, y);
  return radius >= from && radius <= to && (((turn - left) % n) + n) % n <= right - left;
}

function zonesOf(boss: Boss, f: number, edge: number): Zone[] {
  const share = (from: number, to: number) => [f + from + EDGE.turn, f + to - EDGE.turn] as const;
  switch (boss) {
    case "tuong_canh_nut": return [{ turn: share(0, 1), radius: [SITES.homeRadius + EDGE.radius, edge] }];
    // Bay qua lại giữa hai vùng, mỗi lần đậu một chỗ mới, đủ cho cả trận.
    case "co_muoi": return Array.from({ length: Math.ceil(BOSS_RULE.lasts / BOSS_RULE.stay) }, (_, i) => (
      { turn: i % 2 ? share(0.5, 1) : share(0, 0.5), radius: [DRAINED_RADIUS + EDGE.radius, SITES.homeRadius - EDGE.radius] }
    ));
    case "cua_ganh_cho": {
      // Bò dọc một bên phần đất của phe, vì chính giữa là con lạch.
      const lane = f + (randomInt(2) ? between(0.12, 0.35) : between(0.65, 0.88));
      return CRAB.radii.map((r) => ({ turn: [lane - CRAB.turn, lane + CRAB.turn], radius: [r - CRAB.radius, r + CRAB.radius] }));
    }
    case "song_tuong_bun": return [f + 0.5, f + 0.5 + FACTIONS.length / 2].map((at) => ({ turn: [at - PAIR.turn, at + PAIR.turn], radius: PAIR.radius }));
    case "nguoi_giu_day": return [{ turn: [0, FACTIONS.length], radius: [0, GUARD_RADIUS] }];
  }
}

/** Bốc chỗ cho một lượt trùm, mỗi chỗ nằm đúng vùng của nó. free: ô này đủ trống cho trùm đứng. */
export function bossStops(boss: Boss, faction: Faction | null, terrain: Terrain, free: Free): Point[] {
  return zonesOf(boss, faction ? FACTIONS.indexOf(faction) : 0, terrain.radius).flatMap((zone): Point[] => {
    const ok: Free = (x, y) => within(zone, x, y) && free(x, y);
    let spot = spotIn(zone);
    for (let i = 0; i < TRIES && !ok(...spot); i++) spot = spotIn(zone);
    // Vùng gần kín thì dò từng ô. Cả vùng còn dưới biển thì lên chỗ đất đi được gần nhất.
    const [x, y] = ok(...spot) ? spot : terrain.nearest(...spot, ok, terrain.radius) ?? terrain.nearest(...spot, (tx, ty) => terrain.onMainland(tx, ty), 2 * DRAINED_RADIUS) ?? [NaN, NaN];
    return Number.isNaN(x) ? [] : [[x + 0.5, y + 0.5]];
  });
}
