import { BEAST, BEAST_REWARD, BRANCH, BRANCHES, REGIONALS, RESOURCES, RESOURCE_NAME, beastReward, beastSide, branchUnlocked, healPrice, matchup, tripsToBag, troopKey, type Bag, type Beast, type CampState, type Ground, type Origin, type Troops } from "@game/shared";
import { num } from "./common.tsx";

const list = (bag: Partial<Bag>) => RESOURCES.filter((r) => bag[r]).map((r) => `${num(bag[r]!)} ${RESOURCE_NAME[r].toLowerCase()}`).join(", ");
const sum = (bag: Partial<Bag>) => RESOURCES.reduce((n, r) => n + (bag[r] ?? 0), 0);

/** Phần thưởng khi thắng một bầy, cùng cách tính với máy chủ. Có số lính sẽ bị thương thì kèm giá chữa và lời lỗ. */
export function winText(camp: CampState, level: number, wounded?: { fallen: Troops; origin: Origin }): string {
  const first = level > camp.stats.bestBeast;
  const prize = beastReward(level, first);
  const bag = tripsToBag(camp, prize.trips, BEAST_REWARD.share);
  const won = `Thắng được ${list(bag)} và ${prize.minutes} phút rút ngắn${first ? " (lần đầu hạ cấp này, thưởng gấp đôi)" : ""}.`;
  if (!wounded) return won;
  const cost = healPrice(camp, wounded.fallen, wounded.origin).cost;
  if (!sum(cost)) return `${won} Không tốn gì để chữa.`;
  const net = sum(bag) - sum(cost);
  return `${won} Chữa thương tốn ${list(cost)}: ${net >= 0 ? `lời ${num(net)}` : `lỗ ${num(-net)}`} tài nguyên.`;
}

/** Lính khắc bầy này mà trại luyện được. Chưa có loại nào thì chỉ loại đỡ thiệt nhất ở đúng loại đất đó. */
export function counterHint(camp: CampState, beast: Beast, level: number, ground: Ground | undefined): string {
  const foe = beastSide(beast, level);
  const best = [...BRANCHES, ...REGIONALS].filter((b) => branchUnlocked(camp, b))
    .map((b) => ({ b, counter: BRANCH[b].beats.includes(BEAST[beast].like), score: matchup(troopKey(b, camp.tier), foe, ground) }))
    .sort((a, b) => b.score - a.score);
  const counters = best.filter((x) => x.counter).slice(0, 2);
  if (counters.length) return `Lính bạn luyện được mà khắc bầy này: ${counters.map((x) => BRANCH[x.b].name).join(", ")}.`;
  return best.length ? `Bạn chưa luyện được lính khắc bầy này. Trong số đang có, ${BRANCH[best[0]!.b].name} đỡ thiệt nhất.` : "";
}
