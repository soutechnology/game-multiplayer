import { randomUUID } from "node:crypto";
import {
  ALLIANCE, BAND, GOOD_NAME, TRADE, addBags, afterFee, canPay, convoyPath, createMarch, gameDay, gapTo, isWarLand, lootRoom, marksOf, marchAt, marchPace, pay, robbable, safeUntil, earn, tradeFault, tradeFee, tradeLimit, tradeValue, tripsToBag,
  type Bag, type Command, type Goods, type March, type OtherEntity, type Point, type Route, type Trader, type TradeView,
  tally,
} from "@game/shared";
import type { Transaction } from "kysely";
import type { Database } from "./db.ts";
import { CommandError } from "./errors.ts";
import type { Reason } from "./ledger.ts";
import { PREDICT_MS, TICK_MS, logError, type Draft, type Player, type Unit, type Viewer, type World } from "./world.ts";

const HOUR = 3_600_000;
const DAY = 24 * HOUR;
/** Đang thiếu hàng thì cứ chừng này lại thử một lần. */
const RETRY_MS = 60_000;
const MARKET_ROWS = 100;

export type TradeCommand = Extract<Command, { t: `trade${string}` }>;

interface Trade {
  id: string; from: string; to: string | null;
  give: Goods; want: Goods; days: number; deposit: Partial<Bag>; route: Route;
  /** done: đã đổi xong, chỉ giữ lại tới hết ngày để tính mức đổi trong ngày. */
  stage: "offer" | "pact" | "done";
  sent: number; day: number; nextAt: number; endsAt: number | null; lateAt: number | null;
}
interface Convoy { id: string; from: string; to: string; bag: Goods; arriveAt: number; march: March | null; robbed: boolean }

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
        id: r.id, from: r.from_id, to: r.to_id, give: r.give, want: r.want, days: r.days, deposit: r.deposit, route: r.route, stage: r.stage,
        sent: r.sent, day: r.day, nextAt: r.next_at.getTime(), endsAt: r.ends_at?.getTime() ?? null, lateAt: r.late_at?.getTime() ?? null,
      });
    }
    for (const r of await db.selectFrom("convoys").selectAll().execute()) this.convoys.set(r.id, { id: r.id, from: r.from_id, to: r.to_id, bag: r.bag, arriveAt: r.arrive_at.getTime(), march: r.march, robbed: r.robbed });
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

  private async offer(player: Player, { id: commandId, give, want, days, route = "thang", to }: Extract<TradeCommand, { t: "tradeOffer" }>): Promise<void> {
    const fault = tradeFault(give, want);
    if (fault) throw new CommandError(fault);
    const target = to === undefined ? null : [...this.world.players.values()].find((p) => p.name.toLowerCase() === to.normalize("NFC").toLowerCase());
    if (target === undefined) throw new CommandError(`Không có ai tên ${to}.`);
    if (target === player) throw new CommandError("Không tự đổi hàng với mình được.");
    if (target && this.world.chat.hasBlocked(target.id, player.id)) throw new CommandError(`${target.name} không nhận lời đề nghị của bạn.`);
    if ([...this.all.values()].filter((t) => t.stage === "offer" && t.from === player.id).length >= TRADE.maxOffers) throw new CommandError(`Mỗi người treo tối đa ${TRADE.maxOffers} lời đề nghị cùng lúc.`);
    this.requireReady(player, days);
    this.requireRoom(player, tradeValue({ give, want }));
    const trade: Trade = {
      id: randomUUID(), from: player.id, to: target?.id ?? null, give, want, days, route, deposit: days > 1 ? tripsToBag(player.state, TRADE.depositTrips) : {},
      stage: "offer", sent: 0, day: 0, nextAt: Date.now() + this.span(TRADE.offerHours * HOUR), endsAt: null, lateAt: null,
    };
    await this.change([player], ([draft]) => this.take(draft!, addBags(give, trade.deposit)), { why: "tradeOffer", other: target?.id, detail: { doi: trade.id, dua: give, lay: want, so_ngay: days }, commandId }, (tx) => tx.insertInto("trades").values(rowOf(trade)).execute());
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
    }, { why: "tradeAccept", detail: { doi: trade.id, dua: trade.want, lay: trade.give }, commandId }, (tx) => this.write(tx, next, convoys));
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
    }, { why: commandId ? "tradeDrop" : "tra_hang", detail: { doi: trade.id }, commandId }, (tx) => tx.deleteFrom("trades").where("id", "=", trade.id).execute());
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
    }, { why: "tradeEnd", detail: { doi: trade.id }, commandId }, (tx) => this.write(tx, next));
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
    }, { why: "den_coc", detail: { doi: trade.id }, commandId }, async (tx) => {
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
    if (marksOf(player.state) < TRADE.marks) throw new CommandError(`Cần Bậc Trại ${TRADE.marks} để đổi hàng.`);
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

  private take(draft: Draft, bag: Goods): void {
    if (!canPay(draft.camp, bag)) throw new CommandError("Trại không đủ hàng.");
    pay(draft.camp, bag);
  }

  private note(draft: Draft, { camp: { x, y } }: { camp: { x: number; y: number } }, text: string): void {
    draft.reports.push({ id: randomUUID(), at: draft.now, x, y, kind: "note", text });
  }

  // ---------------------------------------------------------------- Ghi và áp dụng

  private change(players: Player[], plan: (drafts: Draft[]) => void, reason: Reason & { commandId?: string | undefined }, write: (tx: Transaction<Database>) => Promise<unknown>): Promise<void> {
    const { commandId, ...why } = reason;
    return this.world.holding(players, () => this.world.changeMany(players, plan, { ...why, ...(commandId && { commandId }), write: async (tx) => { await write(tx); } }));
  }

  private async write(tx: Transaction<Database>, trade: Trade, convoys: readonly Convoy[] = []): Promise<void> {
    const { id, ...row } = rowOf(trade);
    await tx.updateTable("trades").set(row).where("id", "=", id).execute();
    if (convoys.length) await tx.insertInto("convoys").values(convoys.map((c) => ({ id: c.id, from_id: c.from, to_id: c.to, bag: JSON.stringify(c.bag), arrive_at: new Date(c.arriveAt), march: JSON.stringify(c.march) }))).execute();
  }

  private apply(trade: Trade, convoys: readonly Convoy[] = []): void {
    this.all.set(trade.id, trade);
    for (const convoy of convoys) this.convoys.set(convoy.id, convoy);
    this.tell(trade);
  }

  /** Hai đoàn hàng của một lần đổi, đi cùng lúc và cùng quãng đường. */
  private dispatch(trade: Trade, now: number): Convoy[] {
    const [a, b] = [trade.from, trade.to!].map((id) => this.world.players.get(id)!.camp) as [Player["camp"], Player["camp"]];
    const path = convoyPath(a, b, trade.route);
    const convoy = (from: string, to: string, bag: Goods): Convoy => {
      const march = createMarch(from === trade.from ? path : [...path].reverse(), ALLIANCE.aidSpeed * marchPace(this.world.pace), now);
      return { id: randomUUID(), from, to, bag: afterFee(bag, tradeFee(this.world.players.get(to)!.state, this.isMarked(to))), arriveAt: march.arriveAt, march, robbed: false };
    };
    return [convoy(trade.from, trade.to!, trade.give), convoy(trade.to!, trade.from, trade.want)];
  }

  // ---------------------------------------------------------------- Nhịp máy chủ

  tick(now: number): void {
    if (this.ticking) return;
    const due: (() => Promise<void>)[] = [];
    for (const convoy of this.convoys.values()) if (convoy.arriveAt <= now) due.push(() => this.deliver(convoy));
    for (const { convoy, player, unit } of this.ambushes(now)) due.push(() => this.rob(convoy, player, unit));
    for (const convoy of this.holdups(now)) due.push(() => this.holdUp(convoy));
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

  // ---------------------------------------------------------------- Đoàn hàng trên đường

  /** Những đoàn hàng vừa đi ngang chỗ một đạo của phe thứ ba đang đứng chờ ở vùng giữa. Mỗi đoàn chỉ bị cướp một lần. */
  private ambushes(now: number): { convoy: Convoy; player: Player; unit: Unit }[] {
    const passing = [...this.convoys.values()].flatMap((convoy) => {
      if (!convoy.march || convoy.robbed || convoy.arriveAt <= now) return [];
      const [was, is] = [now - TICK_MS, now].map((at) => { const { x, y } = marchAt(convoy.march!, at); return [x, y] as Point; }) as [Point, Point];
      return isWarLand(...is) ? [{ convoy, was, is }] : [];
    });
    if (!passing.length) return [];
    const { world } = this;
    const found: { convoy: Convoy; player: Player; unit: Unit }[] = [];
    for (const player of world.players.values()) {
      for (const unit of player.units.values()) {
        const spot = passing.findIndex(({ convoy, was, is }) => gapTo([unit.x, unit.y], was, is) <= TRADE.robReach && this.canRob(player, unit, convoy, now));
        if (spot >= 0) found.push({ convoy: passing.splice(spot, 1)[0]!.convoy, player, unit });
      }
    }
    return found;
  }

  /** Người còn được bảo vệ thì quân không tự đi cướp, để họ không mất bảo vệ ngoài ý muốn. */
  private canRob(player: Player, { army, march, busy, x, y }: Unit, { from, to }: Convoy, now: number): boolean {
    if (march || busy || army?.task.kind !== "hold" || army.load || !isWarLand(x, y)) return false;
    if (safeUntil(player.state.war) > now || lootRoom(player.state, this.today(now)) <= 0) return false;
    return [from, to].every((id) => this.world.refusal(player, this.world.players.get(id)!) === null);
  }

  private async rob(convoy: Convoy, player: Player, unit: Unit): Promise<void> {
    if (this.convoys.get(convoy.id) !== convoy || !this.canRob(player, unit, convoy, Date.now())) return;
    const [from, to] = [convoy.from, convoy.to].map((id) => this.world.players.get(id)!) as [Player, Player];
    let next = convoy;
    await this.world.ambush(player, unit.id, robbable(convoy.bag), [from, to], ([thief, sender, receiver], { resource, amount }) => {
      next = { ...convoy, robbed: true, bag: { ...convoy.bag, [resource]: convoy.bag[resource]! - amount } };
      const goods = `${amount.toLocaleString("vi-VN")} ${GOOD_NAME[resource].toLowerCase()}`;
      this.note(thief!, { camp: unit }, `Đã chặn đoàn hàng ${from.name} gửi ${to.name}, lấy được ${goods}. Quân đang mang hàng về.`);
      this.note(sender!, { camp: unit }, `Đoàn hàng bạn gửi ${to.name} bị quân của ${player.name} cướp mất ${goods}. Phần còn lại vẫn đi tiếp.`);
      this.note(receiver!, { camp: unit }, `Đoàn hàng ${from.name} gửi bạn bị quân của ${player.name} cướp mất ${goods}. Phần còn lại vẫn đi tiếp.`);
    }, async (tx) => { await tx.updateTable("convoys").set({ bag: JSON.stringify(next.bag), robbed: true }).where("id", "=", convoy.id).execute(); })
      // Vừa hết mức được nhận trong ngày thì đoàn hàng đi qua yên ổn.
      .catch((error: unknown) => { if (!(error instanceof CommandError)) throw error; next = convoy; });
    if (next === convoy) return;
    this.convoys.set(next.id, next);
    this.tellPlayer(to.id);
  }

  /** Những đoàn hàng vừa đi ngang một Đám Cướp Đói. */
  private holdups(now: number): Convoy[] {
    const bandits = this.world.spiral.bandits();
    if (!bandits.length) return [];
    return [...this.convoys.values()].filter(({ march, robbed, arriveAt }) => {
      if (!march || robbed || arriveAt <= now) return false;
      const [was, is] = [now - TICK_MS, now].map((at) => { const { x, y } = marchAt(march, at); return [x, y] as Point; }) as [Point, Point];
      return bandits.some((b) => gapTo(b, was, is) <= BAND.reach);
    });
  }

  private async holdUp({ id }: Convoy): Promise<void> {
    const convoy = this.convoys.get(id);
    if (!convoy || convoy.robbed) return;
    const { resource, amount } = robbable(convoy.bag, BAND.share);
    const next: Convoy = { ...convoy, robbed: true, bag: { ...convoy.bag, [resource]: (convoy.bag[resource] ?? 0) - amount } };
    const [from, to] = [convoy.from, convoy.to].map((p) => this.world.players.get(p)!) as [Player, Player];
    const goods = `${amount.toLocaleString("vi-VN")} ${GOOD_NAME[resource].toLowerCase()}`;
    await this.change([from, to], ([sender, receiver]) => {
      this.note(sender!, from, `Đám Cướp Đói chặn đoàn hàng bạn gửi ${to.name}, lấy mất ${goods}. Phần còn lại vẫn đi tiếp.`);
      this.note(receiver!, to, `Đám Cướp Đói chặn đoàn hàng ${from.name} gửi bạn, lấy mất ${goods}. Phần còn lại vẫn đi tiếp.`);
    }, { why: "bi_cuop_hang" }, (tx) => tx.updateTable("convoys").set({ bag: JSON.stringify(next.bag), robbed: true }).where("id", "=", id).execute());
    this.convoys.set(id, next);
    this.tellPlayer(to.id);
  }

  /** Những đoàn hàng đang đi, để vẽ lên bản đồ của ai nhìn thấy. */
  onRoad(now: number): { id: string; x: number; y: number; entity: () => OtherEntity }[] {
    return [...this.convoys.values()].flatMap(({ id, from, march }) => {
      if (!march || march.arriveAt <= now) return [];
      const { x, y, vx, vy, segmentEndsAt } = marchAt(march, now);
      const { name, faction } = this.world.players.get(from)!;
      return [{ id, x, y, entity: () => ({ id, kind: "convoy" as const, name, faction, tag: this.world.alliances.of(from)?.tag ?? null, x, y, vx, vy, at: now, until: Math.min(segmentEndsAt, now + PREDICT_MS) }) }];
    });
  }

  private async deliver({ id }: Convoy): Promise<void> {
    // Có thể vừa bị cướp trong lúc chờ tới lượt, nên đọc lại số hàng.
    const convoy = this.convoys.get(id);
    if (!convoy) return;
    const player = this.world.players.get(convoy.to)!;
    await this.change([player], ([draft]) => {
      pay(draft!.camp, convoy.bag, 1);
      earn(draft!.camp, "doi_hang", this.world.pace, { once: `hang:${convoy.from}` });
      draft!.camp.stats.friends++;
      tally(draft!.camp, "friends", 1);
      this.note(draft!, player, `Hàng đổi với ${this.world.players.get(convoy.from)!.name} đã tới trại.`);
    }, { why: "nhan_hang", other: convoy.from, detail: { hang: convoy.bag } }, (tx) => tx.deleteFrom("convoys").where("id", "=", convoy.id).execute());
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
      }, { why: "giao_hang", detail: { doi: trade.id, lan: next.sent, tren: trade.days } }, (tx) => this.write(tx, next, convoys));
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
      }), { why: "tin_bao" }, (tx) => this.write(tx, next));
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
    }), { why: "tra_coc", detail: { doi: trade.id } }, (tx) => this.write(tx, next));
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
      id: t.id, from: this.trader(t.from), to: t.to === null ? null : this.trader(t.to), give: t.give, want: t.want, days: t.days, deposit: t.deposit, route: t.route,
      signed: t.stage === "pact", sent: t.sent, nextAt: t.nextAt, endsAt: t.endsAt, lateUntil: t.lateAt && t.lateAt + this.span(TRADE.graceHours * HOUR),
    };
  }
}

const rowOf = (t: Trade) => ({
  id: t.id, from_id: t.from, to_id: t.to, give: JSON.stringify(t.give), want: JSON.stringify(t.want), days: t.days, route: t.route, deposit: JSON.stringify(t.deposit),
  stage: t.stage, sent: t.sent, day: t.day, next_at: new Date(t.nextAt), ends_at: t.endsAt === null ? null : new Date(t.endsAt), late_at: t.lateAt === null ? null : new Date(t.lateAt),
});
