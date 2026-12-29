import { NEW_BUILDING, RESOURCES, type Bag, type Building } from "./balance.ts";
import { rewardBag, type CampState, type Stats } from "./camp.ts";
import { CRAFTS, marksOf } from "./craft.ts";
import { ownedLeaders } from "./leaders.ts";

export type Goal =
  | { kind: "building"; building: Building; level: number }
  | { kind: "stat"; stat: keyof Stats; count: number }
  | { kind: "tier"; tier: number }
  | { kind: "marks"; count: number }
  | { kind: "quirks"; count: number }
  /** Một nghề bất kỳ tới cấp này. */
  | { kind: "craft"; rank: number }
  /** Một nhà bất kỳ tới cỡ này. */
  | { kind: "size"; size: number }
  | { kind: "leaders"; count: number }
  | { kind: "bothDevices" };

export interface Quest {
  id: string;
  /** Vấn đề người chơi đang gặp, nói trước khi chỉ ra cách giải quyết. */
  why: string;
  title: string;
  goal: Goal;
  /** Quà riêng của nhiệm vụ này, ngoài phần chia của chương. */
  gift?: Partial<Bag>;
  /** Thưởng riêng bằng chuyến tài nguyên và phút rút ngắn, chỉ việc Khai hoang dùng. */
  trips?: number;
  minutes?: number;
  /** Việc làm thêm: cần có người khác hoặc máy khác, nên không giữ ai lại ở chương này. */
  side?: true;
}
/** trips: tài nguyên thưởng thêm của cả chương, tính bằng chuyến và chia đều cho các nhiệm vụ. */
export interface Chapter { name: string; trips: number; quests: readonly Quest[] }

const build = (building: Building, title: string, why: string): Quest => ({ id: `${building}_1`, title, why, goal: { kind: "building", building, level: 1 }, gift: NEW_BUILDING.cost });
const stat = (stat: keyof Stats, count: number, title: string, why: string): Quest => ({ id: `${stat}_${count}`, title, why, goal: { kind: "stat", stat, count } });
const marks = (count: number, title: string, why: string, gift: Partial<Bag>): Quest => ({ id: `marks_${count}`, title, why, goal: { kind: "marks", count }, gift });

/**
 * Nhiệm vụ tân thủ mùa 1. Lúc đầu chỉ có Lều Thủ Lĩnh, nhiệm vụ dẫn người chơi thử từng nghề rồi tự chọn lối đi.
 * Ở hai chương đầu, nguyên liệu tặng sẵn cộng phần thưởng luôn đủ cho bước kế tiếp (có kiểm thử giữ luật này).
 */
export const CHAPTERS: readonly Chapter[] = [
  { name: "Dựng trại", trips: 0, quests: [
    build("ruong", "Dựng Bãi Hái Lượm", "Nước vừa rút, cả nhóm chỉ có một túp lều. Dân cần ăn trước đã."),
    build("xuong_go", "Dựng Bãi Đốn Gỗ", "Dựng gì cũng cần gỗ, mà gỗ mang theo sắp hết."),
    build("trai_bo", "Dựng Bãi Tập Giáo", "Thú dữ chặn đường vào rừng. Trại cần chỗ tập cầm vũ khí."),
    stat("trained", 20, "Luyện 20 lính", "Có bãi tập rồi, hãy gọi thêm người biết cầm giáo."),
    stat("wins", 1, "Đánh thắng một bầy thú", "Bầy thú quanh trại đang giữ chỗ hái quả. Bắt đầu từ bầy cấp 1."),
    stat("trips", 1, "Đưa một chuyến tài nguyên về trại", "Ngoài kia có gỗ, quả và đá, chỉ cần người đi lấy."),
    marks(1, "Lên Bậc Trại 1", "Dựng nhà, luyện lính, đánh thú, việc nào cũng cho điểm nghề. Đủ điểm thì mở Lều Thủ Lĩnh để lên Bậc Trại.", { luong: 600, go: 600 }),
    marks(2, "Lên Bậc Trại 2", "Làm gì giỏi nấy. Nghề nào đủ điểm cũng nâng được, trại sẽ to thêm.", { luong: 1_200, go: 1_200 }),
  ] },
  { name: "Mỗi người một tay", trips: 3, quests: [
    stat("tidied", 1, "Dọn các bãi trong trại", "Bãi để lâu thì cỏ mọc. Mỗi ngày dọn một lần được điểm Hái lượm."),
    build("benh_xa", "Dựng Lều Lá Thuốc", "Người bị thương nằm chờ mà không ai chữa."),
    stat("healed", 1, "Chữa khỏi lính bị thương", "Mở Lều Lá Thuốc và bấm chữa để họ cầm vũ khí trở lại."),
    stat("scouted", 60, "Cử trinh sát mở 60 khối mây", "Quanh trại vẫn là mây xám. Người dò đường giỏi thì cả trại đi nhanh hơn."),
    marks(4, "Lên Bậc Trại 4", "Từ Bậc Trại 4, bạn đổi hàng được với trại khác và lập được liên minh.", { luong: 3_500, go: 3_500, da: 500 }),
    build("mo_da", "Dựng Bãi Đá", "Từ Bậc Trại 7 thì cần đá."),
    build("nha_lien_minh", "Dựng Lửa Hội", "Làm một mình quá chậm. Đây là nơi đón đồng minh."),
    { ...stat("friends", 1, "Vào liên minh, hoặc đổi hàng với một người", "Có người cùng làm thì nghề Quây quần lên nhanh hơn. Mở nút Liên minh để tìm nhóm."), side: true },
    stat("wins", 3, "Đánh thắng 3 bầy thú", "Đường đi lấy của vẫn còn thú rình."),
    { id: "quirks_1", title: "Chọn nét riêng đầu tiên", why: "Tới Bậc Trại 5 thì trại có nếp sống riêng. Chọn một trong ba.", goal: { kind: "quirks", count: 1 } },
    marks(6, "Lên Bậc Trại 6", "Bậc Trại 6 cho bạn đạo quân thứ hai.", { luong: 4_500, go: 4_500, da: 2_200 }),
    stat("armiesOut", 2, "Cho hai đạo quân ở ngoài trại cùng lúc", "Khi chọn quân, chỉ gửi một nửa đi hái quả, nửa còn lại đi đánh thú."),
  ] },
  { name: "Quân mạnh hơn", trips: 3, quests: [
    build("hoc_vien", "Dựng Hang Bí Truyền", "Thú lớn mạnh hơn quân mình. Người già biết cách ghè đá sắc hơn."),
    build("trai_cung", "Dựng Bãi Tập Ném", "Đánh gần thì bị khắc chế. Cần người đánh được từ xa."),
    build("tuong", "Dựng Hàng Rào Trại", "Trại trống trải, đêm đến thú vào được."),
    marks(10, "Lên Bậc Trại 10", "Trại đủ lớn mới nuôi được lính bậc 2.", { luong: 7_000, go: 7_000, da: 3_500 }),
    { id: "tier_2", title: "Học Ghè đá để mở lính bậc 2", why: "Mũi giáo gỗ không xuyên được mai cua đất.", goal: { kind: "tier", tier: 2 } },
    stat("trainedTier2", 200, "Luyện 200 lính bậc 2", "Học xong thì phải tập cho quen tay."),
    build("kho", "Dựng Hố Trữ", "Của để ngoài trời dễ mất. Đào hố mà cất."),
    stat("bestBeast", 5, "Đánh thắng một bầy thú cấp 5", "Bầy lớn nhất vùng đang chắn lối đi xa."),
    { id: "both_devices", title: "Vào cùng một trại bằng hai máy", why: "Trại của bạn ở đâu cũng là một. Đăng nhập cùng tài khoản trên máy còn lại để thấy.", goal: { kind: "bothDevices" }, side: true },
  ] },
  { name: "Chọn lối của mình", trips: 3, quests: [
    { id: "craft_5", title: "Đưa một nghề tự chọn lên cấp 5", why: "Không ai giỏi hết mọi thứ. Trại của bạn muốn được biết tới vì điều gì?", goal: { kind: "craft", rank: 5 } },
    { id: "size_2", title: "Nới một nhà lên cỡ vừa", why: "Nhà nhỏ chỉ làm được một nửa sức của trại. Nghề liên quan tới cấp 3 là nới được.", goal: { kind: "size", size: 2 } },
    build("trai_ky", "Dựng Bãi Thuần Thú", "Đi bộ mãi thì chậm. Thuần được thú là có người cưỡi."),
    build("dai_tuong", "Dựng Đá Khắc Tên", "Người giỏi cần chỗ để lại tên mình. Đây là nơi chiêu mộ và rèn tướng."),
    { id: "leaders_2", title: "Chiêu mộ tướng thứ hai", why: "Một tướng chỉ dẫn được một đạo. Thắng thú mỗi ngày để gom mảnh tướng.", goal: { kind: "leaders", count: 2 } },
    marks(16, "Lên Bậc Trại 16", "Bậc Trại 16 cho bạn đạo quân thứ ba.", { luong: 10_500, go: 10_500, da: 5_100 }),
    { id: "quirks_2", title: "Chọn nét riêng thứ hai", why: "Tới Bậc Trại 15 thì trại có thêm một nét nữa.", goal: { kind: "quirks", count: 2 } },
  ] },
];
export const QUESTS: readonly Quest[] = CHAPTERS.flatMap((c) => c.quests);

type Step = readonly [count: number, trips: number, minutes: number];
export interface Line { name: string; quests: readonly Quest[] }
const line = (name: string, key: string, goal: (count: number) => Goal, title: (count: string) => string, why: string, steps: readonly Step[]): Line => ({
  name,
  quests: steps.map(([count, trips, minutes]) => ({ id: `kh_${key}_${count}`, title: title(count.toLocaleString("vi-VN")), why, goal: goal(count), trips, minutes })),
});
const tally = (name: string, key: keyof Stats, title: (count: string) => string, why: string, steps: readonly Step[]): Line =>
  line(name, key, (count) => ({ kind: "stat", stat: key, count }), title, why, steps);

/**
 * Khai hoang: nhiều mốc thưởng lớn cho những ngày đầu, để kịp dựng trại và luyện quân trước khi vùng giữa mở.
 * Mở ngay từ đầu, không đợi chương nào, không hết hạn nên người vào muộn vẫn làm được. Mỗi dãy nhận từ mốc thấp lên.
 */
export const HOMESTEAD: readonly Line[] = [
  line("Lớn trại", "marks", (count) => ({ kind: "marks", count }), (n) => `Đạt Bậc Trại ${n}`, "Trại càng to thì càng nhiều đạo quân và chỗ ở.",
    [[3, 2, 15], [5, 2, 15], [7, 3, 20], [9, 3, 30], [11, 4, 30], [13, 4, 45], [15, 5, 45]]),
  tally("Luyện quân", "trained", (n) => `Luyện tổng cộng ${n} lính`, "Vùng giữa mở thì cần quân đông.",
    [[100, 1, 10], [300, 2, 15], [700, 2, 20], [1_500, 3, 30], [3_000, 4, 30]]),
  tally("Săn thú", "wins", (n) => `Đánh thắng ${n} bầy thú`, "Quân quen trận và đường đi lấy của yên hơn.",
    [[5, 1, 10], [10, 2, 15], [20, 3, 20], [35, 3, 30], [50, 4, 30]]),
  tally("Chở của về", "trips", (n) => `Đưa ${n} chuyến tài nguyên về trại`, "Kho đầy thì thợ không phải ngồi chờ.",
    [[5, 1, 10], [15, 2, 15], [30, 3, 20], [60, 3, 30], [100, 4, 30]]),
  tally("Dò đường", "scouted", (n) => `Trinh sát mở ${n} khối mây`, "Thấy xa thì tìm được mỏ tốt trước người khác.",
    [[150, 1, 10], [400, 2, 15], [900, 2, 20], [1_800, 3, 30]]),
  tally("Chăm bãi", "tidied", (n) => `Dọn bãi trong trại ${n} lần`, "Mỗi ngày ghé dọn một vòng.",
    [[3, 1, 10], [7, 2, 20], [14, 3, 30]]),
  tally("Chữa thương", "healed", (n) => `Chữa khỏi ${n} lính bị thương`, "Chữa rẻ hơn luyện mới.",
    [[30, 1, 10], [150, 2, 20], [500, 3, 30]]),
  line("Bầy lớn", "bestBeast", (count) => ({ kind: "stat", stat: "bestBeast", count }), (n) => `Đánh thắng một bầy thú cấp ${n}`, "Bầy càng lớn, quân càng phải đông và đúng loại.",
    [[3, 2, 15], [7, 3, 30]]),
  tally("Lính bậc 2", "trainedTier2", (n) => `Luyện ${n} lính bậc 2`, "Đánh người cần giáo bén hơn đánh thú.",
    [[500, 3, 30], [1_500, 4, 45]]),
  tally("Quây quần", "friends", (n) => `Giúp đồng minh hoặc đổi hàng ${n} lần`, "Vào liên minh rồi bấm Giúp hết, cả hai cùng được lợi.",
    [[5, 1, 10], [20, 2, 20], [50, 3, 30]]),
];
const HOMESTEAD_QUESTS = HOMESTEAD.flatMap((l) => l.quests);
/** Việc người chơi đang được nhận thưởng: chương đã mở, và mọi việc Khai hoang. */
export const openQuest = (camp: CampState, id: string): Quest | undefined =>
  HOMESTEAD_QUESTS.find((q) => q.id === id) ?? CHAPTERS.slice(0, openChapters(camp)).flatMap((c) => c.quests).find((q) => q.id === id);
/** Mốc chưa nhận thấp nhất của một dãy, trống khi đã nhận hết. */
export const nextStep = (camp: CampState, { quests }: Line): Quest | undefined => quests.find((q) => !camp.claimed.includes(q.id));
export const homesteadReady = (camp: CampState): boolean => HOMESTEAD.some((l) => {
  const quest = nextStep(camp, l);
  return quest !== undefined && questDone(camp, quest);
});
const CHAPTER_MINUTES = 30;

/** Quà riêng của nhiệm vụ, cộng phần chia của chương. */
export function questReward(camp: CampState, id: string): { bag: Partial<Bag>; minutes: number } {
  const own = HOMESTEAD_QUESTS.find((q) => q.id === id);
  if (own) return { bag: rewardBag(camp, own.trips!), minutes: own.minutes! };
  const { trips, quests } = CHAPTERS.find((c) => c.quests.some((q) => q.id === id))!;
  const parts: Partial<Bag>[] = [trips ? rewardBag(camp, trips / quests.length) : {}, quests.find((q) => q.id === id)!.gift ?? {}];
  const bag = Object.fromEntries(RESOURCES.map((r) => [r, parts.reduce((n, p) => n + (p[r] ?? 0), 0)]).filter(([, n]) => n)) as Partial<Bag>;
  return { bag, minutes: Math.round(CHAPTER_MINUTES / quests.length) };
}

/** Tiến độ tính từ trạng thái hiện có, nên việc đã làm trước khi tới nhiệm vụ vẫn được tính. */
export function questProgress(camp: CampState, { goal }: Quest): { have: number; need: number } {
  switch (goal.kind) {
    case "building": return { have: camp.buildings[goal.building].level, need: goal.level };
    case "stat": return { have: camp.stats[goal.stat], need: goal.count };
    case "tier": return { have: camp.tier, need: goal.tier };
    case "marks": return { have: marksOf(camp), need: goal.count };
    case "quirks": return { have: camp.craft.quirks.length, need: goal.count };
    case "craft": return { have: Math.max(...CRAFTS.map((c) => camp.craft.ranks[c])), need: goal.rank };
    case "size": return { have: Math.max(...Object.values(camp.buildings).map((b) => b.level)), need: goal.size };
    case "leaders": return { have: ownedLeaders(camp).length, need: goal.count };
    case "bothDevices": return { have: Math.min(1, camp.stats.web) + Math.min(1, camp.stats.mobile), need: 2 };
  }
}
export const questDone = (camp: CampState, quest: Quest) => {
  const { have, need } = questProgress(camp, quest);
  return have >= need;
};
/** Việc chính đi trước, việc làm thêm chỉ được nhắc khi đã hết việc chính. */
export const currentQuest = (camp: CampState): Quest | undefined => {
  const left = QUESTS.filter((q) => !camp.claimed.includes(q.id));
  return left.find((q) => !q.side) ?? left[0];
};
/** Chương sau mở khi đã nhận hết thưởng các việc chính của chương trước. */
export const openChapters = (camp: CampState): number => {
  const i = CHAPTERS.findIndex((c) => c.quests.some((q) => !q.side && !camp.claimed.includes(q.id)));
  return i < 0 ? CHAPTERS.length : i + 1;
};
