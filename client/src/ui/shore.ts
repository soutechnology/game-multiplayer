import { tuning, SHORE } from "@game/shared";

const pct = (share: number) => `${Math.round(share * 100)}%`;
/** Lời mách khi đánh qua mép nước. */
export const SHORE_HINT = {
  sea: `Thuyền đánh vào bờ: nhịp đầu mạnh thêm ${pct(SHORE.surprise)}. Bè Lao khắc Cưỡi Gió, Cưỡi Mai, Kéo Lũy. Vách Da đỡ được ${pct(SHORE.shield)} đòn, Lao Dây khắc bè Ném.`,
  get land() { return `Quân bờ bắn xuống: mạnh thêm ${pct(SHORE.height)}. Cung Búp khắc thuyền Nhanh, Lao Dây khắc bè Ném, Quăng Lửa khắc bè Nặng (+${pct(tuning().rules.counter)}). Thuyền không ném được gần như không đánh trả.`; },
} as const;
