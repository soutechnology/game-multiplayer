import { randomUUID } from "node:crypto";
import {
  ALLIANCE, TRADE, addBags, afterFee, canPay, gameDay, mainLevel, marchPace, pay, tradeFault, tradeLimit, tradeValue, tripsToBag,
  type Bag, type Command, type Trader, type TradeView,
} from "@game/shared";
import type { Transaction } from "kysely";
import type { Database } from "./db.ts";
import { CommandError } from "./errors.ts";
import { logError, type Draft, type Player, type Viewer, type World } from "./world.ts";

const HOUR = 3_600_000;
const DAY = 24 * HOUR;
/** Đang thiếu hàng thì cứ chừng này lại thử một lần. */
const RETRY_MS = 60_000;
const MARKET_ROWS = 100;

export type TradeCommand = Extract<Command, { t: `trade${string}` }>;

interface Trade {
  id: string; from: string; to: string | null;
  give: Partial<Bag>; want: Partial<Bag>; days: number; deposit: Partial<Bag>;
  /** done: đã đổi xong, chỉ giữ lại tới hết ngày để tính mức đổi trong ngày. */
  stage: "offer" | "pact" | "done";
  sent: number; day: number; nextAt: number; endsAt: number | null; lateAt: number | null;
}
interface Convoy { id: string; from: string; to: string; bag: Partial<Bag>; arriveAt: number }

/** Tới giờ đổi mà có bên thiếu hàng. */
class ShortError extends Error {
  readonly short: Player[];
  constructor(short: Player[]) { super("short"); this.short = short; }
}

/**
 * Đổi hàng và hiệp định giao thương giữa hai người, kể cả khác phe. Mọi thay đổi chạy trong World.inCouncil:
 * kiểm tra trên bộ nhớ, ghi vào cơ sở dữ liệu, rồi mới đổi bộ nhớ.
 */
export class Trades {
  private readonly all = new Map<string, Trade>();
  private readonly convoys = new Map<string, Convoy>();
  private readonly marks = new Map<string, number>();
  private readonly retryAt = new Map<string, number>();
  private ticking = false;
  private readonly world: World;

  constructor(world: World) {
    this.world = world;
  }

  async load(): Promise<void> {
    const { db } = this.world;
    for (const r of await db.selectFrom("trades").selectAll().execute()) {
      this.all.set(r.id, {
        id: r.id, from: r.from_id, to: r.to_id, give: r.give, want: r.want, days: r.days, deposit: r.deposit, stage: r.stage,
        sent: r.sent, day: r.day, nextAt: r.next_at.getTime(), endsAt: r.ends_at?.getTime() ?? null, lateAt: r.late_at?.getTime() ?? null,
      });
    }
    for (const r of await db.selectFrom("convoys").selectAll().execute()) this.convoys.set(r.id, { id: r.id, from: r.from_id, to: r.to_id, bag: r.bag, arriveAt: r.arrive_at.getTime() });
    for (const r of await db.selectFrom("trade_marks").selectAll().execute()) this.marks.set(r.player_id, r.until.getTime());
  }

  /** Đang mang Dấu Bội Ước. */
  isMarked = (playerId: string): boolean => (this.marks.get(playerId) ?? 0) > Date.now();

  // ---------------------------------------------------------------- Lệnh

  run(playerId: string, command: TradeCommand): Promise<void> {
    return this.world.councilCommand(playerId, command.id, (player) => {
      switch (command.t) {
        case "tradeOffer": return this.offer(player, command);
        case "tradeAccept": return this.accept(player, command.trade, command.id);
        case "tradeDrop": return this.drop(player, command.trade, command.id);
        case "tradeEnd": return command.now ? this.betray(player, command.trade, command.id) : this.giveNotice(player, command.trade, command.id);
      }
    });
  }

  private async offer(player: Player, { id: commandId, give, want, days, to }: Extract<TradeCommand, { t: "tradeOffer" }>): Promise<void> {
    const fault = tradeFault(give, want);
    if (fault) throw new CommandError(fault);
    const target = to === undefined ? null : [...this.world.players.values()].find((p) => p.name.toLowerCase() === to.toLowerCase());
    if (target === undefined) throw new CommandError(`Không có ai tên ${to}.`);
    if (target === player) throw new CommandError("Không tự đổi hàng với mình được.");
    if (target && this.world.chat.hasBlocked(target.id, player.id)) throw new CommandError(`${target.name} không nhận lời đề nghị của bạn.`);
    if ([...this.all.values()].filter((t) => t.stage === "offer" && t.from === player.id).length >= TRADE.maxOffers) throw new CommandError(`Mỗi người treo tối đa ${TRADE.maxOffers} lời đề nghị cùng lúc.`);
    this.requireReady(player, days);
    this.requireRoom(player, tradeValue({ give, want }));
    const trade: Trade = {
      id: randomUUID(), from: player.id, to: target?.id ?? null, give, want, days, deposit: days > 1 ? tripsToBag(player.state, TRADE.depositTrips) : {},
      stage: "offer", sent: 0, day: 0, nextAt: Date.now() + this.span(TRADE.offerHours * HOUR), endsAt: null, lateAt: null,
    };
    await this.change([player], ([draft]) => this.take(draft!, addBags(give, trade.deposit)), commandId, (tx) => tx.insertInto("trades").values(rowOf(trade)).execute());
    this.all.set(trade.id, trade);
    this.tell(trade);
  }

  private async accept(player: Player, tradeId: string, commandId: string): Promise<void> {
    const trade = this.all.get(tradeId);
    if (trade?.stage !== "offer" || (trade.to && trade.to !== player.id)) throw new CommandError("Lời đề nghị này không còn nữa.");
    if (trade.from === player.id) throw new CommandError("Đây là lời đề nghị của chính bạn.");
    const from = this.world.players.get(trade.from)!;
    this.requireReady(player, trade.days);
    if (trade.days > 1 && this.isMarked(from.id)) throw new CommandError(`${from.name} vừa bội ước nên chưa ký được hiệp định mới.`);
    this.requireRoom(player, tradeValue(trade));
    const now = Date.now();
    const next: Trade = { ...trade, to: player.id, stage: trade.days > 1 ? "pact" : "done", sent: 1, day: this.today(now), nextAt: now + this.span(DAY) };
    const convoys = this.dispatch(next, now);
    await this.change([player, from], ([mine, theirs]) => {
      this.take(mine!, addBags(trade.want, trade.deposit));
      this.note(theirs!, from, trade.days > 1 ? `${player.name} đã ký hiệp định giao thương ${trade.days} ngày với bạn. Chuyến hàng đầu tiên đã lên đường.` : `${player.name} đã nhận đổi hàng với bạn. Hàng đang trên đường tới.`);
    }, commandId, (tx) => this.write(tx, next, convoys));
    this.apply(next, convoys);
  }

  /** Rút lời đề nghị của mình, hoặc từ chối lời gửi riêng cho mình. Hàng và cọc trả lại đủ. */
  private async drop(player: Player, tradeId: string, commandId: string): Promise<void> {
    const trade = this.all.get(tradeId);
    if (trade?.stage !== "offer" || (trade.from !== player.id && trade.to !== player.id)) throw new CommandError("Lời đề nghị này không còn nữa.");
    await this.refund(trade, player, trade.from === player.id ? null : `${player.name} đã từ chối đổi hàng. Hàng của bạn đã về trại.`, commandId);
  }

  private async refund(trade: Trade, actor: Player, text: string | null, commandId?: string): Promise<void> {
    // Có thể vừa có người nhận trong lúc chờ tới lượt.
    if (this.all.get(trade.id) !== trade) return;
    const from = this.world.players.get(trade.from)!;
    await this.change(actor === from ? [from] : [actor, from], (drafts) => {
      const draft = drafts.at(-1)!;
      pay(draft.camp, addBags(trade.give, trade.deposit), 1);
      if (text) this.note(draft, from, text);
    }, commandId, (tx) => tx.deleteFrom("trades").where("id", "=", trade.id).execute());
    this.all.delete(trade.id);
    this.tell(trade);
  }

  private pactOf(player: Player, tradeId: string): { trade: Trade; other: Player } {
    const trade = this.all.get(tradeId);
    if (trade?.stage !== "pact" || (trade.from !== player.id && trade.to !== player.id)) throw new CommandError("Hiệp định này không còn nữa.");
    return { trade, other: this.world.players.get(trade.from === player.id ? trade.to! : trade.from)! };
  }

  private async giveNotice(player: Player, tradeId: string, commandId: string): Promise<void> {
    const { trade, other } = this.pactOf(player, tradeId);
    if (trade.endsAt) throw new CommandError("Đã có người báo trước rồi, hiệp định sắp kết thúc.");
    const next = { ...trade, endsAt: Date.now() + this.span(TRADE.noticeHours * HOUR) };
    await this.change([player, other], ([, theirs]) => {
      this.note(theirs!, other, `${player.name} báo trước sẽ thôi hiệp định giao thương với bạn. Tiền cọc được trả lại khi hiệp định kết thúc.`);
    }, commandId, (tx) => this.write(tx, next));
    this.apply(next);
  }

  private betray(player: Player, tradeId: string, commandId: string): Promise<void> {
    const { trade, other } = this.pactOf(player, tradeId);
    return this.breakPact(trade, player, other, "hủy ngang", commandId);
  }

  /** Người bội ước mất cọc cho bên kia và mang dấu nhiều ngày. */
  private async breakPact(trade: Trade, traitor: Player, wronged: Player, how: string, commandId?: string): Promise<void> {
    const next: Trade = { ...trade, stage: "done" };
    const until = Date.now() + this.span(TRADE.markDays * DAY);
    await this.change([traitor, wronged], ([bad, good]) => {
      pay(good!.camp, addBags(trade.deposit, trade.deposit), 1);
      this.note(good!, wronged, `${traitor.name} đã ${how} hiệp định giao thương. Bạn lấy lại tiền cọc và được cả tiền cọc của họ.`);
      this.note(bad!, traitor, `Bạn đã ${how} hiệp định giao thương với ${wronged.name}, nên mất tiền cọc và mang Dấu Bội Ước.`);
    }, commandId, async (tx) => {
      await this.write(tx, next);
      await tx.insertInto("trade_marks").values({ player_id: traitor.id, until: new Date(until) })
        .onConflict((oc) => oc.column("player_id").doUpdateSet({ until: new Date(until) })).execute();
    });
    this.marks.set(traitor.id, until);
    traitor.version++;
    this.apply(next);
  }

  // ---------------------------------------------------------------- Điều kiện

  private requireReady(player: Player, days: number): void {
    if (mainLevel(player.state) < TRADE.level) throw new CommandError(`Cần Lều Thủ Lĩnh cấp ${TRADE.level} để đổi hàng.`);
    if (days > 1 && this.isMarked(player.id)) throw new CommandError("Bạn đang mang Dấu Bội Ước nên chưa ký được hiệp định mới.");
  }

  private requireRoom(player: Player, value: number): void {
    if (this.used(player.id) + value > tradeLimit(player.state)) throw new CommandError(`Mỗi ngày đổi tối đa ${TRADE.trips} chuyến tài nguyên, tính cả hàng đang treo và hiệp định đang chạy.`);
  }

  /** Hiệp định đang chạy ngày nào cũng tính, nên ký nhiều hiệp định không vượt được mức trong ngày. */
  private used(playerId: string): number {
    const today = this.today();
    let sum = 0;
    for (const t of this.all.values()) {
      if (t.from !== playerId && (t.to !== playerId || t.stage === "offer")) continue;
      if (t.stage !== "done" || t.day === today) sum += tradeValue(t);
    }
    return sum;
  }

  private today = (now = Date.now()) => gameDay(now, this.world.pace);
  private span = (ms: number) => ms / this.world.pace;

  private take(draft: Draft, bag: Partial<Bag>): void {
    if (!canPay(draft.camp, bag)) throw new CommandError("Trại không đủ tài nguyên.");
    pay(draft.camp, bag);
  }

  private note(draft: Draft, { camp }: Player, text: string): void {
    draft.reports.push({ id: randomUUID(), at: draft.now, ...camp, kind: "note", text });
  }

  // ---------------------------------------------------------------- Ghi và áp dụng

  private change(players: Player[], plan: (drafts: Draft[]) => void, commandId: string | undefined, write: (tx: Transaction<Database>) => Promise<unknown>): Promise<void> {
    return this.world.holding(players, () => this.world.changeMany(players, plan, { ...(commandId && { commandId }), write: async (tx) => { await write(tx); } }));
  }

  private async write(tx: Transaction<Database>, trade: Trade, convoys: readonly Convoy[] = []): Promise<void> {
    const { id, ...row } = rowOf(trade);
    await tx.updateTable("trades").set(row).where("id", "=", id).execute();
    if (convoys.length) await tx.insertInto("convoys").values(convoys.map((c) => ({ id: c.id, from_id: c.from, to_id: c.to, bag: JSON.stringify(c.bag), arrive_at: new Date(c.arriveAt) }))).execute();
  }

  private apply(trade: Trade, convoys: readonly Convoy[] = []): void {
    this.all.set(trade.id, trade);
    for (const convoy of convoys) this.convoys.set(convoy.id, convoy);
    this.tell(trade);
  }

  /** Hai đoàn hàng của một lần đổi, đi cùng lúc và cùng quãng đường. */
  private dispatch(trade: Trade, now: number): Convoy[] {
    const [a, b] = [trade.from, trade.to!].map((id) => this.world.players.get(id)!.camp) as [Player["camp"], Player["camp"]];
    const arriveAt = now + Math.ceil((Math.hypot(a.x - b.x, a.y - b.y) / (ALLIANCE.aidSpeed * marchPace(this.world.pace))) * 1_000);
    const convoy = (from: string, to: string, bag: Partial<Bag>): Convoy => ({ id: randomUUID(), from, to, bag: afterFee(bag, this.isMarked(to)), arriveAt });
    return [convoy(trade.from, trade.to!, trade.give), convoy(trade.to!, trade.from, trade.want)];
  }

  // ---------------------------------------------------------------- Nhịp máy chủ

  tick(now: number): void {
    if (this.ticking) return;
    const due: (() => Promise<void>)[] = [];
    for (const convoy of this.convoys.values()) if (convoy.arriveAt <= now) due.push(() => this.deliver(convoy));
    for (const trade of this.all.values()) {
      if (trade.stage === "offer" && trade.nextAt <= now) due.push(() => this.refund(trade, this.world.players.get(trade.from)!, "Lời đề nghị đổi hàng đã hết hạn mà chưa ai nhận. Hàng của bạn đã về trại."));
      else if (trade.stage === "pact" && trade.nextAt <= now && (this.retryAt.get(trade.id) ?? 0) <= now) due.push(() => this.exchange(trade));
      else if (trade.stage === "pact" && trade.nextAt > now && trade.endsAt && trade.endsAt <= now) due.push(() => this.finish(trade, "Hiệp định giao thương đã kết thúc như báo trước. Tiền cọc đã trả lại."));
      else if (trade.stage === "done" && trade.day < this.today(now)) due.push(() => this.forget(trade));
    }
    for (const [id, until] of this.marks) {
      if (until > now) continue;
      this.marks.delete(id);
      this.world.players.get(id)!.version++;
      this.tellPlayer(id);
    }
    if (!due.length) return;
    this.ticking = true;
    this.world.inCouncil(async () => {
      // Một việc hỏng không được chặn những việc còn lại.
      for (const work of due) await work().catch(logError);
    }).finally(() => { this.ticking = false; });
  }

  private async deliver(convoy: Convoy): Promise<void> {
    const player = this.world.players.get(convoy.to)!;
    await this.change([player], ([draft]) => {
      pay(draft!.camp, convoy.bag, 1);
      this.note(draft!, player, `Hàng đổi với ${this.world.players.get(convoy.from)!.name} đã tới trại.`);
    }, undefined, (tx) => tx.deleteFrom("convoys").where("id", "=", convoy.id).execute());
    this.convoys.delete(convoy.id);
    this.tellPlayer(player.id);
  }

  /** Lần đổi kế tiếp của một hiệp định. Hiệp định có thể vừa bị hủy trong lúc chờ tới lượt. */
  private async exchange(trade: Trade): Promise<void> {
    if (this.all.get(trade.id) !== trade) return;
    const now = Date.now();
    const sides = [trade.from, trade.to!].map((id) => this.world.players.get(id)!) as [Player, Player];
    const last = trade.sent + 1 === trade.days;
    const next: Trade = { ...trade, stage: last ? "done" : "pact", sent: trade.sent + 1, day: this.today(now), nextAt: now + this.span(DAY), lateAt: null };
    const convoys = this.dispatch(next, now);
    try {
      await this.change(sides, (drafts) => {
        const bags = [trade.give, trade.want] as const;
        const short = sides.filter((_, i) => !canPay(drafts[i]!.camp, bags[i]!));
        if (short.length) throw new ShortError(short);
        drafts.forEach((draft, i) => {
          pay(draft.camp, bags[i]!);
          if (!last) return;
          pay(draft.camp, trade.deposit, 1);
          this.note(draft, sides[i]!, `Hiệp định giao thương với ${sides[1 - i]!.name} đã đổi đủ ${trade.days} lần. Tiền cọc đã trả lại.`);
        });
      }, undefined, (tx) => this.write(tx, next, convoys));
      this.retryAt.delete(trade.id);
      this.apply(next, convoys);
    } catch (error) {
      this.retryAt.set(trade.id, now + this.span(RETRY_MS));
      if (!(error instanceof ShortError)) throw error;
      await this.runShort(trade, sides, error.short, now);
    }
  }

  private async runShort(trade: Trade, sides: [Player, Player], short: Player[], now: number): Promise<void> {
    if (trade.lateAt === null) {
      const next = { ...trade, lateAt: now };
      await this.change(sides, (drafts) => sides.forEach((player, i) => {
        this.note(drafts[i]!, player, short.includes(player)
          ? "Tới giờ đổi hàng theo hiệp định mà trại bạn thiếu hàng. Hãy gom cho đủ trước khi hết hạn, nếu không sẽ bị tính là bội ước."
          : `Tới giờ đổi hàng mà ${sides[1 - i]!.name} chưa đủ hàng. Họ còn một ít thời gian để gom cho đủ.`);
      }), undefined, (tx) => this.write(tx, next));
      return this.apply(next);
    }
    if (now < trade.lateAt + this.span(TRADE.graceHours * HOUR)) return;
    if (short.length === 2) return this.finish(trade, "Hai bên đều thiếu hàng nên hiệp định giao thương đã kết thúc. Tiền cọc đã trả lại.");
    await this.breakPact(trade, short[0]!, sides.find((p) => p !== short[0])!, "không giao đủ hàng theo");
  }

  private async finish(trade: Trade, text: string): Promise<void> {
    if (this.all.get(trade.id) !== trade) return;
    const sides = [trade.from, trade.to!].map((id) => this.world.players.get(id)!);
    const next: Trade = { ...trade, stage: "done" };
    await this.change(sides, (drafts) => drafts.forEach((draft, i) => {
      pay(draft.camp, trade.deposit, 1);
      this.note(draft, sides[i]!, text);
    }), undefined, (tx) => this.write(tx, next));
    this.apply(next);
  }

  private async forget(trade: Trade): Promise<void> {
    await this.world.db.deleteFrom("trades").where("id", "=", trade.id).execute();
    this.all.delete(trade.id);
    this.tell(trade);
  }

  // ---------------------------------------------------------------- Gửi cho người chơi

  /** Những lời đề nghị đang treo ở chợ mà người này nhận được. */
  market(viewer: Viewer): void {
    const list = [...this.all.values()]
      .filter((t) => t.stage === "offer" && !t.to && t.from !== viewer.playerId && !this.world.chat.hasBlocked(viewer.playerId, t.from))
      .sort((a, b) => b.nextAt - a.nextAt).slice(0, MARKET_ROWS).map((t) => this.view(t));
    viewer.send({ t: "market", list });
  }

  greet(viewer: Viewer): void {
    viewer.send({ t: "trade", state: this.stateOf(viewer.playerId) });
  }

  private tell(trade: Trade): void {
    this.tellPlayer(trade.from);
    if (trade.to) this.tellPlayer(trade.to);
  }

  private tellPlayer(playerId: string): void {
    this.world.sendTo(playerId, { t: "trade", state: this.stateOf(playerId) });
  }

  private stateOf(playerId: string) {
    const own = [...this.all.values()].filter((t) => t.from === playerId || t.to === playerId);
    return {
      offers: own.filter((t) => t.stage === "offer").map((t) => this.view(t)),
      pacts: own.filter((t) => t.stage === "pact").map((t) => this.view(t)),
      incoming: [...this.convoys.values()].filter((c) => c.to === playerId).map(({ id, from, bag, arriveAt }) => ({ id, from: this.world.players.get(from)!.name, bag, arriveAt })),
      used: this.used(playerId), markUntil: this.isMarked(playerId) ? this.marks.get(playerId)! : null,
    };
  }

  private trader(id: string): Trader {
    const { name, faction } = this.world.players.get(id)!;
    return { id, name, faction, tag: this.world.alliances.of(id)?.tag ?? null, marked: this.isMarked(id) };
  }

  private view(t: Trade): TradeView {
    return {
      id: t.id, from: this.trader(t.from), to: t.to === null ? null : this.trader(t.to), give: t.give, want: t.want, days: t.days, deposit: t.deposit,
      signed: t.stage === "pact", sent: t.sent, nextAt: t.nextAt, endsAt: t.endsAt, lateUntil: t.lateAt && t.lateAt + this.span(TRADE.graceHours * HOUR),
    };
  }
}

const rowOf = (t: Trade) => ({
  id: t.id, from_id: t.from, to_id: t.to, give: JSON.stringify(t.give), want: JSON.stringify(t.want), days: t.days, deposit: JSON.stringify(t.deposit),
  stage: t.stage, sent: t.sent, day: t.day, next_at: new Date(t.nextAt), ends_at: t.endsAt === null ? null : new Date(t.endsAt), late_at: t.lateAt === null ? null : new Date(t.lateAt),
});
