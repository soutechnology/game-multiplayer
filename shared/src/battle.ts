import { AIR, ALPHA, BATTLE, RAGE, BEAST, BEAST_LEVELS, BEAST_TIER, BOND, BRANCH, NAVY, PEOPLE, REGIONAL, TRAIT, isFlyerRole, isRegional, type Beast, type CombatStats, type General, type Ground, type Role, type Tier, type Troop, SHORE, isShipRole, isShooter } from "./balance.ts";
import { bondOf, leadBonus, orderOf, nenOf, orderPower, soloTroops, type LeadSide } from "./leaders.ts";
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
  /** Thanh nộ [mình, địch] sau từng nhịp, từ 0 tới 1. */
  rage: [number, number][];
  /** Bên nào đã vỡ trận lúc trận dừng: [công, thủ]. Cả hai false là đánh hết số nhịp. */
  broke: [boolean, boolean];
  /** Trận bị dừng giữa chừng: không bên nào thắng. */
  truce?: true;
}

/** Bầy thú bị bỏ dở lành hẳn sau chừng này giây. */
export const BEAST_HEAL_SECONDS = 180;

/** Dừng một trận đã tính sẵn ở phần done (0 tới 1) của nó: chỉ giữ những nhịp đã đánh và phần người gục tương ứng. */
export function cutBattle(result: BattleResult, start: readonly [number, number], done: number): BattleResult {
  const beats = Math.floor(Math.min(1, Math.max(0, done)) * result.beats);
  const history = result.history.slice(0, beats);
  const [left, enemyLeft] = history.at(-1) ?? start;
  const share = start[0] > result.left ? Math.min(1, Math.max(0, start[0] - left) / (start[0] - result.left)) : 0;
  const fallen = Object.fromEntries(Object.entries(result.fallen).map(([k, n]) => [k, Math.floor(n! * share)]).filter(([, n]) => n));
  return {
    won: false, beats, history, rage: result.rage.slice(0, beats), fallen, left, enemyLeft, loss: result.loss * share, broke: [false, false], truce: true,
    orders: result.orders.filter((o) => o.beat <= beats), ...(result.revived && { revived: Math.floor(result.revived * share) }),
  };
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
export const beastSide = (beast: Beast, level: number, alpha?: boolean): BattleSide => ({ troops: beastTroops(beast, level, alpha), beast });

export const beastTroops = (beast: Beast, level: number, alpha?: boolean): Troops => {
  const [count, tier] = BEAST_LEVELS[level - 1]!;
  return { [troopKey(BEAST[beast].like, tier)]: alpha ? count * ALPHA.troops : count };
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
  return 1 - (1 - wagons) * (1 - vultures) * (1 - nenOf(lead, "le_hai_trieu")) * (1 - (paired(lead, "le_hai_trieu") || paired(lead, "ta_nhiet_van") ? BOND.heal : 0));
};

/**
 * Một trận ngoài đồng, mỗi nhịp hai bên đánh cùng lúc. Cùng đầu vào thì luôn cùng kết quả, không may rủi.
 * t: bộ chỉ số, để đánh thử một bản nháp mà không đụng tới bản đang dùng.
 * Công thức và chỉ số theo chien-tranh.json và sim_tran.py của bản thiết kế chiến tranh.
 */
export function fight(ours: BattleSide, theirs: BattleSide, ground: Ground | undefined, t: Tuning = tuning()): BattleResult {
  return fightGroup([{ side: ours, join: 0 }], theirs, ground, t).parties[0]!;
}

/** Một đạo trong phe đánh. join: số nhịp đã đánh xong lúc đạo này nhập trận, 0 là đánh từ đầu. */
export interface Party { side: BattleSide; join: number }
/** Kết quả của từng đạo đánh, và của bên bị đánh (history là [quân mình, tổng quân các đạo đang đánh]). */
export interface GroupResult { parties: BattleResult[]; defender: BattleResult }

/**
 * Nhiều đạo cùng đánh một đối thủ (đánh hội đồng). Cả phe đánh bào chung một thanh quân của bên bị đánh, còn đòn của bên bị đánh
 * chia cho các đạo theo số lính đang đứng, nên đi đông thì mỗi đạo mất ít máu hơn. Khắc chế tính riêng cho quân của từng đạo.
 * Mỗi đạo tự vỡ trận và rút khi quân mình xuống tới mốc; trận dừng khi bên bị đánh vỡ, hoặc mọi đạo đánh đã rút.
 * Đạo nhập sau không đổi những nhịp đã đánh. Đúng một đạo thì ra y như một trận tay đôi.
 */
export function fightGroup(parties: readonly Party[], theirs: BattleSide, ground: Ground | undefined, t: Tuning = tuning()): GroupResult {
  const ready = (side: BattleSide): BattleSide => {
    const troops = fighters(side);
    // Tướng đi một mình đánh như chính quân của mình nhưng không ai tăng sức cho tướng.
    return { ...side, troops, ...(side.lead && { lead: { ...side.lead, bond: countTroops(side.troops) ? bondOf(side.lead.chief.id, troops) : "cung" as const } }) };
  };
  const unit = (given: BattleSide, join: number) => {
    const army = ready(given);
    const lines = Object.entries(army.troops).map(([key, count]) => {
      const l = { ...line(key, count, army.beast, ground, t, army.lead), ...(army.shore && { shore: army.shore }) };
      return paired(army.lead, "ho_ne_sinh") ? { ...l, land: Math.max(0, l.land) } : l;
    });
    const breakAt = t.rules.breakAt
      // Tài giữ quân hạ mốc vỡ trận đúng chừng đó điểm so với mốc chung, dù mốc chung được chỉnh.
      - (hasTrait(army.troops, "goi_trieu") ? BATTLE.breakAt - TRAIT.breakAt : hasTrait(army.troops, "dieu_lon") ? BATTLE.breakAt - AIR.breakAt : 0) - (army.hold ?? 0);
    return { given, army, join, lines, start: total(lines), breakAt, history: [] as [number, number][], rage: 0, casting: 0, casts: [] as number[], gauge: [] as number[], fled: false, fledAt: 0, nets: hasTrait(army.troops, "tha_luoi"), hooked: hasTrait(army.troops, "be_moc") };
  };
  type Unit = ReturnType<typeof unit>;
  const attackers = parties.map((p) => unit(p.side, p.join));
  const defender = unit(theirs, 0);
  let beat = 0;
  const share = (u: Unit) => total(u.lines) / u.start;
  /** Sức của lệnh này ở nhịp đang đánh, 0 nếu bên đó không có hoặc lệnh không còn hiệu lực. */
  const order = (u: Unit, general: General) => {
    const { lead } = u.army;
    if (!lead) return 0;
    return u.casting > 0 ? orderOf(lead, general, t) : 0;
  };
  /** u đang bị foes giữ lại, chưa rút được. */
  const held = (u: Unit, foes: readonly Unit[]) => foes.some((f) => order(f, "trinh_bach_lang") > 0 || (f.hooked && beat - u.join < NAVY.hookBeats));
  const broken = (u: Unit, foes: readonly Unit[]) => share(u) <= 0 || (share(u) <= u.breakAt - order(u, "ta_nhiet_van") && !held(u, foes));
  /** Đòn from đánh vào to trong nhịp này, theo từng loại quân của to. */
  const blows = (from: Unit, to: Unit) => {
    const age = beat - from.join;
    return strike(from.lines, to.lines, {
      edge: t.rules.counter,
      power: ((from.army.hungry ? 1 - PEOPLE.hungryWeakness : 1) * (from.army.power ?? 1) * (age === 0 ? 1 + (from.army.first ?? 0) : 1)
        * (1 + gearShare(from.army.lead?.chief.gear, "vu_khi", t)) * (1 - gearShare(to.army.lead?.chief.gear, "giap", t))
        * (to.nets && beat - to.join < TRAIT.netBeats ? 1 - TRAIT.net : 1)
        * (1 + order(from, "ma_phi_van") * (1 + Math.min(1, (1 - share(to)) / (1 - to.breakAt))) + order(from, "kieu_thanh_moc") + order(from, "quach_mai") + order(from, "dinh_lac_nham")) * (1 - order(to, "do_thach_kien"))
        * (age === 0 ? (paired(from.army.lead, "quach_mai") ? 1 + BOND.opening : 1) * (paired(to.army.lead, "lam_truc_vi") ? 1 - BOND.opening : 1) * (hasTrait(to.army.troops, "rai_cat") ? 1 - AIR.blind : 1) : 1)),
      first: age === 0,
      biggest: order(from, "sa_nhuoc_lan"), riders: order(to, "lam_truc_vi"), swift: order(to, "bui_cu_moc"), bare: order(from, "dang_yen_ba"),
      cover: paired(to.army.lead, "do_thach_kien") || paired(to.army.lead, "bui_cu_moc") ? BOND.cover : 0, volley: order(to, "mac_ung_phong"),
      antiAir: paired(from.army.lead, "kieu_thanh_moc") ? BOND.antiAir : 0, counter: paired(from.army.lead, "dinh_lac_nham") ? BOND.counter : 0, stunned: order(to, "cat_tham"),
      footing: [from, to].map((u) => ({ bog: order(u === from ? to : from, "ho_ne_sinh"), dry: order(u, "vong_trieu") })) as Blow["footing"],
    });
  };
  const hurt = (u: Unit, hits: readonly number[], weight: number) => u.lines.forEach((l, i) => { l.count = Math.max(0, l.count - hits[i]! * weight); });
  // Trận dài tối đa maxBeats nhịp tính từ đạo vào sau cùng, để viện binh còn kịp đánh.
  const last = Math.max(...attackers.map((u) => u.join)) + t.rules.maxBeats;
  while (beat < last) {
    const active = attackers.filter((u) => u.join <= beat && !u.fled);
    const crowd = active.reduce((n, u) => n + total(u.lines), 0);
    // Nộ đầy từ nhịp trước thì nhịp này tung chiêu.
    for (const u of [...active, defender]) {
      const { lead } = u.army;
      if (!lead || u.rage < 1 || t.leader[lead.chief.id].beats <= 0 || orderPower(lead, t) <= 0) continue;
      u.rage = 0;
      u.casting = t.leader[lead.chief.id].beats;
      u.casts.push(beat + 1);
    }
    // Tính hết đòn của hai bên trước khi trừ, vì đánh cùng lúc.
    const out = active.map((u) => ({ u, dealt: blows(u, defender), taken: blows(defender, u), weight: total(u.lines) / crowd }));
    const before = [defender, ...active].map((u) => [u, u.lines.map((l) => l.count)] as const);
    for (const { u, dealt, taken, weight } of out) { hurt(defender, dealt, 1); hurt(u, taken, weight); }
    // Đèn Về: một phần quân vừa gục trong nhịp này đứng dậy lại.
    for (const [u, had] of before) {
      const back = order(u, "le_hai_trieu");
      if (back > 0) u.lines.forEach((l, i) => { l.count += (had[i]! - l.count) * back; });
    }
    for (const u of active) u.fled = broken(u, [defender]);
    defender.fled = broken(defender, active);
    // Tích nộ. Đang tung chiêu thì nộ chưa tích.
    const lost = new Map(before.map(([u, had]) => [u, had.reduce((n, count, i) => n + count - u.lines[i]!.count, 0)]));
    const attackersLost = active.reduce((n, u) => n + lost.get(u)!, 0) / active.reduce((n, u) => n + u.start, 0);
    for (const u of [...active, defender]) {
      if (u.casting > 0) u.casting--;
      else if (u.army.lead) {
        const own = lost.get(u)! / u.start;
        const dealt = u === defender ? attackersLost : lost.get(defender)! / defender.start;
        u.rage = Math.min(1, u.rage + RAGE.beat + RAGE.loss * (own + dealt));
      }
    }
    beat++;
    for (const u of active) if (u.fled) u.fledAt = beat;
    // Viện binh chưa tới vẫn tính đủ quân, để bên thủ không thấy quân địch đột nhiên hụt rồi lại đầy.
    const there = attackers.filter((u) => !u.fled);
    for (const u of [...attackers, defender]) u.gauge.push(Math.round(u.rage * 1_000) / 1_000);
    for (const u of attackers) u.history.push([standing(u.lines), standing(defender.lines)]);
    defender.history.push([standing(defender.lines), there.reduce((n, u) => n + standing(u.lines), 0)]);
    if (defender.fled || attackers.every((u) => u.fled)) break;
  }
  // Đạo đã rút từ nhịp trước thì không được tính thắng nhờ những đạo ở lại.
  const wins = (u: Unit) => !(u.fled && u.fledAt < beat) && share(defender) <= defender.breakAt && share(u) > share(defender);
  const winners = attackers.filter(wins);
  /** chased: phần quân còn đứng gục thêm vì bị đuổi theo. */
  const result = (u: Unit, won: boolean, chased: number, enemyFled: boolean, enemyLeft: number, foes: readonly Unit[], history: [number, number][]): BattleResult => {
    const solo = countTroops(u.given.troops) === 0;
    const saved = heals(u.army, t);
    const fallen: Troops = {};
    let revived = 0;
    for (const l of u.lines) {
      const gone = u.army.troops[l.key]! - Math.ceil(l.count * (1 - chased) - 1e-9);
      const down = Math.floor(gone * (1 - saved));
      if (solo) continue;
      if (down > 0) fallen[l.key] = down;
      revived += gone - down;
    }
    return {
      won,
      beats: beat, history, fallen, ...(revived > 0 && { revived }), broke: [u.fled, enemyFled],
      left: solo ? standing(u.lines) : u.start - countTroops(fallen), loss: 1 - share(u), enemyLeft,
      orders: [u, ...foes].flatMap((each, i) => each.casts.map((at): BattleOrder => ({ side: i ? 1 : 0, general: each.army.lead!.chief.id, beat: at }))),
      rage: u.gauge.map((mine, i): [number, number] => [mine, foes[0]?.gauge[i] ?? 0]),
    };
  };
  // Mã Phi Vân đuổi theo: địch thua chạy thì gục thêm một phần quân còn đứng.
  const chase = (foes: readonly Unit[]) => (foes.some((f) => paired(f.army.lead, "ma_phi_van")) ? BOND.chase : 0);
  const still = defender.history.at(-1)![1];
  return {
    // Hết giờ mà chưa ai vỡ thì bên giữ đất ở lại.
    parties: attackers.map((u) => {
      const won = winners.includes(u);
      return result(u, won, won ? 0 : chase([defender]), defender.fled, standing(defender.lines), [defender], u.history);
    }),
    defender: result(defender, winners.length === 0, winners.length ? chase(winners) : 0, attackers.every((u) => u.fled), still, attackers, defender.history),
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
