import { RANKS, campPower, mainLevel, type Faction, type RankBoard, type RankRow } from "@game/shared";
import type { Player, Viewer, World } from "./world.ts";

/** Lực chiến tính cả quân đang ở ngoài trại. */
export const powerOf = (player: Player): number =>
  campPower(player.state, [...player.units.values()].flatMap(({ army }) => (army ? [army.troops, army.wounded, ...(army.cargo ? [army.cargo.troops, army.cargo.wounded] : [])] : [])));

type Unranked = Omit<RankRow, "rank">;

/** Bảng đua lực chiến. Tính từ trạng thái đang có, nên không lưu gì thêm. */
export class Ranks {
  /** Những người từng được ban quản trị tặng quà. */
  readonly gifted = new Set<string>();
  private boards: Record<RankBoard, Unranked[]> = { nguoi: [], lien_minh: [] };
  private countedAt = -Infinity;
  private readonly world: World;

  constructor(world: World) {
    this.world = world;
  }

  async load(): Promise<void> {
    for (const { player_id } of await this.world.db.selectFrom("gifts").select("player_id").distinct().execute()) if (player_id) this.gifted.add(player_id);
  }

  show(viewer: Viewer, board: RankBoard, faction: Faction | null): void {
    this.count();
    const rows = this.boards[board].filter((r) => !faction || r.faction === faction).map((r, i) => ({ ...r, rank: i + 1 }));
    const me = board === "nguoi" ? viewer.playerId : this.world.alliances.of(viewer.playerId)?.id;
    viewer.send({ t: "ranks", board, faction, rows: rows.slice(0, RANKS.rows), mine: rows.find((r) => r.id === me) ?? null, total: rows.length });
  }

  private count(): void {
    const now = performance.now();
    if (now - this.countedAt < RANKS.seconds * 1_000) return;
    this.countedAt = now;
    // Bằng lực chiến thì xếp theo mã, để thứ tự không nhảy qua nhảy lại.
    const order = (a: Unranked, b: Unranked) => b.power - a.power || (a.id < b.id ? -1 : 1);
    const people = [...this.world.players.values()].map((player): Unranked => {
      const { id, name, faction } = player;
      return { id, name, tag: this.world.alliances.of(id)?.tag ?? null, faction, power: powerOf(player), size: mainLevel(player.state), gifted: this.gifted.has(id) };
    }).sort(order);
    const allies = new Map<string, Unranked>();
    for (const { id, power, gifted } of people) {
      const ally = this.world.alliances.of(id);
      if (!ally) continue;
      const row = allies.get(ally.id) ?? { id: ally.id, name: ally.name, tag: ally.tag, faction: ally.faction, power: 0, size: 0, gifted: false };
      // Người chơi đã xếp từ cao xuống thấp, nên những người đầu tiên là những người cao nhất.
      const counted = row.size < RANKS.allyTop;
      allies.set(ally.id, { ...row, size: row.size + 1, power: row.power + (counted ? power : 0), gifted: row.gifted || (counted && gifted) });
    }
    this.boards = { nguoi: people, lien_minh: [...allies.values()].sort(order) };
  }
}
