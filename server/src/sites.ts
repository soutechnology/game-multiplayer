import {
  BEASTS, FOG_CELL, homeFaction, RESOURCES, SITES, START_REVEAL, Tile, cellKey, walkableFrom,
  type Beast, type Resource, type Site,
} from "@game/shared";
import { hash, type Terrain } from "./terrain.ts";

/** Bãi tài nguyên hoặc bầy thú, kèm tình trạng hiện tại. */
export interface SiteState {
  /** Mã theo chỗ đang nằm, nên đổi khi mỏ mọc ở chỗ khác. */
  id: string; x: number; y: number; level: number;
  /** Chỗ gốc tính từ hạt giống, không đổi, là khóa trong cơ sở dữ liệu. */
  seed: { x: number; y: number };
  content: { kind: "node"; resource: Resource } | { kind: "beast"; beast: Beast };
  /** Bãi: số điểm còn lại. Bầy thú: 1 khi còn, 0 khi đã bị đánh bại. */
  points: number;
  max: number;
  backAt: number;
  /** Đạo quân đang làm việc ở đây. */
  holder: string | null;
}

/** Tỷ lệ bốn loại bãi theo loại đất, thứ tự như RESOURCES. */
const NODE_MIX: Partial<Record<number, readonly number[]>> = {
  [Tile.Shore]: [0.7, 0.2, 0.1, 0],
  [Tile.Grass]: [0.45, 0.3, 0.15, 0.1],
  [Tile.Forest]: [0.35, 0.5, 0.1, 0.05],
  [Tile.Stone]: [0.1, 0.1, 0.5, 0.3],
  [Tile.Sand]: [0.3, 0.2, 0.3, 0.2],
};

export const siteId = (x: number, y: number) => `${x},${y}`;

/** Mọi bãi và bầy thú ở vùng nhà. Chỗ gốc tính từ hạt giống, mỏ đã dời thì đọc thêm từ cơ sở dữ liệu. */
export class Sites {
  private readonly all = new Map<string, SiteState>();
  private readonly byCell = new Map<string, SiteState[]>();
  /** Những chỗ đang chờ mọc lại. */
  private readonly waiting = new Set<SiteState>();

  constructor(terrain: Terrain, seed: number, outerRadius: number) {
    const spaced = new Set<string>();
    for (let y = -outerRadius; y <= outerRadius; y++) {
      for (let x = -outerRadius; x <= outerRadius; x++) {
        const radius = Math.hypot(x, y);
        if (radius < SITES.homeRadius || radius > outerRadius) continue;
        const roll = hash(x, y, seed + 101);
        if (roll >= 1 / SITES.tilesPerNode + 1 / SITES.tilesPerBeast) continue;
        const spot = `${Math.floor(x / 4)},${Math.floor(y / 4)}`;
        if (spaced.has(spot) || !roomy(terrain, x, y)) continue;
        spaced.add(spot);
        // Nhân hai số ngẫu nhiên để chỗ cấp thấp nhiều hơn hẳn chỗ cấp cao.
        const rank = hash(x, y, seed + 102) * hash(x, y, seed + 103);
        const pick = hash(x, y, seed + 104);
        const isNode = roll < 1 / SITES.tilesPerNode;
        const level = 1 + Math.floor(rank * (isNode ? SITES.nodePoints.length : 15));
        const max = isNode ? SITES.nodePoints[level - 1]! : 1;
        this.add({
          id: siteId(x, y), x, y, seed: { x, y }, level, points: max, max, backAt: 0, holder: null,
          content: isNode ? { kind: "node", resource: pickResource(terrain.tile(x, y), pick) } : { kind: "beast", beast: BEASTS[Math.floor(pick * BEASTS.length)]! },
        });
      }
    }
  }

  private add(site: SiteState): void {
    this.all.set(site.id, site);
    const key = cellKey(Math.floor(site.x / FOG_CELL), Math.floor(site.y / FOG_CELL));
    const cell = this.byCell.get(key);
    if (cell) cell.push(site);
    else this.byCell.set(key, [site]);
  }

  get(id: string): SiteState | undefined { return this.all.get(id); }
  inCell(cx: number, cy: number): readonly SiteState[] { return this.byCell.get(cellKey(cx, cy)) ?? []; }

  near(x: number, y: number, radius: number): SiteState[] {
    const found: SiteState[] = [];
    for (let cy = Math.floor((y - radius) / FOG_CELL); cy <= Math.floor((y + radius) / FOG_CELL); cy++) {
      for (let cx = Math.floor((x - radius) / FOG_CELL); cx <= Math.floor((x + radius) / FOG_CELL); cx++) {
        found.push(...this.inCell(cx, cy).filter((s) => Math.hypot(s.x - x, s.y - y) <= radius));
      }
    }
    return found;
  }

  /** Dọn chỗ cho một trại mới, trả về những chỗ bị bỏ đi. */
  clearFor(x: number, y: number): SiteState[] {
    const gone = this.near(x, y, SITES.campClearing);
    for (const site of gone) this.remove(site);
    return gone;
  }

  private remove(site: SiteState): void {
    this.all.delete(site.id);
    this.waiting.delete(site);
    const key = cellKey(Math.floor(site.x / FOG_CELL), Math.floor(site.y / FOG_CELL));
    this.byCell.set(key, this.byCell.get(key)!.filter((s) => s !== site));
  }

  /** Dời các mỏ sang chỗ mới. Bỏ hết ra trước rồi mới đặt vào, vì mỏ này có thể tới đúng chỗ mỏ kia vừa rời. */
  move(moves: readonly { site: SiteState; x: number; y: number }[]): void {
    for (const { site } of moves) this.remove(site);
    for (const { site, x, y } of moves) this.add(Object.assign(site, { id: siteId(x, y), x, y }));
  }

  deplete(site: SiteState, points: number, backAt: number): void {
    site.points = points;
    site.backAt = backAt;
    this.waiting.add(site);
  }

  /** Những chỗ tới giờ đổi trạng thái mà không có ai đang ở đó. */
  due(now: number): SiteState[] {
    return [...this.waiting].filter((s) => s.backAt <= now && !s.holder);
  }

  refill(site: SiteState): void {
    this.waiting.delete(site);
    site.points = site.max;
  }

  /** Đủ chỗ cho một mỏ mới: đất liền, không sát mỏ hay bầy thú nào. */
  fits(terrain: Terrain, x: number, y: number): boolean {
    return roomy(terrain, x, y) && this.near(x, y, SITES.gap).length === 0;
  }

  /** Người mới cần có sẵn việc để làm quanh trại và đi bộ tới được trong phần đã mở mây: bầy thú cấp 1 và ba loại bãi thường dùng. */
  suitsNewcomer(x: number, y: number, terrain: Terrain): boolean {
    const near = this.near(x, y, 40);
    if (!this.enough(near)) return false;
    const reach = walkableFrom(x, y + 2, (tx, ty) => Math.hypot(tx - x, ty - y) < START_REVEAL - 2 && terrain.passable(tx, ty));
    return this.enough(near.filter((s) => reach.has(s.id)));
  }

  private enough(around: readonly SiteState[]): boolean {
    return around.some((s) => s.content.kind === "beast" && s.level === 1)
      && (["luong", "go", "da"] as const).every((r) => around.some((s) => s.content.kind === "node" && s.content.resource === r));
  }
}

export function publicSite({ id, x, y, level, content, points, max, holder }: SiteState): Site {
  const base = { id, x, y, level, busy: holder !== null };
  return content.kind === "node" ? { ...base, ...content, points, max } : { ...base, ...content };
}

function roomy(terrain: Terrain, x: number, y: number): boolean {
  for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if (!terrain.onMainland(x + dx, y + dy)) return false;
  return true;
}

function pickResource(tile: number, roll: number): Resource {
  const mix = NODE_MIX[tile] ?? NODE_MIX[Tile.Grass]!;
  let left = roll;
  return RESOURCES.find((_, i) => (left -= mix[i]!) < 0) ?? "luong";
}

/** Đất thuộc vùng nhà của phe nào, null nếu là các vành trong. */
export const landOwner = (x: number, y: number) => (Math.hypot(x, y) >= SITES.homeRadius ? homeFaction(x, y) : null);
