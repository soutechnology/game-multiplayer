import { BATTLE, BRANCH, NAVY, SHIP, TRAIT, isRegional, isShip, type Ship } from "./balance.ts";
import { hasTrait } from "./battle.ts";
import { countTroops, parseTroop, type Troops } from "./camp.ts";
import { UNIT_STATS } from "./constants.ts";
import type { Army } from "./protocol.ts";

const kinds = (troops: Troops) => [...new Set(Object.keys(troops).map((key) => parseTroop(key).branch))];

/** Đạo này là đoàn thuyền. Thuyền và quân bộ không bao giờ đi chung một đạo. */
export const isFleet = (troops: Troops): boolean => kinds(troops).some(isShip);

/** Vì sao đội hình này không đi được, null là đi được. */
export function squadProblem(troops: Troops): string | null {
  const all = kinds(troops);
  if (all.length > BATTLE.branches) return `Mỗi đạo mang tối đa ${BATTLE.branches} binh chủng.`;
  if (all.some(isShip) && !all.every(isShip)) return "Thuyền và quân bộ phải đi hai đạo riêng. Quân bộ lên thuyền ở bờ nước.";
  return all.filter(isRegional).length > 1 ? "Mỗi đạo chỉ mang được một loại quân vùng." : null;
}

/** Đạo đi chậm theo loại quân chậm nhất. */
export const slowest = (troops: Troops) => Math.min(...kinds(troops).map((b) => BRANCH[b].speed));

/** Đoàn thuyền chở thêm được bao nhiêu lính bộ. */
export const cargoRoom = (fleet: Troops): number =>
  Object.entries(fleet).reduce((n, [key, count]) => n + count * (SHIP[parseTroop(key).branch as Ship]?.carry ?? 0), 0);
export const cargoCount = ({ cargo }: Pick<Army, "cargo">) => (cargo ? countTroops(cargo.troops) + countTroops(cargo.wounded) : 0);
export const shareOf = (troops: Troops, troop: Ship): number =>
  Object.entries(troops).reduce((n, [key, count]) => n + (parseTroop(key).branch === troop ? count : 0), 0) / Math.max(1, countTroops(troops));

export const armyVision = (troops: Troops): number => UNIT_STATS.army.vision * (hasTrait(troops, "thuyen_khoet") ? 1 + NAVY.vision : 1);
/** Số lính mà người khác đếm được từ xa: quân nằm vùi chỉ lộ một phần. */
export const seenSoldiers = (troops: Troops): number =>
  Object.entries(troops).reduce((n, [key, count]) => n + (parseTroop(key).branch === "vui_cat" ? Math.ceil(count * TRAIT.buried) : count), 0);
/** Những thuyền ném lao được vào bờ. */
export const shoreFleet = (troops: Troops): Troops => Object.fromEntries(Object.entries(troops).filter(([key]) => parseTroop(key).branch === "be_lao"));
