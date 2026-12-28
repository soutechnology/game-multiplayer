import { AIR, BATTLE, RAGE_BEATS, BEAST, BEAST_LEVELS, BEAST_TIER, BOND, BRANCH, NAVY, PEOPLE, REGIONAL, TRAIT, isFlyerRole, isRegional, type Beast, type CombatStats, type General, type Ground, type Role, type Tier, type Troop, SHORE, isShipRole, isShooter } from "./balance.ts";
import { bondOf, leadBonus, orderOf, orderPower, soloTroops, type LeadSide } from "./leaders.ts";
import { gearShare } from "./gear.ts";
import { tuning, type Tuning } from "./tuning.ts";
import { countTroops, parseTroop, troopKey, type Troops } from "./camp.ts";

/** Một loại quân trong trận, chỉ số đã nhân theo bậc. land, season: phần cộng trừ do địa hình và do mùa. bonus: phần sức đánh nhờ tướng. */
interface Line extends CombatStats { key: string; branch: Troop; role: Role; count: number; land: number; season: number; bonus: number; beast: boolean; shore?: ShoreSide }

/** beast: bên này là bầy thú, dùng chỉ số của loài đó thay cho chỉ số lính. power: nhân vào sức đánh, bỏ trống là 1. first: nhịp đầu mạnh thêm. hold: vỡ trận muộn hơn. */
/** Bên này đang đánh qua mép nước. role: đánh sang hay bị đánh. power: phần sức còn lại của quân ném tới được bên kia. */
export interface ShoreSide { role: "attack" | "defend"; power: number }
export interface BattleSide { troops: Troops; hungry?: boolean; beast?: Beast; lead?: LeadSide; power?: number; first?: number; hold?: number; shore?: ShoreSide }
export interface BattleResult {
  won: boolean;
  beats: number;
  /** Quân còn đứng được của hai bên sau từng nhịp, để vẽ lại trận. */
  history: [number, number][];
  /** Lính gục của bên công. */
  fallen: Troops;
  /** Lính gục của bên công được hồi lại ngay sau trận. */
  revived?: number;
  left: number;
  enemyLeft: number;
  /** Phần quân của bên công đã gục lúc trận dừng, chưa tính người được cứu. Tướng đi một mình thì đây là phần máu bị mất. */
  loss: number;
  /** Lệnh tướng đã ra trong trận. side 0 là bên công. */
  orders: BattleOrder[];
  /** Bên nào đã vỡ trận lúc trận dừng: [công, thủ]. Cả hai false là đánh hết số nhịp. */
  broke: [boolean, boolean];
}
/** Trận dừng thế nào, ghi vào nhật ký để nói được vì sao thắng thua. loss: phần trăm quân mình không còn đánh lúc trận dừng. */
export interface BattleEnd { broke: [mine: boolean, theirs: boolean]; loss: number }
export const battleEnd = ({ broke, loss }: Pick<BattleResult, "broke" | "loss">): BattleEnd => ({ broke, loss: Math.round(loss * 100) });
/** Lời giải thích cho bên vừa thua. */
export function lossReason({ broke: [mine, theirs], loss }: BattleEnd, solo = false): string {
  const { breakAt, maxBeats } = tuning().rules;
  const half = solo ? `tướng đã mất ${loss}% máu` : `quân bạn đã mất ${loss}%`;
  if (mine) return `Vỡ trận: ${half} nên bỏ chạy. Không cần chết hết, mất chừng ${Math.round((1 - breakAt) * 100)}% là thua.`;
  if (theirs) return `Hai bên cùng núng thế, nhưng bên kia còn giữ được phần quân lớn hơn (${half}).`;
  return `Đánh hết ${maxBeats} nhịp mà chưa phá được đối thủ (${half}). Người đi đánh phải làm địch vỡ trận mới thắng.`;
}
export interface BattleOrder { side: 0 | 1; general: General; beat: number }

/**
 * Thanh nộ sau chừng này nhịp đánh, tính được cả phần lẻ. duration: số nhịp lệnh có hiệu lực.
 * Đầy thì tướng ra lệnh, nộ về 0 ngay rồi tích tiếp qua từng nhịp, kể cả lúc lệnh còn hiệu lực.
 * fill từ 0 tới 1. casting: lệnh đang có tác dụng.
 */
export function rageAt(beats: number, duration: number): { fill: number; casting: boolean } {
  const since = beats % RAGE_BEATS;
  return { fill: since / RAGE_BEATS, casting: beats >= RAGE_BEATS && since < duration };
}

/** Quân thật sự vào trận: tướng đi một mình thì tính như một tốp lính. */
export const fighters = ({ troops, lead }: BattleSide): Troops => (countTroops(troops) || !lead ? troops : soloTroops(lead));

/** Một lính loại này hạ đối thủ nhanh gấp mấy lần đối thủ hạ nó, để gợi ý đội hình. */
export function matchup(key: string, foe: BattleSide, ground: Ground | undefined): number {
  const t = tuning();
  const ours = line(key, 1, undefined, ground, t);
  const theirs = line(Object.keys(foe.troops)[0]!, 1, foe.beast, ground, t);
  const blow = { ...PLAIN, edge: t.rules.counter };
  return strike([ours], [theirs], blow)[0]! / strike([theirs], [ours], blow)[0]!;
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
    land = t.rules.ground * (strong.includes(ground) ? 1 : weak.includes(ground) ? -1 : 0);
    if (isRegional(troop)) {
      const { land: own, faction } = REGIONAL[troop];
      land += own === ground ? (faction ? t.land.own : t.land.home) : faction ? 0 : -t.land.away;
    }
  }
  return { land, season: t.rules.season * spring };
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
/** Tài cặp ruột của tướng này đang có hiệu lực. */
const paired = (lead: LeadSide | undefined, general: General) => lead?.bond === "ruot" && lead.chief.id === general;
const heals = ({ troops, lead }: BattleSide, t: Tuning) => {
  const wagons = Object.keys(troops).some((key) => BRANCH[parseTroop(key).branch].role === "keo_luy") ? BATTLE.wagonHeals : 0;
  const vultures = hasTrait(troops, "cuoi_ken") ? AIR.heal : 0;
  return 1 - (1 - wagons) * (1 - vultures) * (1 - orderOf(lead, "le_hai_trieu", t)) * (1 - (paired(lead, "le_hai_trieu") || paired(lead, "ta_nhiet_van") ? BOND.heal : 0));
};

/**
 * Một trận ngoài đồng, mỗi nhịp hai bên đánh cùng lúc. Cùng đầu vào thì luôn cùng kết quả, không may rủi.
 * t: bộ chỉ số, để đánh thử một bản nháp mà không đụng tới bản đang dùng.
 * Công thức và chỉ số theo chien-tranh.json và sim_tran.py của bản thiết kế chiến tranh.
 */
export function fight(ours: BattleSide, theirs: BattleSide, ground: Ground | undefined, t: Tuning = tuning()): BattleResult {
  const [attacker, defender] = [ours, theirs].map((side) => {
    const troops = fighters(side);
    // Tướng đi một mình đánh như chính quân của mình nhưng không ai tăng sức cho tướng.
    return { ...side, troops, ...(side.lead && { lead: { ...side.lead, bond: countTroops(side.troops) ? bondOf(side.lead.chief.id, troops) : "cung" as const } }) };
  }) as [BattleSide, BattleSide];
  const solo = countTroops(ours.troops) === 0;
  const armies = [attacker, defender] as const;
  const sides = armies.map((s) => Object.entries(s.troops).map(([key, count]) => {
    const l = { ...line(key, count, s.beast, ground, t, s.lead), ...(s.shore && { shore: s.shore }) };
    return paired(s.lead, "ho_ne_sinh") ? { ...l, land: Math.max(0, l.land) } : l;
  }));
  const start = sides.map(total);
  const breakAt = armies.map((s) => t.rules.breakAt
    // Tài giữ quân hạ mốc vỡ trận đúng chừng đó điểm so với mốc chung, dù mốc chung được chỉnh.
    - (hasTrait(s.troops, "goi_trieu") ? BATTLE.breakAt - TRAIT.breakAt : hasTrait(s.troops, "dieu_lon") ? BATTLE.breakAt - AIR.breakAt : 0) - (s.hold ?? 0));
  const history: [number, number][] = [];
  const share = (s: number) => total(sides[s]!) / start[s]!;
  /** Sức của lệnh này ở nhịp đang đánh, 0 nếu bên đó không có hoặc lệnh không còn hiệu lực. */
  const order = (s: number, general: General) => {
    const { lead } = armies[s]!;
    if (!lead) return 0;
    const { beats } = t.leader[lead.chief.id];
    return beats > 0 && rageAt(history.length, beats).casting ? orderOf(lead, general, t) : 0;
  };
  const nets = armies.map((s) => hasTrait(s.troops, "tha_luoi"));
  const hooked = armies.map((s) => hasTrait(s.troops, "be_moc"));
  /** Bên này đang bị giữ lại, chưa rút được. */
  const held = (s: number) => order(1 - s, "trinh_bach_lang") > 0 || (hooked[1 - s]! && history.length < NAVY.hookBeats);
  const broken = (s: number) => share(s) <= 0 || (share(s) <= breakAt[s]! - order(s, "ta_nhiet_van") && !held(s));
  let fled: [boolean, boolean] = [false, false];
  while (history.length < t.rules.maxBeats) {
    const hits = [0, 1].map((s) => strike(sides[s]!, sides[1 - s]!, {
      edge: t.rules.counter,
      power: ((armies[s]!.hungry ? 1 - PEOPLE.hungryWeakness : 1) * (armies[s]!.power ?? 1) * (history.length === 0 ? 1 + (armies[s]!.first ?? 0) : 1)
        * (1 + gearShare(armies[s]!.lead?.chief.gear, "vu_khi", t)) * (1 - gearShare(armies[1 - s]!.lead?.chief.gear, "giap", t))
        * (nets[1 - s]! && history.length < TRAIT.netBeats ? 1 - TRAIT.net : 1)
        * (1 + order(s, "kieu_thanh_moc") + order(s, "quach_mai") + order(s, "dinh_lac_nham")) * (1 - order(1 - s, "do_thach_kien"))
        * (history.length === 0 ? (paired(armies[s]!.lead, "quach_mai") ? 1 + BOND.opening : 1) * (paired(armies[1 - s]!.lead, "lam_truc_vi") ? 1 - BOND.opening : 1) * (hasTrait(armies[1 - s]!.troops, "rai_cat") ? 1 - AIR.blind : 1) : 1)),
      first: history.length === 0,
      biggest: order(s, "sa_nhuoc_lan"), riders: order(1 - s, "lam_truc_vi"), swift: order(1 - s, "bui_cu_moc"), bare: order(s, "dang_yen_ba"),
      cover: paired(armies[1 - s]!.lead, "do_thach_kien") ? BOND.cover : 0, volley: order(1 - s, "mac_ung_phong"),
      antiAir: paired(armies[s]!.lead, "kieu_thanh_moc") ? BOND.antiAir : 0, counter: paired(armies[s]!.lead, "dinh_lac_nham") ? BOND.counter : 0, stunned: order(1 - s, "cat_tham"),
      footing: [s, 1 - s].map((side) => ({ bog: order(1 - side, "ho_ne_sinh"), dry: order(side, "vong_trieu") })) as Blow["footing"],
    }));
    for (const s of [0, 1]) sides[1 - s]!.forEach((line, i) => { line.count = Math.max(0, line.count - hits[s]![i]!); });
    fled = [broken(0), broken(1)];
    history.push([standing(sides[0]!), standing(sides[1]!)]);
    if (fled[0] || fled[1]) break;
  }
  const saved = heals(attacker, t);
  const won = share(1) <= breakAt[1]! && share(0) > share(1);
  // Mã Phi Vân đuổi theo: địch thua chạy thì gục thêm một phần quân còn đứng.
  const chased = !won && paired(defender.lead, "ma_phi_van") ? BOND.chase : 0;
  const fallen: Troops = {};
  let revived = 0;
  for (const line of sides[0]!) {
    const gone = attacker.troops[line.key]! - Math.ceil(line.count * (1 - chased) - 1e-9);
    const down = Math.floor(gone * (1 - saved));
    if (solo) continue;
    if (down > 0) fallen[line.key] = down;
    revived += gone - down;
  }
  return {
    // Hết giờ mà chưa ai vỡ thì bên giữ đất ở lại.
    won,
    beats: history.length, history, fallen, ...(revived > 0 && { revived }), broke: fled,
    left: solo ? standing(sides[0]!) : start[0]! - countTroops(fallen), loss: 1 - share(0), enemyLeft: standing(sides[1]!),
    orders: ([0, 1] as const).flatMap((side) => {
      const { lead } = armies[side];
      const duration = lead ? t.leader[lead.chief.id].beats : 0;
      if (!lead || duration <= 0 || orderPower(lead, t) <= 0) return [];
      const casts: BattleOrder[] = [];
      for (let beat = RAGE_BEATS + 1; beat <= history.length; beat += RAGE_BEATS) casts.push({ side, general: lead.chief.id, beat });
      return casts;
    }),
  };
}

const total = (lines: readonly Line[]) => lines.reduce((n, l) => n + l.count, 0);
/** Số lính còn đứng: làm tròn lên từng loại, đúng như cách tính người bị thương, để biểu đồ và kết quả khớp nhau. */
const standing = (lines: readonly Line[]) => lines.reduce((n, l) => n + Math.ceil(l.count - 1e-9), 0);

function line(key: string, count: number, beast: Beast | undefined, ground: Ground | undefined, t: Tuning, lead?: LeadSide): Line {
  const { branch, tier } = parseTroop(key);
  const { role } = BRANCH[branch];
  const stats = beast ? beastStats(beast, tier, t) : statsOf(t.branch[branch], tier, t);
  // Thú sống ở đâu quen đất đó, không được cũng không mất gì vì địa hình.
  return { key, branch, role, count, ...stats, ...(beast ? { land: 0, season: 0 } : edges(branch, ground, t)), bonus: leadBonus(lead, role, ground, t), beast: beast !== undefined };
}

const scaled = (base: CombatStats, k: number): CombatStats => ({ attack: base.attack * k, rate: base.rate, armor: base.armor * k, pierce: base.pierce * k, hp: base.hp * k });
export const beastStats = (beast: Beast, tier: Tier, t: Tuning = tuning()): CombatStats => scaled(t.beast[beast], BEAST_TIER[tier]);

/** Chỉ số ở một bậc. Vũ khí tốt hơn thì đòn mạnh hơn và giáp dày hơn, còn tốc độ đánh giữ nguyên. */
export function statsOf(base: CombatStats, tier: Tier, t: Tuning = tuning()): CombatStats {
  return scaled(base, t.tier[tier]);
}

/** Máu mất của đối thủ sau một đòn: giáp càng dày so với tấn công thì càng cản được nhiều. */
export const hit = (from: CombatStats, to: CombatStats) => (from.attack * from.attack) / (from.attack + Math.max(0, to.armor - from.pierce));

/** Những gì đổi theo từng nhịp. footing: bên đánh rồi tới bên bị đánh, phần lợi thế địa hình bị mất và phần điểm trừ do mùa được bỏ. */
interface Blow {
  /** Mức cộng khi đánh trúng loại mình khắc. */
  edge: number;
  power: number; first: boolean;
  /** Mạnh thêm vào loại quân đông nhất của địch. */
  biggest: number;
  /** Quân cưỡi thú yếu đi, và loại đông nhất của bên đánh yếu đi. */
  riders: number; stunned: number;
  /** Thuyền nhanh của bên đánh yếu đi. bare: phần giáp địch bị bỏ qua. cover: quân bắn và ném của bên bị đánh chịu đòn nhẹ hơn. */
  swift: number; bare: number; cover: number;
  /** Quân bắn và ném của bên đánh yếu đi. antiAir: quân đó đánh quân bay mạnh thêm. counter: đánh loại mình khắc mạnh thêm. */
  volley: number; antiAir: number; counter: number;
  footing: [Footing, Footing];
}
/** Những vai được cộng phần khắc chế khi đánh quân bay. */
const ANTI_AIR: ReadonlySet<Role> = new Set(["cung_bup", "lao_day", "be_lao"]);
const RANGED: ReadonlySet<Role> = new Set(["cung_bup", "lao_day", "quang_lua", "be_lao"]);
/** Nhịp đầu đánh mạnh thêm, và nhịp đầu chịu đòn nhẹ hơn. */
const OPENING: Partial<Record<Troop, number>> = { leo_tan: TRAIT.volley, lua_bay: TRAIT.charge, cuoi_cat: TRAIT.firstBeat };
const SHELTER: Partial<Record<Troop, number>> = { vui_cat: TRAIT.burrow, vo_oc: TRAIT.firstBeat, thuyen_mai: TRAIT.firstBeat, canh_da: TRAIT.firstBeat };
/** Sức của một đòn qua mép nước, 1 khi hai bên gặp nhau bình thường. */
function shoreEdge({ role, shore }: Line, target: Line, first: boolean): number {
  if (!shore) return 1;
  const afloat = isShipRole(role);
  const power = (afloat ? role === "be_lao" : isShooter(role)) ? shore.power : SHORE.weak;
  const edge = shore.role !== "attack" ? 1 : afloat ? (first ? 1 + SHORE.surprise : 1) : 1 + SHORE.height;
  return power * edge * (afloat && target.role === "vach_da" ? 1 - SHORE.shield : 1);
}
interface Footing { bog: number; dry: number }
const FIRM: Footing = { bog: 0, dry: 0 };
const PLAIN: Omit<Blow, "edge"> = { power: 1, first: false, biggest: 0, riders: 0, stunned: 0, swift: 0, bare: 0, cover: 0, volley: 0, antiAir: 0, counter: 0, footing: [FIRM, FIRM] };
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
      // Quân bay đánh quân bay theo vai. Thú thì với tới được, nên chỉ quân đánh gần của người chơi bị yếu đi.
      const skyward = isFlyerRole(target.role) && !isFlyerRole(l.role) && !l.beast;
      const counter = BRANCH[l.branch].beats.includes(target.role) || (skyward && ANTI_AIR.has(l.role)) || (l.shore && SHORE.beats[l.role]?.includes(target.role)) ? blow.edge + blow.counter : 0;
      const aim = !skyward ? 1 : RANGED.has(l.role) ? 1 + blow.antiAir + (l.branch === "be_cung" ? AIR.bows : 0) : AIR.melee;
      const rider = l.role === "cuoi_gio" || l.role === "cuoi_mai" ? 1 - blow.riders : 1;
      const charge = blow.first ? 1 + (OPENING[l.branch] ?? 0) : 1;
      const crush = l.branch === "lan_da" && target === crowd ? 1 + TRAIT.crush : 1;
      const swift = l.role === "thuyen_khoet" ? 1 - blow.swift : 1;
      const blaze = l.branch === "be_lua" && target === crowd ? 1 + NAVY.blaze : 1;
      const bare = blow.first && l.branch === "tho_lan" ? 1 : blow.bare;
      harm += shoreEdge(l, target, blow.first) * l.count * l.rate * hit(l, bare ? { ...target, armor: target.armor * (1 - bare) } : target) * swift * blaze * (RANGED.has(l.role) ? 1 - blow.volley : 1) * aim * footing(l, blow.footing[0]) * (1 + counter) * (1 + l.bonus) * rider * charge * crush * (l === stunned ? 1 - blow.stunned : 1);
    }
    const shell = (blow.first ? 1 - (SHELTER[target.branch] ?? 0) : 1) * (RANGED.has(target.role) ? 1 - blow.cover : 1);
    return (harm * blow.power * shell * (target === crowd ? 1 + blow.biggest : 1) * (target.count / all)) / (target.hp * footing(target, blow.footing[1]));
  });
}
