import { AIR, BATTLE, BOND, BRANCH, FLYER, NAVY, SHIP, TRAIT, forceOfRole, loadOf, isFlyer, isRegional, isShip, isShooter, type Force, type Ship, type Troop } from "./balance.ts";
import { hasTrait } from "./battle.ts";
import { tuning } from "./tuning.ts";
import { countTroops, loadPower, parseTroop, type Troops } from "./camp.ts";
import { UNIT_STATS } from "./constants.ts";
import { hasPair, type Lead } from "./leaders.ts";
import type { Army } from "./protocol.ts";

const kinds = (troops: Troops) => [...new Set(Object.keys(troops).map((key) => parseTroop(key).branch))];

/** Quân chủng của đạo. Các quân chủng không bao giờ đi chung một đạo. */
export const forceOf = (troops: Troops): Force => { const [first] = kinds(troops); return first ? forceOfRole(BRANCH[first].role) : "bo"; };
/** Đạo này là đội bay. */
export const isAirborne = (troops: Troops): boolean => kinds(troops).some(isFlyer);
/** Đạo này là đoàn thuyền. */
export const isFleet = (troops: Troops): boolean => kinds(troops).some(isShip);

/** Vì sao đội hình này không đi được, null là đi được. */
export function squadProblem(troops: Troops): string | null {
  const all = kinds(troops);
  if (all.length > BATTLE.branches) return `Mỗi đạo mang tối đa ${BATTLE.branches} binh chủng.`;
  if (all.some(isShip) && !all.every(isShip)) return "Thuyền và quân bộ phải đi hai đạo riêng. Quân bộ lên thuyền ở bờ nước.";
  if (all.some(isFlyer) && !all.every(isFlyer)) return "Quân bay phải đi một đội riêng, không đi chung với quân bộ hay thuyền.";
  return all.filter(isRegional).length > 1 ? "Mỗi đạo chỉ mang được một loại quân vùng." : null;
}

/**
 * Đội hình mang được nhiều nhất cho một chuyến thu thập: chọn tổ hợp binh chủng có tổng sức chở lớn nhất, loại chở khỏe vào trước,
 * rồi các loại khác vào cho đầy đạo. boost: loại quân làm cả đạo lấy được nhiều hơn theo tỷ lệ của nó trong đạo, ví dụ Thuyền Khoét đánh cá.
 */
export function fullestSquad(home: Troops, capacity: number, boost?: { branch: Troop; gain: number }): Troops {
  const boosted = (key: string) => (parseTroop(key).branch === boost?.branch ? 1 : 0);
  const load = (key: string) => loadOf(parseTroop(key).branch);
  const order = Object.keys(home).filter((key) => home[key]! > 0).sort((a, b) => boosted(b) - boosted(a) || load(b) - load(a) || parseTroop(b).tier - parseTroop(a).tier);
  const branches = [...new Set(order.map((key) => parseTroop(key).branch))];
  let best: Troops = {};
  let most = 0;
  let size = 0;
  const tryWith = (chosen: readonly string[], from: number): void => {
    let room = capacity;
    const out: Troops = {};
    let extra = 0;
    for (const key of order) {
      if (room <= 0 || !chosen.includes(parseTroop(key).branch)) continue;
      out[key] = Math.min(room, home[key]!);
      room -= out[key]!;
      extra += boosted(key) * out[key]!;
    }
    const total = capacity - room;
    const worth = total ? Math.min(capacity, loadPower(out)) * (1 + (boost?.gain ?? 0) * (extra / total)) : 0;
    if ((worth > most || (worth === most && total > size)) && !squadProblem(out)) [best, most, size] = [out, worth, total];
    if (chosen.length < BATTLE.branches) for (let i = from; i < branches.length; i++) tryWith([...chosen, branches[i]!], i + 1);
  };
  tryWith([], 0);
  return best;
}

/**
 * Đội hình đi đánh: tổ hợp binh chủng có tổng lực chiến lớn nhất, lính bậc cao vào trước.
 * counter: lính cùng lực chiến thì loại khắc đối thủ hơn (điểm cao hơn) được vào trước.
 */
export function strongestSquad(home: Troops, capacity: number, counter: (key: string) => number = () => 0): Troops {
  const power = (key: string) => tuning().power[parseTroop(key).tier];
  const order = Object.keys(home).filter((key) => home[key]! > 0).sort((a, b) => power(b) - power(a) || counter(b) - counter(a));
  const branches = [...new Set(order.map((key) => parseTroop(key).branch))];
  let best: Troops = {};
  let most = 0;
  let edge = 0;
  const tryWith = (chosen: readonly string[], from: number): void => {
    let room = capacity;
    const out: Troops = {};
    let total = 0;
    let countered = 0;
    for (const key of order) {
      if (room <= 0 || !chosen.includes(parseTroop(key).branch)) continue;
      out[key] = Math.min(room, home[key]!);
      room -= out[key]!;
      total += power(key) * out[key]!;
      countered += counter(key) * out[key]!;
    }
    if ((total > most || (total === most && countered > edge)) && !squadProblem(out)) [best, most, edge] = [out, total, countered];
    if (chosen.length < BATTLE.branches) for (let i = from; i < branches.length; i++) tryWith([...chosen, branches[i]!], i + 1);
  };
  tryWith([], 0);
  return best;
}

/** Đạo đi chậm theo loại quân chậm nhất. */
export const slowest = (troops: Troops) => Math.min(...kinds(troops).map((b) => tuning().speed[b]));

const carryOf = (troop: Troop) => (isShip(troop) ? SHIP[troop].carry : isFlyer(troop) ? FLYER[troop].carry : 0);
/** Đoàn thuyền hoặc đội bay chở thêm được bao nhiêu lính bộ. */
export const cargoRoom = (fleet: Troops, lead?: Lead): number =>
  Object.entries(fleet).reduce((n, [key, count]) => n + count * carryOf(parseTroop(key).branch), 0)
  + (hasPair(lead, fleet, "bui_cu_moc") ? BOND.carry * countTroops(fleet) : 0);
export const cargoCount = ({ cargo }: Pick<Army, "cargo">) => (cargo ? countTroops(cargo.troops) + countTroops(cargo.wounded) : 0);
export const shareOf = (troops: Troops, troop: Ship): number =>
  Object.entries(troops).reduce((n, [key, count]) => n + (parseTroop(key).branch === troop ? count : 0), 0) / Math.max(1, countTroops(troops));

export const armyVision = (troops: Troops): number => UNIT_STATS.army.vision * (hasTrait(troops, "thuyen_khoet") ? 1 + NAVY.vision : hasTrait(troops, "cuoi_en") ? 1 + AIR.vision : 1);
/** Số lính mà người khác đếm được từ xa: quân nằm vùi chỉ lộ một phần. */
export const seenSoldiers = (troops: Troops, lead?: Lead): number =>
  Math.ceil((hasPair(lead, troops, "cat_tham") ? BOND.buried : 1) * (hasTrait(troops, "cuoi_cu") ? AIR.seen : 1) * Object.entries(troops).reduce((n, [key, count]) => n + (parseTroop(key).branch === "vui_cat" ? Math.ceil(count * TRAIT.buried) : count), 0));
/** Những thuyền ném được vào quân đứng cách chừng này ô. Bè Đá ném xa hơn Bè Lao. */
export const shoreFleet = (troops: Troops, away = 0): Troops =>
  Object.fromEntries(Object.entries(troops).filter(([key]) => away <= shoreReachOf(parseTroop(key).branch)));
const shoreReachOf = (troop: Troop) => (troop === "be_da" ? NAVY.farReach : troop === "be_lao" ? NAVY.reach : -1);
/** Đoàn này ném xa nhất được mấy ô vào bờ, âm là không ném được. */
export const shoreReach = (troops: Troops): number => Math.max(-1, ...kinds(troops).map(shoreReachOf));
/** Những quân bộ bắn ném được xuống thuyền. */
export const shoreShooters = (troops: Troops): Troops =>
  Object.fromEntries(Object.entries(troops).filter(([key]) => isShooter(BRANCH[parseTroop(key).branch].role)));
/** Sức còn lại khi ném vào bờ. */
export const shorePower = (troops: Troops, lead: Lead | undefined): number => (hasPair(lead, troops, "trinh_bach_lang") ? BOND.shore : NAVY.shorePower);
/** Đạo thua trận rút về nhanh hơn mấy phần nhờ Thuyền Da và Đặng Yến Ba. */
export const retreatPace = (troops: Troops, lead: Lead | undefined): number =>
  1 + (hasTrait(troops, "thuyen_da") ? NAVY.quickReturn : 0) + (hasPair(lead, troops, "dang_yen_ba") ? BOND.quickReturn : 0);
/** Đội bay đi được cách trại hoặc doanh trại xa nhất bao nhiêu ô. */
export const flightRange = (troops: Troops, lead: Lead | undefined): number => AIR.range * (hasPair(lead, troops, "mac_ung_phong") ? 1 + BOND.range : 1);
/** Đội bay chỉ đánh nhau và đi lại. Những việc phải đứng dưới đất thì không làm được. */
export const AIR_REFUSAL = {
  siege: "Quân bay không vây và không giữ rào trại được. Hãy cử quân bộ.",
  flag: "Quân bay không giữ và không hạ cờ được. Hãy cử quân bộ.",
  gather: "Quân bay không khai thác được. Hãy cử quân bộ hoặc thuyền.",
  outpost: "Quân bay không dựng và không phá doanh trại được. Hãy cử quân bộ.",
  boss: "Quân bay không đánh trùm được. Hãy cử quân bộ.",
} as const;
