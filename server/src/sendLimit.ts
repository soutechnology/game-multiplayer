import { CHAT, FEEDBACK } from "@game/shared";
import { CommandError } from "./errors.ts";

export const CHAT_RATE = { gap: CHAT.gapMs, maxWait: 60_000, count: CHAT.perMinute, window: 60_000 };
export const FEEDBACK_RATE = { gap: 10_000, maxWait: 300_000, count: FEEDBACK.perDay, window: 86_400_000 };

/** Mỗi người có hai bộ đếm, dùng chung giữa các thiết bị. Chỉ gọi trong hàng đợi của người đó. */
export class SendLimit {
  private readonly rate: typeof CHAT_RATE | typeof FEEDBACK_RATE;
  private readonly recent = new Map<string, number>();
  private delay: number;
  until = 0;

  constructor(rate: typeof CHAT_RATE | typeof FEEDBACK_RATE) {
    this.rate = rate;
    this.delay = rate.gap;
  }

  /** false khi gửi lại lệnh đã lưu. Không phạt lần thử lại do rớt mạng. */
  check(id: string, now: number): boolean {
    if (this.recent.has(id)) return false;
    if (now >= this.until) return true;
    const { maxWait, window, count } = this.rate;
    const oldest = this.recent.values().next().value;
    if (this.rate === FEEDBACK_RATE && this.recent.size === count && oldest !== undefined && oldest + window > now) {
      throw new CommandError("Hôm nay bạn đã gửi đủ số góp ý. Hãy đợi hết thời gian hiển thị.");
    }
    this.delay = Math.min(maxWait, this.delay * 2);
    this.until = Math.max(this.until, now + this.delay);
    throw new CommandError(`Bạn gửi nhanh quá. Đợi ${Math.ceil((this.until - now) / 1000)} giây nữa nhé.`);
  }

  /** Chỉ ghi nhận sau khi đã lưu, hoặc khi nạp các tin cũ theo thứ tự thời gian. */
  sent(id: string, at: number): void {
    const { gap, count, window } = this.rate;
    this.recent.set(id, at);
    for (const [key, time] of this.recent) {
      if (this.recent.size <= count && time + window > at) break;
      this.recent.delete(key);
    }
    this.delay = gap;
    this.until = at + gap;
    if (this.recent.size === count) this.until = Math.max(this.until, this.recent.values().next().value! + window);
  }
}
