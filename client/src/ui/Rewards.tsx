import type { Bag } from "@game/shared";
import { brief } from "./common.tsx";

export interface Reward { id: number; bag: Partial<Bag>; minutes: number }

/** Số vừa nhận bay lên từ đúng ô trên thanh tài nguyên. key đổi theo từng lần nhận nên hoạt cảnh chạy lại từ đầu. */
export function Gained({ reward, amount }: { reward: Reward | null; amount: number | undefined }) {
  return reward && amount ? <em key={reward.id} className="gained" aria-hidden="true">+{brief(amount)}</em> : null;
}
