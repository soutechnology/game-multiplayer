import { MAIN_GIFTS, NEW_BUILDING, RESOURCES, type Bag, type Building } from "./balance.ts";
import { tripsToBag, type CampState, type Stats } from "./camp.ts";

export type Goal =
  | { kind: "building"; building: Building; level: number }
  | { kind: "stat"; stat: keyof Stats; count: number }
  | { kind: "tier"; tier: number }
  | { kind: "bothDevices" };

export interface Quest {
  id: string;
  /** Vấn đề người chơi đang gặp, nói trước khi chỉ ra cách giải quyết. */
  why: string;
  title: string;
  goal: Goal;
}
/** trips: tài nguyên thưởng thêm của cả chương, tính bằng chuyến và chia đều cho các nhiệm vụ. */
export interface Chapter { name: string; trips: number; quests: readonly Quest[] }

const build = (building: Building, level: number, title: string, why: string): Quest => ({ id: `${building}_${level}`, title, why, goal: { kind: "building", building, level } });
const stat = (stat: keyof Stats, count: number, title: string, why: string): Quest => ({ id: `${stat}_${count}`, title, why, goal: { kind: "stat", stat, count } });

/**
 * Nhiệm vụ tân thủ mùa 1. Lúc đầu chỉ có Lều Thủ Lĩnh, nhiệm vụ dẫn người chơi dựng từng nhà.
 * Ở hai chương đầu, nguyên liệu tặng sẵn cộng phần thưởng luôn đủ cho bước kế tiếp (có kiểm thử giữ luật này).
 * Việc cần liên minh, tướng, trùm và bảng đua sẽ thêm vào khi các hệ thống đó có mặt.
 */
export const CHAPTERS: readonly Chapter[] = [
  { name: "Dựng trại", trips: 0, quests: [
    build("ruong", 1, "Dựng Bãi Hái Lượm", "Nước vừa rút, cả nhóm chỉ có một túp lều. Dân cần ăn trước đã."),
    build("xuong_go", 1, "Dựng Bãi Đốn Gỗ", "Dựng gì cũng cần gỗ, mà gỗ mang theo sắp hết."),
    build("tuong", 1, "Dựng Hàng Rào Cọc", "Trại trống trải, đêm đến thú vào được."),
    build("nha_chinh", 2, "Nâng Lều Thủ Lĩnh lên cấp 2", "Lều lớn hơn thì mở được Bãi Tập Giáo."),
    build("trai_bo", 1, "Dựng Bãi Tập Giáo", "Thú dữ chặn đường vào rừng. Trại cần chỗ tập cầm vũ khí."),
    stat("trained", 20, "Luyện 20 lính", "Có bãi tập rồi, hãy gọi thêm người biết cầm giáo."),
    stat("wins", 1, "Đánh thắng một bầy thú", "Bầy thú quanh trại đang giữ chỗ hái quả. Bắt đầu từ bầy cấp 1."),
    stat("trips", 1, "Đưa một chuyến tài nguyên về trại", "Ngoài kia có gỗ, quả và đá, chỉ cần người đi lấy."),
  ] },
  { name: "Đứng vững", trips: 3, quests: [
    build("trai_bo", 2, "Nâng Bãi Tập Giáo lên cấp 2", "Bãi tập chật, mỗi mẻ chỉ luyện được ít lính."),
    build("tuong", 2, "Nâng Hàng Rào Cọc lên cấp 2", "Lều lớn hơn thì rào cũng phải chắc hơn."),
    build("nha_chinh", 3, "Nâng Lều Thủ Lĩnh lên cấp 3", "Thêm chỗ ở để đón thêm dân, và mở thêm hai loại nhà."),
    build("benh_xa", 1, "Dựng Lều Lá Thuốc", "Người bị thương nằm chờ mà không ai chữa."),
    stat("healed", 1, "Chữa khỏi lính bị thương", "Mở Lều Lá Thuốc và bấm chữa để họ cầm vũ khí trở lại."),
    build("mo_da", 1, "Dựng Bãi Đá", "Lều cấp 5 cần đá để kê nền."),
    stat("scouted", 60, "Cử trinh sát mở 60 khối mây", "Quanh trại vẫn là mây xám. Muốn thấy đất mới thì phải tự cử người đi."),
    build("benh_xa", 3, "Nâng Lều Lá Thuốc lên cấp 3", "Đánh thú lớn hơn thì cần nhiều chỗ nằm hơn."),
    build("nha_chinh", 4, "Nâng Lều Thủ Lĩnh lên cấp 4", "Cấp 4 cho bạn đạo quân thứ hai."),
    stat("armiesOut", 2, "Cho hai đạo quân ở ngoài trại cùng lúc", "Khi chọn quân, chỉ gửi một nửa đi hái quả, nửa còn lại đi đánh thú."),
    build("nha_lien_minh", 1, "Dựng Lửa Hội", "Làm một mình quá chậm. Đây là nơi sau này đón đồng minh."),
    stat("wins", 5, "Đánh thắng 5 bầy thú", "Đường đi lấy của vẫn còn thú rình."),
    build("nha_lien_minh", 3, "Nâng Lửa Hội lên cấp 3", "Lửa cao thì người ở xa mới thấy mà tìm tới."),
    build("nha_chinh", 5, "Nâng Lều Thủ Lĩnh lên cấp 5", "Cấp 5 mở Vòng Kể Chuyện, nơi học cách làm vũ khí tốt hơn."),
  ] },
  { name: "Quân mạnh hơn", trips: 3, quests: [
    build("hoc_vien", 1, "Dựng Vòng Kể Chuyện", "Thú lớn mạnh hơn quân mình. Người già biết cách ghè đá sắc hơn."),
    build("hoc_vien", 5, "Nâng Vòng Kể Chuyện lên cấp 5", "Đông người nghe thì mới truyền được nghề ghè đá."),
    build("nha_chinh", 6, "Nâng Lều Thủ Lĩnh lên cấp 6", "Trại đủ lớn mới nuôi được lính bậc 2."),
    { id: "tier_2", title: "Học Ghè đá để mở lính bậc 2", why: "Mũi giáo gỗ không xuyên được mai cua đất.", goal: { kind: "tier", tier: 2 } },
    stat("trainedTier2", 200, "Luyện 200 lính bậc 2", "Học xong thì phải tập cho quen tay."),
    build("trai_cung", 1, "Dựng Bãi Tập Ném", "Đánh gần thì bị khắc chế. Cần người đánh được từ xa."),
    build("trai_cung", 3, "Nâng Bãi Tập Ném lên cấp 3", "Bãi rộng hơn thì mỗi mẻ luyện được nhiều người hơn."),
    build("nha_chinh", 7, "Nâng Lều Thủ Lĩnh lên cấp 7", "Dân đông lên, trại cần rộng hơn."),
    build("kho", 1, "Dựng Hố Trữ", "Của để ngoài trời dễ mất. Đào hố mà cất."),
    stat("bestBeast", 5, "Đánh thắng một bầy thú cấp 5", "Bầy lớn nhất vùng đang chắn lối đi xa."),
    build("nha_chinh", 8, "Nâng Lều Thủ Lĩnh lên cấp 8", "Nước vẫn đang rút. Hãy sẵn sàng cho những vùng đất sắp lộ ra."),
    { id: "both_devices", title: "Vào game bằng cả máy tính và điện thoại", why: "Trại của bạn ở đâu cũng là một. Đăng nhập cùng tài khoản trên máy còn lại để thấy.", goal: { kind: "bothDevices" } },
  ] },
  { name: "Trại lớn", trips: 3, quests: [
    build("trai_ky", 1, "Dựng Bãi Thuần Thú", "Đi bộ mãi thì chậm. Thuần được thú là có người cưỡi."),
    build("nha_chinh", 9, "Nâng Lều Thủ Lĩnh lên cấp 9", "Cấp 9 cho bạn đạo quân thứ ba."),
    build("dai_tuong", 1, "Dựng Đá Khắc Tên", "Người giỏi cần chỗ để lại tên mình. Đây là nơi chiêu mộ và rèn tướng."),
    build("nha_chinh", 10, "Nâng Lều Thủ Lĩnh lên cấp 10", "Trại đã thành một nơi đông đúc."),
    build("mo_quang", 1, "Dựng Hố Đá Lửa", "Vũ khí bậc 3 cần đá lửa để gắn cán."),
  ] },
];
export const QUESTS: readonly Quest[] = CHAPTERS.flatMap((c) => c.quests);
const CHAPTER_MINUTES = 30;

/** Dựng nhà mới thì được trả lại nguyên liệu, nâng Lều Thủ Lĩnh thì được quà cho bước kế, cộng phần chia của chương. */
export function questReward(camp: CampState, id: string): { bag: Partial<Bag>; minutes: number } {
  const { trips, quests } = CHAPTERS.find((c) => c.quests.some((q) => q.id === id))!;
  const { goal } = quests.find((q) => q.id === id)!;
  const parts: Partial<Bag>[] = [trips ? tripsToBag(camp, trips / quests.length) : {}];
  if (goal.kind === "building") parts.push(goal.building === "nha_chinh" ? MAIN_GIFTS[goal.level] ?? {} : goal.level === 1 ? NEW_BUILDING.cost : {});
  const bag = Object.fromEntries(RESOURCES.map((r) => [r, parts.reduce((n, p) => n + (p[r] ?? 0), 0)]).filter(([, n]) => n)) as Partial<Bag>;
  return { bag, minutes: Math.round(CHAPTER_MINUTES / quests.length) };
}

/** Tiến độ tính từ trạng thái hiện có, nên việc đã làm trước khi tới nhiệm vụ vẫn được tính. */
export function questProgress(camp: CampState, { goal }: Quest): { have: number; need: number } {
  switch (goal.kind) {
    case "building": return { have: camp.buildings[goal.building].level, need: goal.level };
    case "stat": return { have: camp.stats[goal.stat], need: goal.count };
    case "tier": return { have: camp.tier, need: goal.tier };
    case "bothDevices": return { have: Math.min(1, camp.stats.web) + Math.min(1, camp.stats.mobile), need: 2 };
  }
}
export const questDone = (camp: CampState, quest: Quest) => {
  const { have, need } = questProgress(camp, quest);
  return have >= need;
};
export const currentQuest = (camp: CampState): Quest | undefined => QUESTS.find((q) => !camp.claimed.includes(q.id));
/** Chương sau mở khi đã nhận hết thưởng chương trước. */
export const openChapters = (camp: CampState): number => {
  const i = CHAPTERS.findIndex((c) => c.quests.some((q) => !camp.claimed.includes(q.id)));
  return i < 0 ? CHAPTERS.length : i + 1;
};
