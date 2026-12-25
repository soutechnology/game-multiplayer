import type { Building } from "./balance.ts";
import type { CampState, Stats } from "./camp.ts";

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
export interface Chapter { name: string; quests: readonly Quest[] }

const build = (building: Building, level: number, title: string, why: string): Quest => ({ id: `${building}_${level}`, title, why, goal: { kind: "building", building, level } });
const stat = (stat: keyof Stats, count: number, title: string, why: string): Quest => ({ id: `${stat}_${count}`, title, why, goal: { kind: "stat", stat, count } });

/**
 * Nhiệm vụ tân thủ mùa 1. Mỗi chương cho 3 chuyến tài nguyên và 30 phút rút ngắn, chia đều cho các nhiệm vụ trong chương.
 * Việc cần liên minh, tướng, trùm và bảng đua sẽ thêm vào khi các hệ thống đó có mặt.
 */
export const CHAPTERS: readonly Chapter[] = [
  { name: "Dựng trại", quests: [
    build("nha_chinh", 2, "Nâng Lều Thủ Lĩnh lên cấp 2", "Nước vừa rút, cả nhóm mới chỉ có một túp lều."),
    build("ruong", 2, "Nâng Bãi Hái Lượm lên cấp 2", "Dân cần ăn mỗi ngày, kể cả khi bạn không ở trại."),
    stat("trained", 20, "Luyện 20 lính", "Thú dữ chặn đường vào rừng. Trại cần thêm người biết cầm vũ khí."),
    stat("wins", 1, "Đánh thắng một bầy thú", "Bầy thú quanh trại đang giữ chỗ hái quả. Bắt đầu từ bầy cấp 1."),
    stat("trips", 1, "Đưa một chuyến tài nguyên về trại", "Của trong trại sắp cạn. Ngoài kia có gỗ, quả và đá, chỉ cần người đi lấy."),
  ] },
  { name: "Đứng vững", quests: [
    build("tuong", 2, "Nâng Hàng Rào Cọc lên cấp 2", "Lều lớn hơn thì rào cũng phải chắc hơn."),
    build("trai_bo", 2, "Nâng Bãi Tập Giáo lên cấp 2", "Bãi tập chật, mỗi mẻ chỉ luyện được ít lính."),
    build("nha_chinh", 3, "Nâng Lều Thủ Lĩnh lên cấp 3", "Thêm chỗ ở để đón thêm dân."),
    stat("healed", 10, "Chữa khỏi 10 lính bị thương", "Người bị thương nằm chờ mà không ai chữa. Mở Lều Lá Thuốc để chữa."),
    stat("scouted", 60, "Cử trinh sát mở 60 khối mây", "Quanh trại vẫn là mây xám. Muốn thấy đất mới thì phải tự cử người đi."),
    build("benh_xa", 3, "Nâng Lều Lá Thuốc lên cấp 3", "Đánh thú lớn hơn thì cần nhiều chỗ nằm hơn."),
    build("nha_chinh", 4, "Nâng Lều Thủ Lĩnh lên cấp 4", "Cấp 4 cho bạn đạo quân thứ hai."),
    stat("armiesOut", 2, "Cho hai đạo quân ở ngoài trại cùng lúc", "Một đạo hái quả, một đạo đánh thú thì nhanh gấp đôi."),
    stat("wins", 5, "Đánh thắng 5 bầy thú", "Đường đi lấy của vẫn còn thú rình."),
    build("nha_chinh", 5, "Nâng Lều Thủ Lĩnh lên cấp 5", "Làm một mình quá chậm. Lửa Hội cấp 4 là nơi sau này đón đồng minh."),
  ] },
  { name: "Quân mạnh hơn", quests: [
    build("hoc_vien", 5, "Nâng Vòng Kể Chuyện lên cấp 5", "Thú lớn mạnh hơn quân mình. Người già biết cách ghè đá sắc hơn."),
    build("nha_chinh", 6, "Nâng Lều Thủ Lĩnh lên cấp 6", "Trại đủ lớn mới nuôi được lính bậc 2."),
    { id: "tier_2", title: "Học Ghè đá để mở lính bậc 2", why: "Mũi giáo gỗ không xuyên được mai cua đất.", goal: { kind: "tier", tier: 2 } },
    stat("trainedTier2", 200, "Luyện 200 lính bậc 2", "Học xong thì phải tập cho quen tay."),
    build("trai_cung", 6, "Nâng Bãi Tập Ném lên cấp 6", "Đánh gần thì bị khắc chế. Cần người đánh được từ xa."),
    build("nha_chinh", 7, "Nâng Lều Thủ Lĩnh lên cấp 7", "Dân đông lên, trại cần rộng hơn."),
    stat("bestBeast", 5, "Đánh thắng một bầy thú cấp 5", "Bầy lớn nhất vùng đang chắn lối đi xa."),
    build("nha_chinh", 8, "Nâng Lều Thủ Lĩnh lên cấp 8", "Nước vẫn đang rút. Hãy sẵn sàng cho những vùng đất sắp lộ ra."),
    { id: "both_devices", title: "Vào game bằng cả máy tính và điện thoại", why: "Trại của bạn ở đâu cũng là một. Đăng nhập cùng tài khoản trên máy còn lại để thấy.", goal: { kind: "bothDevices" } },
  ] },
];
export const QUESTS: readonly Quest[] = CHAPTERS.flatMap((c) => c.quests);
const CHAPTER_REWARD = { trips: 3, minutes: 30 } as const;

export function questReward(id: string): { trips: number; minutes: number } {
  const { length } = CHAPTERS.find((c) => c.quests.some((q) => q.id === id))!.quests;
  return { trips: CHAPTER_REWARD.trips / length, minutes: Math.round(CHAPTER_REWARD.minutes / length) };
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
