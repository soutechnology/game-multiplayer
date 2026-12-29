import { FLAG, OUTPOST, RING, isWarLand, ringAt, type Outpost } from "@game/shared";
import { CommandError } from "./errors.ts";
import { landOwner } from "./sites.ts";
import type { Player, World } from "./world.ts";

export interface StoredOutpost extends Outpost { owner: string }

/**
 * Doanh trại dựng ngoài bản đồ. Đạo quân của chủ về đây thì được ăn từ kho trại chính, hồi sức và chữa thương.
 * Ở vùng rìa thì an toàn. Ở vùng giữa thì phe khác đánh thắng quân bên trong là đốt được.
 * Dựng và mất đều đi qua bản nháp trong World, nên luôn ghi cùng lúc với quân và tài nguyên.
 */
export class Outposts {
  private readonly all = new Map<string, StoredOutpost>();
  /** Tra theo ô và theo chủ, vì mỗi nhịp máy chủ hỏi cho từng đạo quân và từng người đang chơi. */
  private readonly byTile = new Map<string, StoredOutpost>();
  private readonly byOwner = new Map<string, StoredOutpost[]>();
  private readonly world: World;

  constructor(world: World) { this.world = world; }

  async load(): Promise<void> {
    for (const row of await this.world.db.selectFrom("outposts").selectAll().execute()) {
      this.add({ id: row.id, owner: row.player_id, x: row.x, y: row.y, readyAt: row.ready_at.getTime(), ...(row.sea && { sea: true as const }) });
    }
  }

  get(id: string): StoredOutpost | undefined { return this.all.get(id); }
  add(outpost: StoredOutpost): void {
    this.all.set(outpost.id, outpost);
    this.byTile.set(`${outpost.x},${outpost.y}`, outpost);
    this.byOwner.set(outpost.owner, [...this.of(outpost.owner), outpost]);
  }
  remove(id: string): void {
    const outpost = this.all.get(id);
    if (!outpost) return;
    this.all.delete(id);
    this.byTile.delete(`${outpost.x},${outpost.y}`);
    this.byOwner.set(outpost.owner, this.of(outpost.owner).filter((o) => o !== outpost));
  }
  of(playerId: string): readonly StoredOutpost[] { return this.byOwner.get(playerId) ?? []; }
  each(): Iterable<StoredOutpost> { return this.all.values(); }
  at(x: number, y: number): StoredOutpost | undefined { return this.byTile.get(`${x},${y}`); }
  near(x: number, y: number, within: number): boolean {
    for (const o of this.all.values()) if (Math.hypot(o.x - x, o.y - y) < within) return true;
    return false;
  }
  /** Phần gửi cho chính chủ. */
  view(playerId: string): Outpost[] { return this.of(playerId).map(({ id, x, y, readyAt, sea }) => ({ id, x, y, readyAt, ...(sea && { sea }) })); }

  /** Báo lỗi khi người này không dựng được doanh trại ở đây. */
  requireSpot(player: Player, x: number, y: number, now: number, fleet = false): void {
    const { world } = this;
    if (fleet ? !world.terrain.onSea(x, y) || world.terrain.passable(x, y) : !world.terrain.passable(x, y) || !world.terrain.onMainland(x, y)) {
      throw new CommandError(fleet ? "Trại nổi phải dựng trên mặt nước thoáng." : "Chỗ này không dựng doanh trại được.");
    }
    world.requireOpen(x, y, now, player, fleet);
    world.passes.requireClear(x, y);
    const land = landOwner(x, y);
    if (land && land !== player.faction) throw new CommandError("Đây là vùng nhà của phe khác, không dựng doanh trại được.");
    if (this.near(x, y, OUTPOST.gap)) throw new CommandError("Chỗ này sát doanh trại khác quá.");
    if (world.alliances.flagNear(x, y, FLAG.campGap)) throw new CommandError("Chỗ này sát cột cờ quá.");
    for (const { camp: other } of world.players.values()) if (Math.hypot(other.x - x, other.y - y) < OUTPOST.gap) throw new CommandError("Chỗ này sát trại quá.");
    const beside = world.sites.near(x, y, OUTPOST.siteGap);
    // Bãi vừa cạn hay mỏ chưa mọc vẫn giữ chỗ nhưng trên bản đồ không thấy, nên phải nói rõ kẻo trông như báo nhầm.
    const seen = beside.find((s) => world.sites.isShown(s, now));
    if (seen) throw new CommandError(`Chỗ này sát mỏ hoặc bầy thú ở ô ${seen.x}, ${seen.y}. Hãy chọn ô cách nó hơn ${OUTPOST.siteGap} ô.`);
    if (beside.length) throw new CommandError("Chỗ này sát một mỏ hoặc bầy thú đang ẩn, sẽ mọc lại sau. Hãy chọn ô cách ra vài ô.");
  }

  /** Vì sao người này không phá được doanh trại đó, null là phá được. */
  refusal(player: Player, outpost: StoredOutpost): string | null {
    if (outpost.owner === player.id) return "Đây là doanh trại của bạn.";
    if (!isWarLand(outpost.x, outpost.y)) return "Doanh trại ở vùng an toàn, không ai phá được.";
    return this.world.refusal(player, this.world.players.get(outpost.owner)!);
  }

  /** Tên vùng để báo cho người chơi. */
  static where(x: number, y: number): string { const ring = ringAt(x, y); return ring ? RING[ring].name : "vùng nhà"; }
}
