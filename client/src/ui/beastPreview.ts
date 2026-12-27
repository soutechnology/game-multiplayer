import { BEAST_REWARD, RESOURCES, RESOURCE_NAME, tripsToBag, type CampState } from "@game/shared";
import { num } from "./common.tsx";

/** Phần thưởng khi thắng một bầy, cùng cách tính với máy chủ. */
export function winText(camp: CampState): string {
  const bag = tripsToBag(camp, BEAST_REWARD.trips, BEAST_REWARD.share);
  return `Thắng được ${RESOURCES.filter((r) => bag[r]).map((r) => `${num(bag[r]!)} ${RESOURCE_NAME[r].toLowerCase()}`).join(", ")} và ${BEAST_REWARD.minutes} phút rút ngắn.`;
}
