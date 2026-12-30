import {
  BEASTS, FACTIONS, FOG_CELL, MINE, RING, RINGS, ringAt, homeFaction, minePoints, RESOURCES, SITES, START_REVEAL, REGION, cellKey, regionAt, regionMaterial, walkableFrom, nearbyLevel, huntCentre, homeDepth, ALPHA, HOME_BEAST_MAX, RING_BEASTS, RING_TILES_PER_BEAST, RING_ALPHA_SHARE,
  type Beast, type Faction, type Good, type Ring, type Site, barrierAt, passAim, PASS
} from "@game/shared";
import { SEA, hash, type Terrain } from "./terrain.ts";

/** Phần riêng của mỏ lớn. Mỏ có số thứ tự cố định, lấy cạn thì mọc lại ở chỗ khác trong cùng vùng. */
export interface MineState {
  slot: number; ring: Ring; region: number;
  opensAt: number;
  /** Lần cuối có người lấy, null khi còn nguyên. */
  touchedAt: number | null;
  /** Lần cuối đã báo ra ngoài là mỏ đang ẩn, sắp mọc hay đã mọc. */
  told: Stage;
  /** Bãi trên Biển Sâu hoặc trong lạch, và thứ lấy được ở đó. region khi đó là lạch hay khúc vành nước thứ mấy. */
  sea?: "luong" | "xuong_ca";
}
type Stage = "hidden" | "soon" | "open";

/** Bãi tài nguyên, bầy thú, mỏ lớn hoặc phế tích, kèm tình trạng hiện tại. */
export interface SiteState {
  /** Mã theo chỗ đang nằm, nên đổi khi mỏ mọc ở chỗ khác. */
  id: string; x: number; y: number; level: number;
  /** Chỗ gốc tính từ hạt giống, không đổi, là khóa trong cơ sở dữ liệu của mỏ thường. */
  seed: { x: number; y: number };
  /** Cấp gốc của bầy thú và bãi ở vùng nhà, thứ được lớn theo trại đứng gần. */
  base?: number;
  alpha?: true;
  content: { kind: "node"; resource: Good } | { kind: "beast"; beast: Beast; /** Đám Cướp Đói, kèm mã của nó. */ band?: string } | { kind: "ruin"; name: string; faction: Faction; by: string; at: number } | { kind: "dock"; name: string; faction: Faction };
  /** Bãi: số điểm còn lại. Bầy thú: 1 khi còn, 0 khi đã bị đánh bại. */
  points: number;
  max: number;
  backAt: number;
  /** Những đạo đang làm việc ở đây, kèm số điểm mỗi đạo đã giữ phần. Chỗ thường chỉ nhận một đạo. */
  holders: Map<string, number>;
  mine: MineState | null;
  /** Bầy thú bị bỏ đánh giữa chừng: phần còn lại lúc đó. Chỉ nhớ trong bộ nhớ vì vài phút là lành. */
  hurt?: { left: number; at: number };
}

/** Số bãi ngoài nước ở mỗi khúc của vành nước và mỗi con lạch, trong đó bones bãi xương cá lớn, còn lại là bãi cá. */
const FISH = { day_can: { count: 12, bones: 4 }, bien_vien: { count: 10, bones: 2 } } as const;
/** Phần mỏ trên cạn là mỏ vật liệu của vùng. */
const MATERIAL_SHARE = { home: 0.05, war: 0.1 } as const;

/** Độ co theo chiều dọc khi đo hai chỗ có sát nhau không. */
const UPRIGHT = 0.8;
/** Các ô thử lần lượt khi ô gieo đã chật: chính nó, rồi ra dần tới 4 ô. */
const NUDGES: readonly (readonly [number, number])[] = Array.from({ length: 81 }, (_, i) => [(i % 9) - 4, Math.floor(i / 9) - 4] as const)
  .sort((a, b) => Math.hypot(...a) - Math.hypot(...b));

/** Số điểm chưa có đạo nào giữ phần. */
export const freePoints = (site: SiteState) => site.points - [...site.holders.values()].reduce((a, b) => a + b, 0);
export const slotsOf = ({ mine }: SiteState) => (mine ? RING[mine.ring].slots : 1);
/** Không còn chỗ cho đạo nào nữa. */
export const isFull = (site: SiteState) => site.holders.size >= slotsOf(site) || freePoints(site) <= 0;

export const siteId = (x: number, y: number) => `${x},${y}`;

/** Mọi bãi, bầy thú ở vùng nhà và mỏ lớn ở vùng giữa. Chỗ gốc tính từ hạt giống, mỏ đã dời thì đọc thêm từ cơ sở dữ liệu. */
export class Sites {
  private readonly all = new Map<string, SiteState>();
  private readonly byCell = new Map<string, SiteState[]>();
  /** Những chỗ đang chờ mọc lại. */
  private readonly waiting = new Set<SiteState>();
  private readonly mines = new Map<number, SiteState>();
  /** Giờ từng vành bắt đầu mở. Trước giờ đó mỏ trong vành chưa hiện ra. */
  ringOpensAt: Record<Ring, number> = { bien_vien: 0, day_can: 0, ron_nuoc: 0 };
  private readonly terrain: Terrain;
  private readonly seed: number;
  private readonly pace: number;

  constructor(terrain: Terrain, seed: number, outerRadius: number, pace: number) {
    this.terrain = terrain;
    this.seed = seed;
    this.pace = pace;
    // Bến đặt trước, để bãi và mỏ gieo sau tránh ra.
    for (const { x, y, faction, name } of terrain.docks) this.addFixed(x, y, { kind: "dock", name, faction });
    for (let y = -outerRadius; y <= outerRadius; y++) {
      for (let x = -outerRadius; x <= outerRadius; x++) {
        const radius = Math.hypot(x, y);
        if (radius < SITES.homeRadius || radius > outerRadius) continue;
        const roll = hash(x, y, seed + 101);
        if (roll >= 1 / SITES.tilesPerNode + 1 / SITES.tilesPerBeast) continue;
        // Ô gieo sát chỗ khác thì xích sang ô trống gần đó, để hình không đè lên nhau mà số bãi vẫn gần như cũ.
        const at = NUDGES.map(([dx, dy]) => [x + dx, y + dy] as const)
          .find(([px, py]) => Math.hypot(px, py) >= SITES.homeRadius && Math.hypot(px, py) <= outerRadius && roomy(terrain, px, py) && !this.crowded(px, py));
        if (!at) continue;
        // Nhân hai số ngẫu nhiên để chỗ cấp thấp nhiều hơn hẳn chỗ cấp cao.
        const rank = hash(x, y, seed + 102) * hash(x, y, seed + 103);
        const pick = hash(x, y, seed + 104);
        const isNode = roll < 1 / SITES.tilesPerNode;
        const alpha = !isNode && hash(x, y, seed + 109) < ALPHA.share;
        // Số mũ nhỏ dần về phía tâm đẩy cấp lên cao hơn.
        const rich = rank ** (1 - SITES.depthLevel * homeDepth(x, y));
        const level = Math.max(alpha ? ALPHA.level : 1, 1 + Math.floor(rich * (isNode ? SITES.nodePoints.length : HOME_BEAST_MAX)));
        const max = isNode ? SITES.nodePoints[level - 1]! : 1;
        this.add({
          id: siteId(...at), x: at[0], y: at[1], seed: { x: at[0], y: at[1] }, base: level, level, ...(alpha && { alpha }), points: max, max, backAt: 0, holders: new Map(), mine: null,
          content: isNode ? { kind: "node", resource: pickGood(x, y, pick, hash(x, y, seed + 106) < MATERIAL_SHARE.home) } : { kind: "beast", beast: BEASTS[Math.floor(pick * BEASTS.length)]! },
        });
      }
    }
    this.plantMines();
    this.plantFish();
    // Gieo sau mỏ, để mỏ và bãi cá đã lưu giữ nguyên chỗ.
    this.plantRingBeasts();
  }

  /** Bầy thú ở ba vành trong: cấp theo vành, không đổi theo trại. */
  private plantRingBeasts(): void {
    const reach = SITES.homeRadius;
    for (let y = -reach; y <= reach; y++) {
      for (let x = -reach; x <= reach; x++) {
        const ring = ringAt(x, y);
        if (!ring || hash(x, y, this.seed + 301) >= 1 / RING_TILES_PER_BEAST[ring]) continue;
        // Ô gieo sát mỏ thì xích sang ô trống gần đó, để mỏ dày không nuốt mất bầy.
        const at = NUDGES.map(([dx, dy]) => [x + dx, y + dy] as const)
          .find(([px, py]) => ringAt(px, py) === ring && roomy(this.terrain, px, py) && !this.crowded(px, py));
        if (!at) continue;
        const [low, high] = RING_BEASTS[ring];
        // Mọi cấp của vành ra đều nhau, để đi một đoạn là gặp đủ cỡ.
        const level = low + Math.floor(hash(x, y, this.seed + 302) * (high - low + 1));
        const alpha = hash(x, y, this.seed + 303) < RING_ALPHA_SHARE;
        const beast = BEASTS[Math.floor(hash(x, y, this.seed + 304) * BEASTS.length)]!;
        this.add({ id: siteId(...at), x: at[0], y: at[1], seed: { x: at[0], y: at[1] }, base: level, level, ...(alpha && { alpha }), points: 1, max: 1, backAt: 0, holders: new Map(), mine: null, content: { kind: "beast", beast } });
      }
    }
  }

  /** Vành của một bầy thú vòng trong, null với mọi chỗ khác. */
  private beastRing = ({ content, mine, x, y }: SiteState): Ring | null => (content.kind === "beast" && !content.band && !mine ? ringAt(x, y) : null);
  /** Những vành đã báo là có bầy thú. */
  private readonly beastsShown = new Set<Ring>();

  /**
   * Đổi cấp các chỗ ở vùng nhà theo trại đứng gần nhất, trả về những chỗ vừa đổi.
   * Chỗ đang có đạo quân hoặc đã lấy dở thì giữ nguyên tới khi đầy lại.
   */
  adapt(campAt: (x: number, y: number) => { scale: number; best: number }, only: Iterable<SiteState> = this.all.values()): SiteState[] {
    const changed: SiteState[] = [];
    for (const site of only) {
      const { base, content, seed, alpha } = site;
      if (base === undefined || this.beastRing(site) || (content.kind !== "beast" && content.kind !== "node") || site.holders.size || site.points < site.max) continue;
      const { scale, best } = campAt(site.x, site.y);
      const level = alpha ? Math.min(HOME_BEAST_MAX, Math.max(base, huntCentre(scale, best) + ALPHA.above))
        : nearbyLevel(content.kind, base, scale, best, hash(seed.x, seed.y, this.seed + 107), hash(seed.x, seed.y, this.seed + 108));
      if (level === site.level) continue;
      site.level = level;
      if (content.kind === "node") site.points = site.max = SITES.nodePoints[level - 1]!;
      changed.push(site);
    }
    return changed;
  }

  // ---------------------------------------------------------------- Mỏ lớn

  private plantMines(): void {
    let slot = 0;
    for (const ring of RINGS) {
      for (let region = 0; region < RING[ring].regions; region++) {
        for (let i = 0; i < RING[ring].mines; i++, slot++) {
          // Thử vài chỗ, vướng nước hay sát mỏ khác hết thì vùng này ít đi một mỏ.
          for (let attempt = 0; attempt < 12; attempt++) {
            const [x, y] = this.spotIn(ring, region, hash(slot, attempt, this.seed + 201), hash(slot, attempt, this.seed + 202));
            if (ringAt(x, y) !== ring || !roomy(this.terrain, x, y) || this.crowded(x, y)) continue;
            this.addMine({ slot, ring, region, opensAt: 0, touchedAt: null, told: "hidden" }, x, y);
            break;
          }
        }
      }
    }
  }

  /** Bãi cá nối tiếp số thứ tự của mỏ trên cạn, nên mỏ đã lưu từ trước giữ nguyên số. */
  private plantFish(): void {
    let slot = RINGS.reduce((n, ring) => n + RING[ring].regions * RING[ring].mines, 0);
    for (const ring of ["day_can", "bien_vien"] as const) {
      for (let region = 0; region < FACTIONS.length; region++) {
        for (let i = 0; i < FISH[ring].count; i++, slot++) {
          for (let attempt = 0; attempt < 30; attempt++) {
            const [x, y] = this.seaSpot(ring, region, hash(slot, attempt, this.seed + 201), hash(slot, attempt, this.seed + 202));
            if (!this.openSea(x, y) || this.near(x, y, 6).length) continue;
            this.addMine({ slot, ring, region, opensAt: 0, touchedAt: null, told: "hidden", sea: i < FISH[ring].bones ? "xuong_ca" : "luong" }, x, y);
            break;
          }
        }
      }
    }
  }

  /** Bãi cá của đáy cạn nằm trên vành Biển Sâu, của biên viễn nằm trong lạch. */
  private seaSpot(ring: Ring, region: number, u: number, v: number): [number, number] {
    const [from, to] = ring === "day_can" ? SEA.ring : [300, SEA.channel.to];
    const radius = from + u * (to - from);
    // Lạch hẹp nên chỉ rải quanh hướng giữa của phe, còn vành nước thì rải cả khúc.
    const spread = ring === "day_can" ? 1 : 0.12;
    const angle = ((region + 0.5 + (v - 0.5) * spread) / FACTIONS.length - 1.25) * 2 * Math.PI;
    return [Math.floor(Math.cos(angle) * radius), Math.floor(Math.sin(angle) * radius)];
  }
  private openSea(x: number, y: number): boolean {
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if (!this.terrain.onSea(x + dx, y + dy) || this.terrain.passable(x + dx, y + dy)) return false;
    return true;
  }
  /** Chỗ này còn đặt được mỏ loại này không: mỏ trên cạn cần đất, bãi cá cần nước. */
  private suits = (mine: MineState, x: number, y: number) => (mine.sea ? this.openSea(x, y) : roomy(this.terrain, x, y));

  /** Đổi hai số ngẫu nhiên thành một ô trong một vùng của vành. Làm tròn xuống ô có thể đẩy chỗ sát mép sang vành kế bên, nên nơi gọi phải xét lại vành. */
  private spotIn(ring: Ring, region: number, u: number, v: number): [number, number] {
    const { outer, regions } = RING[ring];
    const inner = RING[RINGS[RINGS.indexOf(ring) + 1]!]?.outer ?? 0;
    const radius = Math.sqrt(inner ** 2 + u * (outer ** 2 - inner ** 2));
    const angle = ((region + v) / regions) * 2 * Math.PI;
    return [Math.floor(Math.cos(angle) * radius), Math.floor(Math.sin(angle) * radius)];
  }

  /** Cấp và loại tài nguyên tính từ chỗ mọc, nên chỉ cần nhớ chỗ. */
  private addMine(mine: MineState, x: number, y: number, points?: number): SiteState {
    const level = this.mineLevel(mine.ring, x, y);
    const max = minePoints(mine.ring, level);
    const site: SiteState = {
      id: siteId(x, y), x, y, seed: { x, y }, level, points: points ?? max, max, backAt: 0, holders: new Map(), mine,
      content: { kind: "node", resource: mine.sea ?? pickGood(x, y, hash(x, y, this.seed + 205), hash(x, y, this.seed + 206) < MATERIAL_SHARE.war) },
    };
    this.add(site);
    this.mines.set(mine.slot, site);
    return site;
  }

  /** Đặt lại những mỏ đã đổi, theo dữ liệu đã lưu. Bỏ hết chỗ cũ trước rồi mới đặt, vì mỏ này có thể mọc vào chỗ cũ của mỏ kia. */
  restoreMines(rows: readonly { slot: number; x: number; y: number; points: number; opensAt: number; touchedAt: number | null }[]): void {
    // Mỏ lưu từ bản chưa có biển mà nay nằm dưới nước thì dùng lại chỗ gốc.
    const known = rows.flatMap((row) => { const site = this.mines.get(row.slot); return site && this.suits(site.mine!, row.x, row.y) ? [{ row, site }] : []; });
    for (const { site } of known) this.remove(site);
    for (const { row, site } of known) this.addMine({ ...site.mine!, opensAt: row.opensAt, touchedAt: row.touchedAt }, row.x, row.y, row.points);
  }

  /** Giờ mỏ này lấy được, null khi đã lấy được rồi. */
  opensAt({ mine }: SiteState, now: number): number | null {
    const at = mine ? Math.max(mine.opensAt, this.ringOpensAt[mine.ring]) : 0;
    return at > now ? at : null;
  }

  private stage(site: SiteState, now: number): Stage {
    const at = this.opensAt(site, now);
    if (site.points <= 0) return "hidden";
    if (at === null) return "open";
    return now >= at - (RING[site.mine!.ring].noticeMinutes * 60_000) / this.pace ? "soon" : "hidden";
  }

  /** Người chơi được biết chỗ này: còn đồ để lấy, và mỏ lớn thì đã mọc hoặc sắp mọc. */
  isShown = (site: SiteState, now: number) => {
    if (site.mine) return this.stage(site, now) !== "hidden";
    const ring = this.beastRing(site);
    return site.points > 0 && (!ring || this.ringOpensAt[ring] <= now);
  };

  /** Những mỏ vừa hiện ra, vừa mọc hoặc vừa cạn mà chưa báo. */
  changedMines(now: number): SiteState[] {
    const mines = [...this.mines.values()].filter((site) => {
      const stage = this.stage(site, now);
      return stage !== site.mine!.told && ((site.mine!.told = stage), true);
    });
    // Vành vừa mở hay vừa đóng lại thì báo cả bầy thú trong vành.
    const flipped = new Set(RINGS.filter((ring) => (this.ringOpensAt[ring] <= now) !== this.beastsShown.has(ring)));
    for (const ring of flipped) if (!this.beastsShown.delete(ring)) this.beastsShown.add(ring);
    return flipped.size ? [...mines, ...[...this.all.values()].filter((s) => { const ring = this.beastRing(s); return ring !== null && flipped.has(ring); })] : mines;
  }

  /** Mỏ đã cạn, hoặc lấy dở rồi bỏ đó quá lâu. */
  spentMines(now: number): SiteState[] {
    return [...this.mines.values()].filter(({ points, holders, mine }) =>
      holders.size === 0 && (points <= 0 || (mine!.touchedAt !== null && mine!.touchedAt + (MINE.idleHours * 3_600_000) / this.pace <= now)));
  }

  /** Chỗ mọc mới trong cùng vùng. `ok` là điều kiện riêng của thế giới, như không sát trại; `better` là điều kiện nên có. */
  nextSpot(mine: MineState, ok: (x: number, y: number) => boolean, better: (x: number, y: number) => boolean): [number, number] | null {
    const { ring, region } = mine;
    let spare: [number, number] | null = null;
    for (let attempt = 0; attempt < 200; attempt++) {
      const [x, y] = mine.sea ? this.seaSpot(ring, region, Math.random(), Math.random()) : this.spotIn(ring, region, Math.random(), Math.random());
      // Bãi cá nằm theo biển nên không xét vành.
      if (!mine.sea && ringAt(x, y) !== ring) continue;
      if (!this.suits(mine, x, y) || this.near(x, y, 4).length || !ok(x, y)) continue;
      if (better(x, y)) return [x, y];
      spare ??= [x, y];
    }
    return spare;
  }

  /** Số điểm của mỏ này khi mọc ở chỗ đó. */
  fullPoints = ({ ring }: MineState, x: number, y: number) => minePoints(ring, this.mineLevel(ring, x, y));
  private mineLevel = (ring: Ring, x: number, y: number) =>
    1 + Math.floor(hash(x, y, this.seed + 203) * hash(x, y, this.seed + 204) ** (ring === "bien_vien" ? 1 : 0.4) * 5);

  moveMine(site: SiteState, x: number, y: number, opensAt: number): SiteState {
    this.remove(site);
    return this.addMine({ ...site.mine!, opensAt, touchedAt: null, told: "hidden" }, x, y);
  }

  addRuin = (x: number, y: number, content: Extract<SiteState["content"], { kind: "ruin" }>) => this.addFixed(x, y, content);

  /** Đám Cướp Đói đánh như một bầy thú, nhưng chỉ có một lần. */
  addBandits(band: string, x: number, y: number, level: number): SiteState {
    return Object.assign(this.addFixed(x, y, { kind: "beast", beast: "quan_reu", band }), { level });
  }

  /** Công trình đứng yên: phế tích và bến. */
  private addFixed(x: number, y: number, content: SiteState["content"]): SiteState {
    const site: SiteState = { id: siteId(x, y), x, y, seed: { x, y }, level: 1, points: 1, max: 1, backAt: 0, holders: new Map(), mine: null, content };
    this.add(site);
    return site;
  }

  // ---------------------------------------------------------------- Tra cứu

  private add(site: SiteState): void {
    this.all.set(site.id, site);
    const key = cellKey(Math.floor(site.x / FOG_CELL), Math.floor(site.y / FOG_CELL));
    const cell = this.byCell.get(key);
    if (cell) cell.push(site);
    else this.byCell.set(key, [site]);
  }

  get(id: string): SiteState | undefined { return this.all.get(id); }
  inCell(cx: number, cy: number): readonly SiteState[] { return this.byCell.get(cellKey(cx, cy)) ?? []; }

  /**
   * Chỗ đúng cấp, còn trống và hợp điều kiện, gần điểm này nhất: bãi tài nguyên loại good, hoặc bầy thú khi không có good.
   * Bãi ngoài nước phải đi thuyền nên chỉ tính khi tìm xương cá, thứ không có trên cạn.
   */
  nearest(x: number, y: number, level: number, good: Good | undefined, ok: (site: SiteState) => boolean): SiteState | undefined {
    let best: SiteState | undefined;
    let least = Infinity;
    for (const site of this.all.values()) {
      const { content } = site;
      const wanted = good ? content.kind === "node" && content.resource === good && (!site.mine?.sea || good === "xuong_ca") : content.kind === "beast";
      if (!wanted || site.alpha || site.level !== level || site.points <= 0 || isFull(site)) continue;
      const away = Math.hypot(site.x - x, site.y - y);
      if (away < least && ok(site)) [best, least] = [site, away];
    }
    return best;
  }

  /**
   * Đặt thêm ở ô này thì hình có đè lên chỗ đang có không. Hình cao hơn bề rộng ô nên theo chiều dọc phải cách xa hơn.
   * except: chỗ không tính, là chính nó.
   */
  crowded(x: number, y: number, except?: SiteState): boolean {
    return this.near(x, y, SITES.gap / UPRIGHT).some((s) => s !== except && Math.hypot(s.x - x, (s.y - y) * UPRIGHT) < SITES.gap);
  }

  near(x: number, y: number, radius: number): SiteState[] {
    const found: SiteState[] = [];
    for (let cy = Math.floor((y - radius) / FOG_CELL); cy <= Math.floor((y + radius) / FOG_CELL); cy++) {
      for (let cx = Math.floor((x - radius) / FOG_CELL); cx <= Math.floor((x + radius) / FOG_CELL); cx++) {
        found.push(...this.inCell(cx, cy).filter((s) => Math.hypot(s.x - x, s.y - y) <= radius));
      }
    }
    return found;
  }

  remove(site: SiteState): void {
    this.all.delete(site.id);
    this.waiting.delete(site);
    const key = cellKey(Math.floor(site.x / FOG_CELL), Math.floor(site.y / FOG_CELL));
    this.byCell.set(key, this.byCell.get(key)!.filter((s) => s !== site));
  }

  /** Dọn chỗ cho một trại mới, trả về những chỗ bị bỏ đi. Mỏ lớn, phế tích và bến không dọn được, nên trại không được đặt sát chúng. */
  clearFor(x: number, y: number): SiteState[] {
    const gone = this.near(x, y, SITES.campClearing).filter((s) => !s.mine && s.content.kind !== "ruin" && s.content.kind !== "dock");
    for (const site of gone) this.remove(site);
    return gone;
  }

  /** Dời các mỏ sang chỗ mới. Bỏ hết ra trước rồi mới đặt vào, vì mỏ này có thể tới đúng chỗ mỏ kia vừa rời. */
  move(moves: readonly { site: SiteState; x: number; y: number }[]): void {
    for (const { site } of moves) this.remove(site);
    for (const { site, x, y } of moves) this.add(Object.assign(site, { id: siteId(x, y), x, y }));
    // Chỗ mới lưu từ trước có thể sát một chỗ gieo sẵn: bỏ chỗ gieo sẵn đó.
    const moved = new Set(moves.map((m) => m.site));
    for (const { site } of moves) {
      for (const other of this.near(site.x, site.y, SITES.gap / UPRIGHT)) {
        if (other.base !== undefined && !moved.has(other) && !other.holders.size && Math.hypot(other.x - site.x, (other.y - site.y) * UPRIGHT) < SITES.gap) this.remove(other);
      }
    }
  }

  /** Lấy bớt một phần. Mỏ lớn có nhiều đội cùng lấy nên trừ dần thay vì ghi đè. */
  take(site: SiteState, points: number, backAt: number, now: number): void {
    site.points = Math.max(0, site.points - points);
    if (site.mine) {
      site.mine.touchedAt = now;
      return;
    }
    this.wait(site, backAt);
  }

  deplete(site: SiteState, points: number, backAt: number): void {
    site.points = points;
    this.wait(site, backAt);
  }

  private wait(site: SiteState, backAt: number): void {
    site.backAt = backAt;
    this.waiting.add(site);
  }

  /** Những chỗ tới giờ đổi trạng thái mà không có ai đang ở đó. */
  due(now: number): SiteState[] {
    return [...this.waiting].filter((s) => s.backAt <= now && s.holders.size === 0);
  }

  refill(site: SiteState): void {
    this.waiting.delete(site);
    site.points = site.max;
  }

  /** Đủ chỗ cho một mỏ mới: đất liền, không sát mỏ hay bầy thú nào. */
  fits(terrain: Terrain, x: number, y: number): boolean {
    return roomy(terrain, x, y) && !this.crowded(x, y);
  }

  /** Người mới cần có sẵn việc để làm quanh trại và đi bộ tới được trong phần đã mở mây: bầy thú cấp 1 và ba loại bãi thường dùng. */
  suitsNewcomer(x: number, y: number, terrain: Terrain): boolean {
    const near = this.near(x, y, 40);
    if (!this.enough(near)) return false;
    const reach = walkableFrom(x, y + 2, (tx, ty) => Math.hypot(tx - x, ty - y) < START_REVEAL - 2 && terrain.passable(tx, ty));
    return this.enough(near.filter((s) => reach.has(s.id)));
  }

  private enough(around: readonly SiteState[]): boolean {
    return around.some((s) => s.content.kind === "beast" && (s.base ?? s.level) === 1)
      && (["luong", "go", "da"] as const).every((r) => around.some((s) => s.content.kind === "node" && s.content.resource === r));
  }
}

/** opensAt: giờ mỏ mọc xong, null khi lấy được rồi. */
export function publicSite(site: SiteState, opensAt: number | null): Site {
  const { id, x, y, level, content, points, max, holders, mine } = site;
  const base = { id, x, y, level, busy: isFull(site) };
  if (content.kind === "beast") return { ...base, kind: "beast", beast: content.beast, ...(content.band && { bandit: true as const }), ...(site.alpha && { alpha: true as const }) };
  if (content.kind !== "node") return { ...base, ...content };
  return { ...base, ...content, points, max, ...(mine && { mine: { teams: holders.size, slots: slotsOf(site), opensAt, ...(mine.sea && { sea: true as const }) } }) };
}

const GATES = FACTIONS.flatMap((faction) => RINGS.map((ring) => passAim(faction, ring)));

function roomy(terrain: Terrain, x: number, y: number): boolean {
  if (barrierAt(x, y)) return false;
  // Chừa đất quanh pháo đài giữ ải, để bãi và bầy thú không mọc đè lên.
  if (GATES.some(([gx, gy]) => Math.hypot(x - gx, y - gy) < PASS.clearing)) return false;
  for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if (!terrain.onMainland(x + dx, y + dy)) return false;
  return true;
}

/** Thứ lấy được ở một mỏ trên cạn, theo vùng. Vùng không có vật liệu thì vẫn ra mỏ thường. */
function pickGood(x: number, y: number, roll: number, rare: boolean): Good {
  const region = regionAt(x, y);
  const material = rare ? regionMaterial(region) : null;
  let left = roll * 100;
  return material ?? RESOURCES.find((_, i) => (left -= REGION[region].mix[i]!) < 0) ?? "luong";
}

/** Đất thuộc vùng nhà của phe nào, null nếu là các vành trong. */
export const landOwner = (x: number, y: number) => (Math.hypot(x, y) >= SITES.homeRadius ? homeFaction(x, y) : null);
