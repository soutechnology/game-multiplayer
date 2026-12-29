import { marksOf, questReward, type Bag, type Boss, type BossesView, type Building, type CampState, type Report } from "@game/shared";

/** Chuyện vừa xảy ra, đủ để chọn hiệu ứng và âm thanh. */
export type GameEvent =
  | { kind: "buildStarted"; building: Building }
  | { kind: "trainStarted" }
  /** Một mẻ lính vừa luyện xong. */
  | { kind: "trained" }
  | { kind: "leveled"; building: Building; level: number }
  | { kind: "studied" }
  /** Vừa lên một Bậc Trại. */
  | { kind: "marked"; marks: number }
  /** Chiêu mộ thêm tướng hoặc rèn xong một kỹ năng. */
  | { kind: "forged" }
  | { kind: "healed" }
  | { kind: "received"; bag: Partial<Bag>; minutes: number };

export interface Moment { camp: CampState; reports: readonly Report[]; now: number; /** Đang nối máy chủ và trang đang mở. */ live: boolean }

/** Việc cũ hơn chừng này thì thôi không phát nữa, vì người chơi đã thấy kết quả rồi. */
const FRESH_MS = 10_000;

/**
 * So trạng thái trước và sau để biết vừa có chuyện gì, nên không cần thêm tin nhắn nào từ máy chủ.
 * Máy chủ gửi lại cùng trạng thái bao nhiêu lần thì mỗi chuyện cũng chỉ báo một lần: việc trong trại nhớ theo mã việc,
 * nhật ký nhớ theo mã dòng, thưởng nhớ theo mã nhiệm vụ. Vừa nối lại hoặc vừa mở lại trang thì chỉ ghi nhận, không phát bù.
 */
export class GameEvents {
  private before: Moment | null = null;
  private readonly told = new Set<string>();

  next(moment: Moment): GameEvent[] {
    const { before } = this;
    this.before = moment;
    if (!before?.live || !moment.live) {
      this.remember(moment);
      return [];
    }
    return [...this.jobs(before.camp, moment), ...this.rewards(before.camp, moment)];
  }

  private remember({ camp, reports }: Moment): void {
    for (const { id } of camp.jobs) this.told.add(`start:${id}`);
    for (const { id } of reports) this.told.add(id);
    for (const id of camp.claimed) this.told.add(`quest:${id}`);
  }

  private once(key: string): boolean {
    if (this.told.has(key)) return false;
    this.told.add(key);
    return true;
  }

  private jobs(before: CampState, { camp, now }: Moment): GameEvent[] {
    const events: GameEvent[] = [];
    for (const job of camp.jobs) {
      if (!this.once(`start:${job.id}`) || now - job.startAt >= FRESH_MS) continue;
      if (job.kind === "build") events.push({ kind: "buildStarted", building: job.building });
      else if (job.kind === "train") events.push({ kind: "trainStarted" });
    }
    for (const job of before.jobs) {
      if (camp.jobs.some((j) => j.id === job.id)) continue;
      // Việc bị hủy cũng biến mất, nên phải thấy kết quả tăng lên mới tính là xong.
      if (job.kind === "build") {
        const { level } = camp.buildings[job.building];
        if (level > before.buildings[job.building].level && this.once(`done:${job.id}`)) events.push({ kind: "leveled", building: job.building, level });
      } else if (job.kind === "heal") {
        if (camp.stats.healed > before.stats.healed && this.once(`done:${job.id}`)) events.push({ kind: "healed" });
      } else if (job.kind === "train") {
        if (camp.stats.trained > before.stats.trained && this.once(`done:${job.id}`)) events.push({ kind: "trained" });
      } else if (job.kind === "study") {
        if (camp.tier > before.tier && this.once(`done:${job.id}`)) events.push({ kind: "studied" });
      } else if (job.kind === "research") {
        if ((camp.tech?.[job.tech] ?? 0) > (before.tech?.[job.tech] ?? 0) && this.once(`done:${job.id}`)) events.push({ kind: "studied" });
      }
    }
    const marks = marksOf(camp);
    if (marks > marksOf(before) && this.once(`marks:${marks}`)) events.push({ kind: "marked", marks });
    const forged = ({ leaders }: CampState) => Object.values(leaders.owned).reduce((n, { skills }) => n + skills.reduce((a, b) => a + b, 0), 0);
    if (forged(camp) > forged(before) && this.once(`forged:${forged(camp)}`)) events.push({ kind: "forged" });
    return events;
  }

  private rewards(before: CampState, { camp, reports, now }: Moment): GameEvent[] {
    const events: GameEvent[] = [];
    for (const id of camp.claimed) {
      if (this.once(`quest:${id}`)) events.push({ kind: "received", ...questReward(before, id) });
    }
    for (const r of reports) {
      if (!this.once(r.id) || now - r.at > FRESH_MS) continue;
      if (r.kind === "gather") events.push({ kind: "received", bag: { [r.resource]: r.amount }, minutes: 0 });
      else if (r.kind === "battle" && r.won) events.push({ kind: "received", bag: r.reward, minutes: r.minutes });
      else if (r.kind === "boss" && r.reward) events.push({ kind: "received", bag: r.reward.bag, minutes: r.reward.minutes });
      else if (r.kind === "gift") events.push({ kind: "received", bag: r.bag, minutes: r.minutes });
    }
    return events;
  }
}

/** Khoảng cách tối thiểu giữa hai nhát chém của một trận. Đòn dày hơn thế thì không vẽ hết. */
const SLASH_MS = 360;
/** Mở game giữa trận thì không phát lại lúc hai bên lao vào nhau. */
const CLASH_MS = 1_500;

/** Nhớ từng trận đã phát tới đâu. Gọi mỗi khung hình, trả về việc cần phát ngay lúc này. */
export class BattleCues {
  private readonly battles = new Map<string, { strike: number; slashAt: number }>();
  private readonly orders = new Set<string>();

  cue(key: string, since: number, now: number, strike: number): { clash: boolean; slash: boolean } {
    const battle = this.battles.get(key);
    if (!battle) {
      this.battles.set(key, { strike, slashAt: -Infinity });
      return { clash: now - since < CLASH_MS, slash: false };
    }
    const slash = strike > battle.strike && now - battle.slashAt >= SLASH_MS;
    battle.strike = Math.max(battle.strike, strike);
    if (slash) battle.slashAt = now;
    return { clash: false, slash };
  }

  /** Vừa tới lúc tướng ra lệnh. Mỗi trận chỉ báo một lần, mở game sau lúc đó thì thôi. */
  called(key: string, at: number | null, now: number): boolean {
    if (at === null || now < at || now - at > CLASH_MS || this.orders.has(key)) return false;
    this.orders.add(key);
    return true;
  }

  /** Bỏ các trận đã xong. */
  keep(present: ReadonlySet<string>): void {
    for (const key of this.battles.keys()) if (!present.has(key)) this.battles.delete(key);
    for (const key of this.orders) if (!present.has(key)) this.orders.delete(key);
  }
}

/** Phần máu còn lại mà trùm bắt đầu núng. Người Giữ Đáy núng lúc nước đứng, ngay trước khi nó kể. */
const SHAKEN = 0.25;
const TOLD_AT = 1 / 3;

export interface BossMomentAt { boss: Boss; moment: "hien" | "danh" | "yeu" }
/** So hai lần tin về trùm để biết con nào vừa có chuyện. Vừa mở game giữa trận thì tin trước đã có sẵn trùm, nên không nói bù. */
export function bossMoments(before: BossesView, after: BossesView, now: number): BossMomentAt[] {
  return after.list.flatMap((b): BossMomentAt[] => {
    const old = before.list.find((o) => o.id === b.id);
    if (!old) return now < b.openAt ? [{ boss: b.boss, moment: "hien" }] : [];
    if (old.me.minutes === 0 && b.me.minutes > 0) return [{ boss: b.boss, moment: "danh" }];
    const shaken = b.boss === "nguoi_giu_day" ? TOLD_AT + 0.001 : SHAKEN;
    return b.me.minutes > 0 && old.left > shaken && b.left <= shaken && b.left > 0 ? [{ boss: b.boss, moment: "yeu" }] : [];
  });
}
