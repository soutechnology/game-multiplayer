import { BATTLE, BEAST, BEAST_LEVELS, BRANCH, PEOPLE, REGIONAL, TRAIT, isRegional, type Beast, type CombatStats, type General, type Ground, type Role, type Tier, type Troop } from "./balance.ts";
import { leadBonus, orderOf, orderPower, soloTroops, type LeadSide } from "./leaders.ts";
import { tuning, type Tuning } from "./tuning.ts";
import { countTroops, parseTroop, troopKey, type Troops } from "./camp.ts";

/** Một loại quân trong trận, chỉ số đã nhân theo bậc. land, season: phần cộng trừ do địa hình và do mùa. bonus: phần sức đánh nhờ tướng. */
interface Line extends CombatStats { key: string; branch: Troop; role: Role; count: number; land: number; season: number; bonus: number }

/** beast: bên này là bầy thú, dùng chỉ số của loài đó thay cho chỉ số lính. power: nhân vào sức đánh, bỏ trống là 1. first: nhịp đầu mạnh thêm. hold: vỡ trận muộn hơn. */
export interface BattleSide { troops: Troops; hungry?: boolean; beast?: Beast; lead?: LeadSide; power?: number; first?: number; hold?: number }
export interface BattleResult {
  won: boolean;
  beats: number;
  /** Quân còn đứng được của hai bên sau từng nhịp, để vẽ lại trận. */
  history: [number, number][];
  /** Lính gục của bên công. */
  fallen: Troops;
  left: number;
  enemyLeft: number;
  /** Phần quân của bên công đã gục lúc trận dừng, chưa tính người được cứu. Tướng đi một mình thì đây là phần máu bị mất. */
  loss: number;
  /** Lệnh tướng đã ra trong trận. side 0 là bên công. */
  orders: BattleOrder[];
}
export interface BattleOrder { side: 0 | 1; general: General; beat: number }

/** Quân thật sự vào trận: tướng đi một mình thì tính như một tốp lính. */
export const fighters = ({ troops, lead }: BattleSide): Troops => (countTroops(troops) || !lead ? troops : soloTroops(lead));

/** Một lính loại này hạ đối thủ nhanh gấp mấy lần đối thủ hạ nó, để gợi ý đội hình. */
export function matchup(key: string, foe: BattleSide, ground: Ground | undefined): number {
  const t = tuning();
  const ours = line(key, 1, undefined, ground, t);
  const theirs = line(Object.keys(foe.troops)[0]!, 1, foe.beast, ground, t);
  return strike([ours], [theirs], PLAIN)[0]! / strike([theirs], [ours], PLAIN)[0]!;
}

/** Bầy thú ở một cấp, để đưa vào trận. */
export const beastSide = (beast: Beast, level: number): BattleSide => ({ troops: beastTroops(beast, level), beast });

export const beastTroops = (beast: Beast, level: number): Troops => {
  const [count, tier] = BEAST_LEVELS[level - 1]!;
  return { [troopKey(BEAST[beast].like, tier)]: count };
};

/** Phần cộng trừ do địa hình và do mùa Xuân của một loại quân. */
function edges(troop: Troop, ground: Ground | undefined, t: Tuning): { land: number; season: number } {
  const { strong, weak, spring } = BRANCH[troop];
  let land = 0;
  if (ground !== undefined) {
    land = BATTLE.ground * (strong.includes(ground) ? 1 : weak.includes(ground) ? -1 : 0);
    if (isRegional(troop)) land += REGIONAL[troop].land === ground ? t.land.home : -t.land.away;
  }
  return { land, season: BATTLE.season * spring };
}
/** Lợi thế địa hình và mùa Xuân của một loại quân. */
export function groundFactor(troop: Troop, ground: Ground | undefined, t: Tuning = tuning()): number {
  const { land, season } = edges(troop, ground, t);
  return 1 + land + season;
}

/** Loại quân này có chiếm đủ phần trong đạo để tài riêng có tác dụng không. */
export const hasTrait = (troops: Troops, troop: Troop, share: number = TRAIT.minShare): boolean => {
  const mine = Object.entries(troops).reduce((n, [key, count]) => n + (parseTroop(key).branch === troop ? count : 0), 0);
  return mine > 0 && mine >= countTroops(troops) * share;
};
const heals = ({ troops, lead }: BattleSide, t: Tuning) => {
  const wagons = Object.keys(troops).some((key) => BRANCH[parseTroop(key).branch].role === "keo_luy") ? BATTLE.wagonHeals : 0;
  return 1 - (1 - wagons) * (1 - orderOf(lead, "le_hai_trieu", t));
};

/**
 * Một trận ngoài đồng, mỗi nhịp hai bên đánh cùng lúc. Cùng đầu vào thì luôn cùng kết quả, không may rủi.
 * t: bộ chỉ số, để đánh thử một bản nháp mà không đụng tới bản đang dùng.
 * Công thức và chỉ số theo chien-tranh.json và sim_tran.py của bản thiết kế chiến tranh.
 */
export function fight(ours: BattleSide, theirs: BattleSide, ground: Ground | undefined, t: Tuning = tuning()): BattleResult {
  const [attacker, defender] = [ours, theirs].map((side) => ({ ...side, troops: fighters(side) })) as [BattleSide, BattleSide];
  const solo = countTroops(ours.troops) === 0;
  const armies = [attacker, defender] as const;
  const sides = armies.map((s) => Object.entries(s.troops).map(([key, count]) => line(key, count, s.beast, ground, t, s.lead)));
  const start = sides.map(total);
  const breakAt = armies.map((s) => (hasTrait(s.troops, "goi_trieu") ? TRAIT.breakAt : BATTLE.breakAt) - (s.hold ?? 0));
  const history: [number, number][] = [];
  const share = (s: number) => total(sides[s]!) / start[s]!;
  /** Sức của lệnh này ở nhịp đang đánh, 0 nếu bên đó không có hoặc lệnh không còn hiệu lực. */
  const order = (s: number, general: General) => {
    const { lead } = armies[s]!;
    const at = history.length + 1;
    return lead && at >= lead.beat && at < lead.beat + t.leader[lead.chief.id].beats ? orderOf(lead, general, t) : 0;
  };
  const broken = (s: number) => share(s) <= 0 || (share(s) <= breakAt[s]! && !order(1 - s, "trinh_bach_lang"));
  while (history.length < BATTLE.maxBeats) {
    const hits = [0, 1].map((s) => strike(sides[s]!, sides[1 - s]!, {
      power: ((armies[s]!.hungry ? 1 - PEOPLE.hungryWeakness : 1) * (armies[s]!.power ?? 1) * (history.length === 0 ? 1 + (armies[s]!.first ?? 0) : 1)
        * (1 + order(s, "kieu_thanh_moc") + order(s, "quach_mai")) * (1 - order(1 - s, "do_thach_kien"))),
      first: history.length === 0,
      biggest: order(s, "sa_nhuoc_lan"), riders: order(1 - s, "lam_truc_vi"), stunned: order(1 - s, "cat_tham"),
      footing: [s, 1 - s].map((side) => ({ bog: order(1 - side, "ho_ne_sinh"), dry: order(side, "vong_trieu") })) as Blow["footing"],
    }));
    for (const s of [0, 1]) sides[1 - s]!.forEach((line, i) => { line.count = Math.max(0, line.count - hits[s]![i]!); });
    const over = broken(0) || broken(1);
    history.push([Math.round(total(sides[0]!)), Math.round(total(sides[1]!))]);
    if (over) break;
  }
  const saved = heals(attacker, t);
  const fallen: Troops = {};
  for (const line of sides[0]!) {
    const down = Math.floor((attacker.troops[line.key]! - Math.ceil(line.count)) * (1 - saved));
    if (down > 0 && !solo) fallen[line.key] = down;
  }
  return {
    // Hết giờ mà chưa ai vỡ thì bên giữ đất ở lại.
    won: share(1) <= breakAt[1]! && share(0) > share(1),
    beats: history.length, history, fallen,
    left: solo ? Math.round(total(sides[0]!)) : start[0]! - countTroops(fallen), loss: 1 - share(0), enemyLeft: Math.round(total(sides[1]!)),
    orders: ([0, 1] as const).flatMap((side) => {
      const { lead } = armies[side];
      return lead && t.leader[lead.chief.id].beats > 0 && orderPower(lead, t) > 0 && lead.beat <= history.length ? [{ side, general: lead.chief.id, beat: lead.beat }] : [];
    }),
  };
}

const total = (lines: readonly Line[]) => lines.reduce((n, l) => n + l.count, 0);

function line(key: string, count: number, beast: Beast | undefined, ground: Ground | undefined, t: Tuning, lead?: LeadSide): Line {
  const { branch, tier } = parseTroop(key);
  const { role } = BRANCH[branch];
  const stats = statsOf(beast ? t.beast[beast] : t.branch[branch], tier, t);
  // Thú sống ở đâu quen đất đó, không được cũng không mất gì vì địa hình.
  return { key, branch, role, count, ...stats, ...(beast ? { land: 0, season: 0 } : edges(branch, ground, t)), bonus: leadBonus(lead, role, ground, t) };
}

/** Chỉ số ở một bậc. Vũ khí tốt hơn thì đòn mạnh hơn và giáp dày hơn, còn tốc độ đánh giữ nguyên. */
export function statsOf(base: CombatStats, tier: Tier, t: Tuning = tuning()): CombatStats {
  const k = t.tier[tier];
  return { attack: base.attack * k, rate: base.rate, armor: base.armor * k, pierce: base.pierce * k, hp: base.hp * k };
}

/** Máu mất của đối thủ sau một đòn: giáp càng dày so với tấn công thì càng cản được nhiều. */
export const hit = (from: CombatStats, to: CombatStats) => (from.attack * from.attack) / (from.attack + Math.max(0, to.armor - from.pierce));

/** Những gì đổi theo từng nhịp. footing: bên đánh rồi tới bên bị đánh, phần lợi thế địa hình bị mất và phần điểm trừ do mùa được bỏ. */
interface Blow {
  power: number; first: boolean;
  /** Mạnh thêm vào loại quân đông nhất của địch. */
  biggest: number;
  /** Quân cưỡi thú yếu đi, và loại đông nhất của bên đánh yếu đi. */
  riders: number; stunned: number;
  footing: [Footing, Footing];
}
interface Footing { bog: number; dry: number }
const FIRM: Footing = { bog: 0, dry: 0 };
const PLAIN: Blow = { power: 1, first: false, biggest: 0, riders: 0, stunned: 0, footing: [FIRM, FIRM] };
const footing = ({ land, season }: Line, { bog, dry }: Footing) => 1 + (land > 0 ? land * (1 - bog) : land) + (season < 0 ? season * (1 - dry) : season);

/** Số quân mỗi loại của bên bị đánh gục trong một nhịp. */
function strike(from: readonly Line[], to: readonly Line[], blow: Blow): number[] {
  const all = total(to);
  const biggest = (lines: readonly Line[]) => lines.reduce((a, b) => (b.count > a.count ? b : a));
  const crowd = biggest(to);
  const stunned = biggest(from);
  return to.map((target) => {
    if (target.count <= 0) return 0;
    let harm = 0;
    for (const l of from) {
      const counter = BRANCH[l.branch].beats.includes(target.role) ? BATTLE.counter : 0;
      const rider = l.role === "cuoi_gio" || l.role === "cuoi_mai" ? 1 - blow.riders : 1;
      const charge = blow.first && l.branch === "lua_bay" ? 1 + TRAIT.firstBeat : 1;
      harm += l.count * l.rate * hit(l, target) * footing(l, blow.footing[0]) * (1 + counter) * (1 + l.bonus) * rider * charge * (l === stunned ? 1 - blow.stunned : 1);
    }
    const shell = blow.first && target.branch === "vo_oc" ? 1 - TRAIT.firstBeat : 1;
    return (harm * blow.power * shell * (target === crowd ? 1 + blow.biggest : 1) * (target.count / all)) / (target.hp * footing(target, blow.footing[1]));
  });
}
