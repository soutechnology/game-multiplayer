import { BOND, BRANCH, GENERAL, GENERALS, GENERAL_LEVEL, SHARDS, SKILLS, SKILL_MAX, gameDay, PAIR_SLOT_MARKS, forceOfRole, isFlyerRole, isShipRole, roleName, type Force, type General, type Ground, type Branch, type Leader, type Rarity, type Role, type Tier } from "./balance.ts";
import type { CampState, Troops } from "./camp.ts";
import { countTroops, parseTroop, troopKey } from "./camp.ts";
import { forceOf, slowest } from "./squad.ts";
import { campScale, marksOf } from "./craft.ts";
import { noGear, type GearState, type Worn } from "./gear.ts";
import { fullMeter, isGrave, meterAt, type Meter } from "./field.ts";
import { tuning, type Tuning } from "./tuning.ts";

export interface OwnedLeader {
  level: number;
  /** Kinh nghiệm đang có ở cấp hiện tại. */
  exp: number;
  /** Cấp của bốn kỹ năng, theo thứ tự SKILLS. */
  skills: [number, number, number, number];
  /** Loại đất quen đánh, đổi được. */
  ground: Ground | null;
  /** Máu của tướng, từ 0 tới 100, xem field.ts. */
  hp: Meter;
  /** Bị bắt khi mất trại, được thả muộn nhất lúc này. */
  heldUntil: number;
}
export interface LeaderState {
  owned: Partial<Record<General, OwnedLeader>>;
  /** Đã tử trận, chờ tuyển lại. level: cấp lúc mất, chỉ để ghi nhớ, vì tuyển lại là làm lại từ cấp 1. */
  fallen: Partial<Record<General, { level: number; at: number }>>;
  shards: Record<Rarity, number>;
  /** Ngày chơi gần nhất đã nhận mảnh từ bầy đầu đàn. */
  alphaDay?: number;
  /** Số trận thắng thú để tính mảnh, và ngày đã nhận quà trận thắng đầu tiên. */
  wins: number;
  day: number;
  gear: GearState;
  /** Cặp tướng người chơi cài sẵn để xuất quân, theo thứ tự ưu tiên. */
  pairs: Lead[];
}

/** Tướng dẫn một đạo quân. */
export interface Lead { chief: General; deputy?: General }
/** Bản chụp của tướng lúc vào trận, đủ để tính trận mà không cần biết gì thêm về trại. */
export interface LeadSide {
  chief: { id: General; skills: OwnedLeader["skills"]; ground: Ground | null; /** Cấp và máu, chỉ dùng khi tướng đi một mình. */ level?: number; hp?: number; /** Trang bị đang đeo. Chỉ đồ của tướng chính có tác dụng. */ gear?: Worn };
  deputy?: { id: General; skills: OwnedLeader["skills"] };
  /** Hợp với đạo đang dẫn tới đâu, xem bondOf. Bỏ trống là cùng quân chủng nhưng không phải quân ruột. */
  bond?: Bond;
}

export const freshLeader = (): OwnedLeader => ({ level: 1, exp: 0, skills: [1, 1, 1, 1], ground: null, hp: fullMeter(0), heldUntil: 0 });
export const newLeaders = (first?: Leader): LeaderState => ({
  owned: first ? { [first]: freshLeader() } : {}, fallen: {}, shards: { su_thi: 0, huyen_thoai: 0 }, wins: 0, day: 0, gear: noGear(), pairs: [],
});
export const ownedLeaders = (camp: CampState) => GENERALS.filter((g) => camp.leaders.owned[g]);

// ------------------------------------------------------------------ Chiêu mộ và rèn

/** Số ô cài cặp tướng đang mở. */
export const pairSlots = (camp: CampState) => PAIR_SLOT_MARKS.filter((m) => marksOf(camp) >= m).length;
export function pairsBlocked(camp: CampState, pairs: readonly Lead[]): string | null {
  if (pairs.length > pairSlots(camp)) return `Bậc Trại hiện chỉ cài được ${pairSlots(camp)} cặp tướng.`;
  const seen = new Set<string>();
  for (const { chief, deputy } of pairs) {
    if (chief === deputy) return "Tướng chính và phó tướng phải là hai người.";
    const missing = [chief, deputy].find((g) => g && !camp.leaders.owned[g] && !camp.leaders.fallen[g]);
    if (missing) return `Bạn chưa có ${GENERAL[missing].name}.`;
    const key = `${chief}:${deputy ?? ""}`;
    if (seen.has(key)) return "Cặp này đã có trong danh sách.";
    seen.add(key);
  }
  return null;
}
const shardCost = (general: General, legend: number) => Math.ceil(legend * (GENERAL[general].rarity === "su_thi" ? SHARDS.epicShare : 1));
export const unlockCost = (general: General) => shardCost(general, SHARDS.unlock);
/** Số mảnh để kỹ năng này lên cấp kế. null là đã cao nhất. */
export function skillCost(general: General, skill: number, level: number): number | null {
  const legend = SHARDS.skills[skill]?.[level - 1];
  return legend === undefined ? null : shardCost(general, legend);
}
/** Cấp tướng cần có để một kỹ năng lên cấp này. */
export const levelForSkill = (level: number) => (level - 1) * GENERAL_LEVEL.perSkill;
/** Cấp tướng cao nhất bằng Bậc Trại của trại. */
export const leaderCap = (camp: CampState) => Math.max(1, Math.min(GENERAL_LEVEL.max, marksOf(camp)));
export const expToNext = (level: number) => Math.round(GENERAL_LEVEL.base * level ** GENERAL_LEVEL.power);

export function unlockBlocked(camp: CampState, general: General): string | null {
  const { seasonal, rarity, name } = GENERAL[general];
  if (camp.leaders.owned[general]) return `${name} đã ở trong trại.`;
  if (seasonal && !camp.leaders.fallen[general]) return `${name} chỉ tới qua sự kiện cuối mùa.`;
  if (camp.buildings.dai_tuong.level < 1) return "Cần dựng Đá Khắc Tên trước.";
  return camp.leaders.shards[rarity] < unlockCost(general) ? "Chưa đủ mảnh tướng." : null;
}
export function skillBlocked(camp: CampState, general: General, skill: number): string | null {
  const own = camp.leaders.owned[general];
  if (!own) return "Bạn chưa có tướng này.";
  const level = own.skills[skill];
  const cost = level === undefined ? null : skillCost(general, skill, level);
  if (cost === null) return "Kỹ năng này đã cao nhất.";
  if (camp.buildings.dai_tuong.level < 1) return "Cần dựng Đá Khắc Tên trước.";
  if (own.level < levelForSkill(level! + 1)) return `Cần tướng cấp ${levelForSkill(level! + 1)}.`;
  return camp.leaders.shards[GENERAL[general].rarity] < cost ? "Chưa đủ mảnh tướng." : null;
}
export function unlockLeader(camp: CampState, general: General): void {
  camp.leaders.shards[GENERAL[general].rarity] -= unlockCost(general);
  delete camp.leaders.fallen[general];
  camp.leaders.owned[general] = freshLeader();
}
export function raiseSkill(camp: CampState, general: General, skill: number): void {
  const own = camp.leaders.owned[general]!;
  camp.leaders.shards[GENERAL[general].rarity] -= skillCost(general, skill, own.skills[skill]!)!;
  own.skills[skill]!++;
}

/** Cộng kinh nghiệm. Chạm mức cấp cao nhất hiện được phép thì phần dư không giữ lại. */
export function giveExp(camp: CampState, general: General, exp: number): void {
  const own = camp.leaders.owned[general];
  if (!own) return;
  const cap = leaderCap(camp);
  own.exp += exp;
  while (own.level < cap && own.exp >= expToNext(own.level)) own.exp -= expToNext(own.level++);
  if (own.level >= cap) own.exp = Math.min(own.exp, expToNext(own.level) - 1);
}
/** Thưởng sau một trận thắng thú: kinh nghiệm cho tướng dẫn quân, và mảnh tướng. Trả về số mảnh vừa nhận. */
export function rewardWin(camp: CampState, command: Lead | undefined, now: number, pace: number, scale = 1): Record<Rarity, number> {
  const exp = Math.round(GENERAL_LEVEL.perFight * campScale(camp) * scale);
  if (command) {
    giveExp(camp, command.chief, exp);
    if (command.deputy) giveExp(camp, command.deputy, exp * GENERAL_LEVEL.deputyShare);
  }
  const { leaders } = camp;
  const got: Record<Rarity, number> = { su_thi: 0, huyen_thoai: 0 };
  // Bầy cấp cao tính nhiều trận hơn, nên mảnh sử thi cũng tới nhanh hơn theo cấp.
  const before = Math.floor(leaders.wins / SHARDS.winsPerEpic);
  leaders.wins += scale;
  got.su_thi += Math.floor(leaders.wins / SHARDS.winsPerEpic) - before;
  const today = gameDay(now, pace);
  if (leaders.day !== today) {
    leaders.day = today;
    got.su_thi += SHARDS.daily.su_thi;
    got.huyen_thoai += SHARDS.daily.huyen_thoai;
  }
  leaders.shards.su_thi += got.su_thi;
  leaders.shards.huyen_thoai += got.huyen_thoai;
  return got;
}

export function leadersPower(camp: CampState): number {
  let power = 0;
  for (const g of ownedLeaders(camp)) {
    const own = camp.leaders.owned[g]!;
    const spent = own.skills.reduce((sum, level, skill) => {
      for (let l = 1; l < level; l++) sum += skillCost(g, skill, l)!;
      return sum;
    }, 0);
    power += 10 * own.level ** 2 + spent * (GENERAL[g].rarity === "huyen_thoai" ? 40 : 20);
  }
  return power;
}

// ------------------------------------------------------------------ Dẫn quân

/** Vì sao tướng này chưa đi được, null là đi được. busy: những tướng đang ở ngoài trại. */
export function leaderBusy(camp: CampState, general: General, busy: readonly General[], now: number, pace: number): string | null {
  const own = camp.leaders.owned[general];
  const { name } = GENERAL[general];
  if (!own) return camp.leaders.fallen[general] ? `${name} đã tử trận.` : "Bạn chưa có tướng này.";
  if (busy.includes(general)) return `${name} đang dẫn đạo khác.`;
  if (own.heldUntil > now) return `${name} đang bị bắt.`;
  return isGrave(meterAt(own.hp, now, pace)) ? `${name} đang trọng thương, cần dưỡng thương.` : null;
}
/** Kinh nghiệm nhiều thì đứng trước, bằng nhau thì theo thứ tự trong GENERALS. */
export const bestLeader = (camp: CampState, busy: readonly General[], now: number, pace: number): General | undefined =>
  ownedLeaders(camp).filter((g) => !leaderBusy(camp, g, busy, now, pace)).sort((a, b) => camp.leaders.owned[b]!.level - camp.leaders.owned[a]!.level)[0];

export function leadSide(camp: CampState, command: Lead | undefined, now = 0, pace = 1, troops?: Troops): LeadSide | undefined {
  const chief = command && camp.leaders.owned[command.chief];
  if (!chief) return undefined;
  const deputy = command.deputy && camp.leaders.owned[command.deputy];
  const gear = camp.leaders.gear.worn[command.chief];
  return {
    chief: { id: command.chief, skills: [...chief.skills], ground: chief.ground, level: chief.level, hp: meterAt(chief.hp, now, pace), ...(gear && { gear: { ...gear } }) },
    ...(deputy && { deputy: { id: command.deputy!, skills: [...deputy.skills] } }),
    ...(troops && { bond: bondOf(command.chief, troops) }),
  };
}

// ------------------------------------------------------------------ Tướng hợp quân

/** ruot: quân ruột chiếm từ nửa đạo. cung: cùng quân chủng. khac: khác quân chủng, ví dụ tướng bộ dẫn thuyền. */
export type Bond = "ruot" | "cung" | "khac";
/** Vai này có phải quân ruột của tướng không. Quân vùng, thuyền và quân bay tính theo vai. */
export const isOwnRole = (general: General, role: Role): boolean => GENERAL[general].branch === role || GENERAL[general].also === role;
/** Tướng dẫn được quân chủng này. Vọng Triều không chuyên quân nào nên dẫn đâu cũng được. */
export const leadsKind = (general: General, force: Force): boolean => {
  const { branch, also } = GENERAL[general];
  return branch === null || forceOfRole(branch) === force || (also !== undefined && forceOfRole(also) === force);
};
export function bondOf(general: General, troops: Troops): Bond {
  const all = countTroops(troops);
  // Tướng đi một mình đánh như chính quân của mình.
  if (all === 0) return "cung";
  const own = Object.entries(troops).reduce((n, [key, count]) => n + (isOwnRole(general, BRANCH[parseTroop(key).branch].role) ? count : 0), 0);
  if (own >= all * BOND.share) return "ruot";
  return leadsKind(general, forceOf(troops)) ? "cung" : "khac";
}
/** Tài cặp ruột của tướng này đang có hiệu lực với đạo này. */
export const hasPair = (lead: Lead | undefined, troops: Troops, general: General): boolean => lead?.chief === general && bondOf(general, troops) === "ruot";

const SOLO_LOOK: Branch = "vach_da";
/** Đi một mình thì luôn đi bộ, nên tướng thủy và tướng bay đánh như người vác khiên. */
export const soloRole = (general: General): Branch => {
  const { branch } = GENERAL[general];
  return branch === null || isShipRole(branch) || isFlyerRole(branch) ? SOLO_LOOK : branch;
};
/**
 * Tướng đi một mình đánh như một tốp lính cùng nghề. Cấp càng cao thì tốp càng đông và bậc càng cao, nên tấn công, giáp và máu tăng theo.
 * Tướng đang mất máu thì yếu đi theo đúng phần máu còn lại.
 */
export const SOLO = { men: 30, perLevel: 6, tierEvery: 10, speed: 1.25 } as const;
export function soloTroops({ chief: { id, level = 1, hp = 100 } }: LeadSide): Troops {
  const tier = Math.min(5, 1 + Math.floor(level / SOLO.tierEvery)) as Tier;
  return { [troopKey(soloRole(id), tier)]: Math.max(1, Math.round(((SOLO.men + SOLO.perLevel * (level - 1)) * hp) / 100)) };
}
/** Đạo này chỉ có tướng, không còn lính nào đứng được. */
export const isSolo = ({ troops, leaders }: { troops: Troops; leaders?: Lead | undefined }): boolean => leaders !== undefined && countTroops(troops) === 0;
/** Tướng dẫn thì cả đạo đi nhanh hơn, tướng cưỡi thú còn nhanh hơn nữa. */
export const LED_SPEED = { any: 0.05, rider: 0.1 } as const;
export const ledSpeed = (lead: Lead | undefined): number => {
  const branch = lead && GENERAL[lead.chief].branch;
  return lead ? (branch === "cuoi_gio" || branch === "cuoi_mai" ? LED_SPEED.rider : LED_SPEED.any) : 0;
};
/** Tốc độ của cả đạo, chưa nhân mức chung của bản đồ. */
export const squadSpeed = (troops: Troops, lead: Lead | undefined): number =>
  (countTroops(troops) || !lead ? slowest(troops) : tuning().speed[soloRole(lead.chief)] * SOLO.speed) * (1 + ledSpeed(lead));

/** Lệnh tướng ở kỹ năng cấp 1 mạnh bằng một nửa cấp 5, mỗi cấp thêm một phần tám. */
const strength = (lead: LeadSide) => (0.5 + ((lead.chief.skills[0] - 1) * 0.5) / (SKILL_MAX - 1)) * (lead.bond === "ruot" ? 1 + BOND.order : lead.bond === "khac" ? BOND.foreign : 1);
export const orderPower = (lead: LeadSide, t: Tuning = tuning()) => Math.min(1, t.leader[lead.chief.id].power * strength(lead));
/** Sức của kỹ năng nền riêng nếu chủ tướng đúng là người này, không thì 0. Tăng theo cấp tuyệt chiêu. */
export const nenOf = (lead: LeadSide | undefined, general: General) => (lead?.chief.id === general ? Math.min(1, (GENERAL[general].nen?.power ?? 0) * strength(lead)) : 0);
/** Lời mô tả kỹ năng nền riêng ở một cấp, null khi tướng không có. */
export const nenText = (general: General, level: number): string | null => {
  const { nen } = GENERAL[general];
  return nen ? nen.text.replace("{p}", String(Math.round(nen.power * (0.5 + ((level - 1) * 0.5) / (SKILL_MAX - 1)) * 1000) / 10).replace(".", ",")) : null;
};
/** Sức của lệnh nếu chủ tướng đúng là người này, không thì 0. */
export const orderOf = (lead: LeadSide | undefined, general: General, t: Tuning = tuning()) => (lead?.chief.id === general ? orderPower(lead, t) : 0);

/** Phần sức đánh được cộng cho một vai quân: sở trường, quen đất và phối hợp, có trần. */
export function leadBonus(lead: LeadSide | undefined, role: Role, ground: Ground | undefined, t: Tuning = tuning()): number {
  if (!lead) return 0;
  const { own, kin, land, pair, cap } = t.lead;
  const expert = ({ id, skills }: { id: General; skills: OwnedLeader["skills"] }) =>
    ((isOwnRole(id, role) ? own : GENERAL[id].branch !== null && leadsKind(id, forceOfRole(role)) ? kin : 0) * skills[1]) / SKILL_MAX;
  const { chief, deputy } = lead;
  return Math.min(cap, expert(chief)
    + (ground !== undefined && chief.ground === ground ? (land * chief.skills[2]) / SKILL_MAX : 0)
    + (deputy ? (expert(deputy) * pair * chief.skills[3]) / SKILL_MAX : 0));
}

/** Tướng nào hợp với đội hình này nhất, để gợi ý. */
export function leaderFor(camp: CampState, troops: Troops, busy: readonly General[], now: number, pace: number): General | undefined {
  const all = Math.max(1, countTroops(troops));
  const fit = (g: General) => {
    const share = Object.entries(troops).reduce((n, [key, count]) => n + (isOwnRole(g, BRANCH[parseTroop(key).branch].role) ? count : 0), 0) / all;
    return share * 20 + camp.leaders.owned[g]!.level - (bondOf(g, troops) === "khac" ? 100 : 0);
  };
  return ownedLeaders(camp).filter((g) => !leaderBusy(camp, g, busy, now, pace)).sort((a, b) => fit(b) - fit(a))[0];
}
export const orderText = (general: General, scale: number, t: Tuning = tuning()) => {
  const { power, beats } = t.leader[general];
  return GENERAL[general].text.replaceAll("{p}", String(Math.round(power * scale * 1000) / 10).replace(".", ",")).replaceAll("{b}", String(beats));
};
export const FORCE_NAME: Record<Force, string> = { bo: "quân bộ", thuy: "thuyền", khong: "quân bay" };
/** Tên quân ruột để hiện cho người chơi. */
export const favourName = (general: General): string => {
  const { branch, also } = GENERAL[general];
  const nameOf = (role: Role) => (isShipRole(role) ? `thuyền vai ${roleName(role)}` : isFlyerRole(role) ? `quân bay vai ${roleName(role)}` : `${BRANCH[role].name} và quân vùng cùng vai`);
  const text = [branch, also].filter((r) => r != null).map(nameOf).join(", ");
  return text.charAt(0).toUpperCase() + text.slice(1);
};
export const skillText = (general: General, skill: number, level: number, t: Tuning = tuning()): string => {
  const pct = (n: number) => `${String(Math.round(n * 1000) / 10).replace(".", ",")}%`;
  const share = level / SKILL_MAX;
  const { branch } = GENERAL[general];
  switch (SKILLS[skill]) {
    case "Tuyệt chiêu": return `${GENERAL[general].order}. ${orderText(general, 0.5 + ((level - 1) * 0.5) / (SKILL_MAX - 1), t)}`;
    case "Sở trường": return branch ? `${favourName(general)} đánh mạnh hơn ${pct(t.lead.own * share)}, các loại ${FORCE_NAME[forceOfRole(branch)]} khác mạnh hơn ${pct(t.lead.kin * share)}.` : "Tướng này không chuyên binh chủng nào.";
    case "Quen đất": return `Cả đạo đánh mạnh hơn ${pct(t.lead.land * share)} trên loại đất đã chọn.`;
    default: return `Khi làm chủ tướng, nhận thêm ${pct(t.lead.pair * share)} sở trường của phó tướng.`;
  }
};
/** Tác dụng ở cấp kế. null là đã cao nhất, chuỗi rỗng là lên cấp cũng không đổi gì. */
export function nextSkillText(general: General, skill: number, level: number, t: Tuning = tuning()): string | null {
  if (level >= SKILL_MAX) return null;
  const next = skillText(general, skill, level + 1, t);
  if (next === skillText(general, skill, level, t)) return "";
  // Tên lệnh đã nằm ở dòng cấp đang có.
  return SKILLS[skill] === "Tuyệt chiêu" ? next.slice(GENERAL[general].order.length + 2) : next;
}

// ------------------------------------------------------------------ Bị bắt

const HOUR = 3_600_000;
/** Mất trại thì một tướng đang ở nhà bị bắt. Trả về người bị bắt. */
export function captureLeader(camp: CampState, busy: readonly General[], now: number, pace: number): General | undefined {
  const caught = bestLeader(camp, busy, now, pace);
  if (caught) camp.leaders.owned[caught]!.heldUntil = now + (GENERAL_LEVEL.heldHours * HOUR) / pace;
  return caught;
}
export function freeLeaders(camp: CampState): void {
  for (const g of ownedLeaders(camp)) camp.leaders.owned[g]!.heldUntil = 0;
}
