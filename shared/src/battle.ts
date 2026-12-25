import { BATTLE, BEAST, BEAST_LEVELS, BRANCH, PEOPLE, type Beast, type Branch, type Ground, type CombatStats, type Tier } from "./balance.ts";
import { tuning, type Tuning } from "./tuning.ts";
import { countTroops, parseTroop, troopKey, type Troops } from "./camp.ts";

/** Một loại quân trong trận, chỉ số đã nhân theo bậc và địa hình. */
interface Line extends CombatStats { key: string; branch: Branch; count: number; ground: number }

/** beast: bên này là bầy thú, dùng chỉ số của loài đó thay cho chỉ số lính. */
export interface BattleSide { troops: Troops; hungry?: boolean; beast?: Beast }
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

/** Một lính loại này hạ đối thủ nhanh gấp mấy lần đối thủ hạ nó, để gợi ý đội hình. */
export function matchup(key: string, foe: BattleSide, ground: Ground | undefined): number {
  const t = tuning();
  const ours = line(key, 1, undefined, ground, t);
  const theirs = line(Object.keys(foe.troops)[0]!, 1, foe.beast, ground, t);
  return strike([ours], [theirs], false)[0]! / strike([theirs], [ours], false)[0]!;
}

/** Bầy thú ở một cấp, để đưa vào trận. */
export const beastSide = (beast: Beast, level: number): BattleSide => ({ troops: beastTroops(beast, level), beast });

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
 * t: bộ chỉ số, để đánh thử một bản nháp mà không đụng tới bản đang dùng.
 * Công thức và chỉ số theo chien-tranh.json và sim_tran.py của bản thiết kế chiến tranh.
 */
export function fight(attacker: BattleSide, defender: BattleSide, ground: Ground | undefined, t: Tuning = tuning()): BattleResult {
  const sides = [attacker, defender].map((s) => Object.entries(s.troops).map(([key, count]) => line(key, count, s.beast, ground, t)));
  const start = sides.map(total);
  const history: [number, number][] = [];
  const share = (s: number) => total(sides[s]!) / start[s]!;
  while (history.length < BATTLE.maxBeats) {
    const hits = [0, 1].map((s) => strike(sides[s]!, sides[1 - s]!, [attacker, defender][s]!.hungry ?? false));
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

function line(key: string, count: number, beast: Beast | undefined, ground: Ground | undefined, t: Tuning): Line {
  const { branch, tier } = parseTroop(key);
  const { attack, rate, armor, pierce, hp } = statsOf(beast ? t.beast[beast] : t.branch[branch], tier, t);
  // Thú sống ở đâu quen đất đó, không được cũng không mất gì vì địa hình.
  return { key, branch, count, attack, rate, armor, pierce, hp, ground: beast ? 1 : groundFactor(branch, ground) };
}

/** Chỉ số ở một bậc. Vũ khí tốt hơn thì đòn mạnh hơn và giáp dày hơn, còn tốc độ đánh giữ nguyên. */
export function statsOf(base: CombatStats, tier: Tier, t: Tuning = tuning()): CombatStats {
  const k = t.tier[tier];
  return { attack: base.attack * k, rate: base.rate, armor: base.armor * k, pierce: base.pierce * k, hp: base.hp * k };
}

/** Máu mất của đối thủ sau một đòn: giáp càng dày so với tấn công thì càng cản được nhiều. */
export const hit = (from: CombatStats, to: CombatStats) => (from.attack * from.attack) / (from.attack + Math.max(0, to.armor - from.pierce));

/** Số quân mỗi loại của bên bị đánh gục trong một nhịp. */
function strike(from: readonly Line[], to: readonly Line[], hungry: boolean): number[] {
  const all = total(to);
  return to.map((target) => {
    if (target.count <= 0) return 0;
    let harm = 0;
    for (const l of from) {
      const counter = BRANCH[l.branch].beats.includes(target.branch) ? BATTLE.counter : 0;
      harm += l.count * l.rate * hit(l, target) * l.ground * (1 + counter);
    }
    return (harm * (hungry ? 1 - PEOPLE.hungryWeakness : 1) * (target.count / all)) / (target.hp * target.ground);
  });
}
