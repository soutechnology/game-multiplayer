import { randomUUID } from "node:crypto";
import { RESOURCES, SURRENDER, addBags, drawStock, pay, takeLoot, tributeBag, type Bag, type TributeView } from "@game/shared";
import type { Transaction } from "kysely";
import type { Alliance } from "./alliances.ts";
import type { Database } from "./db.ts";
import { list, note } from "./sieges.ts";
import { logError, type Player, type World } from "./world.ts";

const DAY = 86_400_000;

export interface Tribute { id: string; payer: string; ally: string; takers: string[]; paid: number; nextAt: number }

/** Hiệp định đầu hàng ở lại: chủ trại nộp cống mỗi ngày, và hai bên không đánh nhau tới khi nộp đủ số ngày. */
export class Treaties {
  private readonly all = new Map<string, Tribute>();
  private ticking = false;
  private readonly world: World;

  constructor(world: World) {
    this.world = world;
  }

  async load(): Promise<void> {
    for (const r of await this.world.db.selectFrom("tributes").selectAll().execute()) {
      this.all.set(r.id, { id: r.id, payer: r.player_id, ally: r.alliance_id, takers: r.takers, paid: r.paid, nextAt: r.next_at.getTime() });
    }
  }

  /** Người này đang nộp cống cho liên minh này. */
  bound = (playerId: string, allyId: string | undefined): boolean => [...this.all.values()].some((t) => t.payer === playerId && t.ally === allyId);
  peace(a: Player, b: Player): boolean {
    const { alliances } = this.world;
    return this.bound(a.id, alliances.of(b.id)?.id) || this.bound(b.id, alliances.of(a.id)?.id);
  }

  draft(payer: string, ally: string, takers: readonly string[]): Tribute {
    return { id: randomUUID(), payer, ally, takers: [...takers], paid: 0, nextAt: Date.now() + DAY / this.world.pace };
  }
  async insert(tx: Transaction<Database>, t: Tribute): Promise<void> {
    await tx.insertInto("tributes").values({ id: t.id, player_id: t.payer, alliance_id: t.ally, takers: JSON.stringify(t.takers), paid: t.paid, next_at: new Date(t.nextAt) }).execute();
  }
  add(tribute: Tribute): void { this.all.set(tribute.id, tribute); }
  /** Dòng trong cơ sở dữ liệu tự mất theo liên minh. */
  allyGone(ally: Alliance): void {
    for (const t of this.all.values()) if (t.ally === ally.id) this.all.delete(t.id);
  }

  tick(now: number): void {
    if (this.ticking) return;
    const due = [...this.all.values()].filter((t) => t.nextAt <= now);
    if (!due.length) return;
    this.ticking = true;
    this.world.inCouncil(async () => {
      for (const tribute of due) await this.collect(tribute).catch(logError);
    }).finally(() => { this.ticking = false; });
  }

  /** Chỉ lấy của người nộp đúng phần bên kia còn nhận được trong ngày. */
  private async collect(tribute: Tribute): Promise<void> {
    if (this.all.get(tribute.id) !== tribute) return;
    const { players, alliances, pace } = this.world;
    const payer = players.get(tribute.payer)!;
    const ally = alliances.byId(tribute.ally)!;
    const takers = tribute.takers.flatMap((id) => (ally.members.has(id) && id !== payer.id ? [players.get(id)!] : []));
    const next: Tribute = { ...tribute, paid: tribute.paid + 1, nextAt: tribute.nextAt + DAY / pace };
    const done = next.paid >= SURRENDER.days;
    const all = [payer, ...takers];
    await this.world.holding(all, () => this.world.changeMany(all, ([from, ...drafts]) => {
      const bag = tributeBag(from!.camp);
      const share = Object.fromEntries(Object.entries(bag).map(([r, n]) => [r, Math.floor(n / Math.max(1, takers.length))])) as Partial<Bag>;
      let sum: Partial<Bag> = {};
      drafts.forEach((draft, i) => {
        const got = takeLoot(draft.camp, share, draft.now, pace);
        pay(draft.camp, got, 1);
        sum = addBags(sum, got);
        draft.reports.push(note(draft, takers[i]!.camp, `${payer.name} nộp cống ngày ${next.paid} trên ${SURRENDER.days}: bạn nhận ${list(got)}.`));
      });
      for (const r of RESOURCES) drawStock(from!.camp, r, sum[r] ?? 0);
      from!.reports.push(note(from!, payer.camp, `Đã nộp cống cho ${ally.name} ngày ${next.paid} trên ${SURRENDER.days}: ${list(sum)}.${done ? " Hiệp định đầu hàng đã hết hạn, hai bên đánh nhau được trở lại." : ""}`));
    }, {
      why: "cong_nop", detail: { ngay: next.paid, lien_minh_nhan: ally.name }, write: async (tx) => {
        if (done) await tx.deleteFrom("tributes").where("id", "=", next.id).execute();
        else await tx.updateTable("tributes").set({ paid: next.paid, next_at: new Date(next.nextAt) }).where("id", "=", next.id).execute();
      },
    }));
    if (done) this.all.delete(next.id);
    else this.all.set(next.id, next);
  }

  /** Những hiệp định của người này hoặc của liên minh họ. */
  of(playerId: string): TributeView[] {
    const { players, alliances, pace } = this.world;
    const own = alliances.of(playerId)?.id;
    return [...this.all.values()].filter((t) => t.payer === playerId || t.ally === own).map((t) => {
      const { id, name, tag, color, faction, emblem } = alliances.byId(t.ally)!;
      return {
        id: t.id, payer: { id: t.payer, name: players.get(t.payer)!.name }, to: { id, name, tag, color, faction, emblem }, taking: t.takers.includes(playerId),
        paid: t.paid, nextAt: t.nextAt, until: t.nextAt + ((SURRENDER.days - t.paid - 1) * DAY) / pace,
      };
    });
  }
}
