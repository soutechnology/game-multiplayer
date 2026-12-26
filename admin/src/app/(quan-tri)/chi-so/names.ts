import { BRANCH, FACTION_NAME, GENERAL, type BattleGroup, type Faction, type General, type Troop } from "@game/shared";

/** Loại quân, tướng đã bỏ khỏi game thì vẫn hiện mã, để số liệu cũ còn đọc được. */
export const nameOf = (group: BattleGroup, key: string): string =>
  (group === "quan" ? BRANCH[key as Troop]?.name : group === "tuong" ? GENERAL[key as General]?.name : FACTION_NAME[key as Faction]) ?? key;
