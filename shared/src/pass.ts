import { SIEGE } from "./war.ts";
import { FACTIONS, type Faction } from "./constants.ts";
import { RINGS, type Ring } from "./war.ts";

// ------------------------------------------------------------------ Cửa ải vào vùng giữa

/** Mỗi phe có một cụm ba ải. Ải vào vành nào thì nằm ở vành ngay ngoài vành đó, nên phải phá lần lượt từ ngoài vào. */
export const PASS_NAME: Record<Ring, string> = { bien_vien: "Ải Ngoài", day_can: "Ải Đáy", ron_nuoc: "Ải Rốn" };

/** Ba đợt của một trận công ải: phá cổng, hạ quái thủ thành, rồi giữ cờ. */
export const PASS_STAGES = ["cong", "tuong", "co"] as const;
export type PassStage = (typeof PASS_STAGES)[number];
export const PASS_STAGE_NAME: Record<PassStage, string> = { cong: "Phá cổng", tuong: "Hạ quái thủ thành", co: "Giữ cờ" };
export const PASS_ORDERS = ["don_cong", "dung_khien"] as const;
export type PassOrder = (typeof PASS_ORDERS)[number];
export const PASS_ORDER_NAME: Record<PassOrder, string> = { don_cong: "Dồn cổng", dung_khien: "Dựng khiên" };

/**
 * radius: ải nằm cách tâm chừng này. turn: lệch bao nhiêu trong phần đất của phe, chừa con lạch ở giữa.
 * stamina: sức bền để một đạo vào trận. Cứ volley phút thì một đợt tên, mỗi đạo có loss phần lính bị thương, không ai chết.
 * army: một đạo mạnh đến mấy, một người gửi mấy đạo, cũng chỉ tính tối đa chừng này đạo đầy. captain: tướng giữ ải bằng chừng này phần cổng.
 * hold: số phút giữ cờ. regen: phần cổng tự vá mỗi phút khi không đủ người. keep: công chưa xong thì cổng hồi lại, chỉ giữ phần này của công đã phá.
 * beast: quái thủ thành làm mỗi đợt tên đau thêm bao nhiêu lần ở từng đợt. breakout: phần lính khỏe bị thương khi phải phá vây về vì ải phía sau đã mất.
 * open: phút mỗi trận kéo dài khi máy chủ không theo Khung Giờ Chiến.
 */
export const PASS = {
  radius: { bien_vien: 474, day_can: 299, ron_nuoc: 180 },
  turn: 0.26, stamina: 20, army: 1.2, captain: 0.5, hold: 10, regen: 0.1, keep: 0.5, volley: 1, open: 60, activeDays: 7,
  /** Lệnh công mà chừng này phút liền không đủ người đứng công thì tự hủy, để không ai giữ chỗ cho tới hết khung giờ. Hội và người phát lệnh phải đợi `rest` phút mới phát lại được ở ải đó. */
  muster: 15, rest: 30,
  loss: { bien_vien: 0.02, day_can: 0.03, ron_nuoc: 0.04 },
  beast: { cong: 1, tuong: 1.5, co: 1.5 }, breakout: 0.3,
  order: { don_cong: { damage: 1.35, loss: 1.6 }, dung_khien: { damage: 0.7, loss: 0.5 } },
  /** Thưởng cho mỗi người góp công khi chiếm được ải, và cống mỗi ngày cho người của hội đang giữ: tính bằng chuyến tài nguyên. */
  reward: { trips: 3, minutes: 60, fight: 1 }, tribute: 1,
} as const;

/** Chỗ dự tính của ải. Máy chủ xê sang ô đất đứng được gần nhất. */
export function passAim(faction: Faction, ring: Ring): [number, number] {
  const angle = ((FACTIONS.indexOf(faction) + PASS.turn) / FACTIONS.length - 1.25) * 2 * Math.PI;
  return [Math.round(Math.cos(angle) * PASS.radius[ring]), Math.round(Math.sin(angle) * PASS.radius[ring])];
}

/** Các ải phải phá trước khi vào một vành, từ ngoài vào. */
export const passesBefore = (ring: Ring): Ring[] => RINGS.slice(0, RINGS.indexOf(ring) + 1);

/** Đang trong Khung Giờ Chiến thì trả về giờ khung đó đóng. Chơi thử nhanh thì ngày của game ngắn lại theo. */
export function warWindow(now: number, pace = 1): number | null {
  const game = (now + 7 * 3_600_000) * pace;
  const day = Math.floor(game / 86_400_000);
  const hour = (game - day * 86_400_000) / 3_600_000;
  if (!SIEGE.weekdays.includes((day + 4) % 7) || hour < SIEGE.fromHour || hour >= SIEGE.toHour) return null;
  return Math.ceil((day * 86_400_000 + SIEGE.toHour * 3_600_000) / pace - 7 * 3_600_000);
}

export interface PassSide { id: string; tag: string; name: string; faction: Faction }
export interface PassView {
  /** gate: ải thuộc cụm của phe nào. */
  gate: Faction; ring: Ring; x: number; y: number;
  /** Người xem đi qua ải này vào vành trong được. */
  passed: boolean;
  holder: PassSide | null;
  /** Phần cổng còn lại khi chưa ai công, từ 1 về 0. */
  wall: number;
  /** Số đạo đang đóng trong ải. Chỉ người của hội đang giữ thấy, người khác nhận null. */
  garrison: number | null;
  assault: {
    by: PassSide; side: "attack" | "defend" | "watch"; stage: PassStage;
    /** Phần còn lại của đợt đang đánh, từ 1 về 0. */
    left: number;
    crew: number; need: number; order: PassOrder | null; closesAt: number;
  } | null;
  /** Người xem là chủ hoặc phó hội. */
  leads: boolean;
  /** Chỉ chủ và phó của hội đang giữ ải nhận được: ai đang được qua cổng. loners: người cùng phe không vào hội. */
  door: { loners: boolean; allies: (PassSide & { allowed: boolean })[] } | null;
}
