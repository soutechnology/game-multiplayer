import { BATTLE, BEAST, BEAST_LEVELS, BRANCH, PEOPLE, TIER, type Beast, type Branch, type Ground, type Tier } from "./balance.ts";
import { countTroops, parseTroop, troopKey, type Troops } from "./camp.ts";

interface Line { key: string; branch: Branch; tier: Tier; count: number }

export interface BattleSide { troops: Troops; hungry?: boolean }
export interface BattleResult {
  won: boolean;
  beats: number;
  /** Quân còn đứng được của hai bên sau từng nhịp, để vẽ lại trận. */
  history: [number, number][];
  /** Lính gục của bên công. */
  fallen: Troops;
  left: number;
  enemyLeft: number;
}

export const beastTroops = (beast: Beast, level: number): Troops => {
  const [count, tier] = BEAST_LEVELS[level - 1]!;
  return { [troopKey(BEAST[beast].like, tier)]: count };
};

/** Lợi thế địa hình và mùa Xuân của một binh chủng. */
export function groundFactor(branch: Branch, ground: Ground | undefined): number {
  const { strong, weak, spring } = BRANCH[branch];
  const land = ground === undefined ? 0 : strong.includes(ground) ? 1 : weak.includes(ground) ? -1 : 0;
  return 1 + BATTLE.ground * land + BATTLE.season * spring;
}

/**
 * Một trận ngoài đồng, mỗi nhịp hai bên đánh cùng lúc. Cùng đầu vào thì luôn cùng kết quả, không may rủi.
 * Công thức giống sim_tran.py của bản thiết kế chiến tranh.
 */
export function fight(attacker: BattleSide, defender: BattleSide, ground: Ground | undefined): BattleResult {
  const sides = [attacker, defender].map((s) => Object.entries(s.troops).map(([key, count]): Line => ({ key, count, ...parseTroop(key) })));
  const start = sides.map(total);
  const history: [number, number][] = [];
  const share = (s: number) => total(sides[s]!) / start[s]!;
  while (history.length < BATTLE.maxBeats) {
    const hits = [0, 1].map((s) => strike(sides[s]!, sides[1 - s]!, ground, [attacker, defender][s]!.hungry ?? false));
    for (const s of [0, 1]) sides[1 - s]!.forEach((line, i) => { line.count = Math.max(0, line.count - hits[s]![i]!); });
    history.push([Math.round(total(sides[0]!)), Math.round(total(sides[1]!))]);
    if (Math.min(share(0), share(1)) <= BATTLE.breakAt) break;
  }
  const wagons = Object.entries(attacker.troops).some(([key]) => parseTroop(key).branch === "keo_luy") ? BATTLE.wagonHeals : 0;
  const fallen: Troops = {};
  for (const line of sides[0]!) {
    const down = Math.floor((attacker.troops[line.key]! - Math.ceil(line.count)) * (1 - wagons));
    if (down > 0) fallen[line.key] = down;
  }
  return {
    // Hết giờ mà chưa ai vỡ thì bên giữ đất ở lại.
    won: share(1) <= BATTLE.breakAt && share(0) > share(1),
    beats: history.length, history, fallen,
    left: start[0]! - countTroops(fallen), enemyLeft: Math.round(total(sides[1]!)),
  };
}

const total = (lines: readonly Line[]) => lines.reduce((n, l) => n + l.count, 0);

function strike(from: readonly Line[], to: readonly Line[], ground: Ground | undefined, hungry: boolean): number[] {
  const all = total(to);
  return to.map((target) => {
    if (target.count <= 0) return 0;
    let force = 0;
    for (const line of from) {
      const counter = BRANCH[line.branch].beats.includes(target.branch) ? BATTLE.counter : 0;
      force += line.count * (BRANCH[line.branch].attack / 100) * groundFactor(line.branch, ground) * (1 + counter) * Math.sqrt(TIER[line.tier].power);
    }
    const toughness = (BRANCH[target.branch].defense / 100) * groundFactor(target.branch, ground) * Math.sqrt(TIER[target.tier].power);
    return (force * (hungry ? 1 - PEOPLE.hungryWeakness : 1) * BATTLE.damage * (target.count / all)) / toughness;
  });
}
