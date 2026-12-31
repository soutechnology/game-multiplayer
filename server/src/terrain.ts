import { BARRIER, PASS, FACTIONS, RING, RINGS, homeFaction, passAim, isPassable, isSailable, ringAt, Tile, type Faction, type Ring } from "@game/shared";

export interface Land {
  id: number;
  seed: number;
  innerRadius: number;
  outerRadius: number;
}

/** Đủ chỗ cho lục địa sau bốn đợt mở đất (bán kính 959) và phần biển bao quanh. */
const HALF = 1024;
const SIZE = HALF * 2;

export function hash(x: number, y: number, seed: number): number {
  let h = Math.imul(x, 0x27d4eb2d) ^ Math.imul(y, 0x165667b1) ^ Math.imul(seed, 0x9e3779b1);
  h = Math.imul(h ^ (h >>> 15), 0x85ebca6b);
  h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35);
  return ((h ^ (h >>> 16)) >>> 0) / 2 ** 32;
}

function noise(x: number, y: number, seed: number): number {
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const fx = x - ix;
  const fy = y - iy;
  const u = fx * fx * (3 - 2 * fx);
  const v = fy * fy * (3 - 2 * fy);
  const top = hash(ix, iy, seed) * (1 - u) + hash(ix + 1, iy, seed) * u;
  const bottom = hash(ix, iy + 1, seed) * (1 - u) + hash(ix + 1, iy + 1, seed) * u;
  return top * (1 - v) + bottom * v;
}

function fbm(x: number, y: number, seed: number): number {
  return (noise(x, y, seed) * 4 + noise(x * 2.1, y * 2.1, seed + 1) * 2 + noise(x * 4.3, y * 4.3, seed + 2)) / 7;
}

const HOME_GROUND: Record<Faction, (wet: number) => number> = {
  lam_uoc: (n) => (n > 0.45 ? Tile.Forest : Tile.Grass),
  thach_tran: (n) => (n > 0.5 ? Tile.Stone : n > 0.32 ? Tile.Grass : Tile.Forest),
  hai_dang: (n) => (n > 0.62 ? Tile.Forest : n > 0.36 ? Tile.Grass : Tile.Shore),
  ky_nguyen: (n) => (n > 0.68 ? Tile.Forest : Tile.Grass),
  sa_lu: (n) => (n > 0.66 ? Tile.Grass : n > 0.28 ? Tile.Sand : Tile.Stone),
};

/** Ngay ngoài Vực Độc chừng này ô không mọc núi: núi chạm vực là bít hẳn hành lang, quân phải vòng rất xa. */
const BESIDE_CHASM = 16;
/** Dãy núi chỉ chặn ở chỗ nhiễu vượt ngưỡng này, còn lại là đèo. Càng cao càng nhiều đèo. */
const PEAKS = 0.55;
const besideChasm = (radius: number) => RINGS.some((ring) => radius > PASS.radius[ring] && radius < PASS.radius[ring] + BESIDE_CHASM);

function tileOf(x: number, y: number, land: Land): number {
  const radius = Math.hypot(x, y);
  // Bờ biển lấy từ nhiễu tự sinh, không dựa vào bản đồ có thật nào.
  const coast = land.outerRadius * (0.93 + 0.14 * fbm(x / 130, y / 130, land.seed));
  if (radius > coast) return Tile.Water;
  if (radius > coast - 5 - 5 * noise(x / 17, y / 17, land.seed + 7)) return Tile.Shore;
  const lake = fbm(x / 60, y / 60, land.seed + 20);
  if (lake < 0.215) return Tile.Water;
  if (lake < 0.24) return Tile.Shore;
  const ridge = Math.abs(fbm(x / 95, y / 95, land.seed + 40) - 0.5);
  if (ridge < 0.018 && noise(x / 26, y / 26, land.seed + 50) > PEAKS && !besideChasm(radius)) return Tile.Mountain;
  if (ridge < 0.026) return Tile.Stone;

  const wobble = radius + 50 * (fbm(x / 40, y / 40, land.seed + 60) - 0.5);
  const wet = fbm(x / 34, y / 34, land.seed + 70);
  if (wobble < 120) return Tile.Basin;
  if (wobble < 295) return wet > 0.55 ? Tile.Basin : Tile.Drained;
  if (wobble < 470) return wet > 0.62 ? Tile.Forest : wet > 0.35 ? Tile.Frontier : Tile.Drained;
  return HOME_GROUND[homeFaction(x + 40 * (wet - 0.5), y)](wet);
}

/**
 * Biển Sâu là một vành nước quanh Rốn Nước, và mỗi phe có một con lạch chạy từ đó ra tới sát vùng nhà của mình.
 * ring: hai bán kính của vành nước. channel: lạch dài từ đâu tới đâu, nửa bề rộng, và uốn lượn bao nhiêu ô.
 * ringBridges, channelBridges: cầu cho quân bộ, tính bằng khoảng cách tới tâm. dock: bến nằm cách tâm chừng này, ở cả hai bờ lạch.
 */
export const SEA = {
  ring: [120, 170], channel: { from: 160, to: 445, half: 10, sway: 12 }, channelBridges: [232, 380], bridgeHalf: 2, dock: 430,
} as const;
const DOCK_NAME: Record<Faction, readonly [string, string]> = {
  lam_uoc: ["Bến Rễ Mắm", "Bến Lá Dừa"], thach_tran: ["Bến Đá Kê", "Bến Vách Xám"], hai_dang: ["Bến Đèn Đôi", "Bến Mái Chèo"],
  ky_nguyen: ["Bến Cỏ Lau", "Bến Vó Ướt"], sa_lu: ["Bến Cát Vàng", "Bến Muối Trắng"],
};
/** Bến Thuyền chung của một phe. berth: ô nước để thuyền đậu. */
export interface Dock { x: number; y: number; faction: Faction; name: string; berth: readonly [number, number] }

/** Hướng từ tâm ra giữa vùng nhà của phe thứ i, và hướng ranh giới bên trái của nó. */
const directionOf = (i: number, share: number) => ((i + share) / FACTIONS.length - 1.25) * 2 * Math.PI;

export class Terrain {
  readonly docks: Dock[] = [];
  /** Mép ngoài của mọi vùng đất đã mở, kể cả phần biển ven bờ. */
  readonly radius: number;
  /** Những ô nước thông với bến, thuyền tới được. */
  private readonly sea = new Uint8Array(SIZE * SIZE);
  private readonly tiles = new Uint8Array(SIZE * SIZE);
  /** Địa hình lúc biển đã rút hết, để vành nào lộ ra thì lấy lại đất ở đây. */
  private readonly dry: Uint8Array;
  private readonly component = new Uint16Array(SIZE * SIZE);
  private mainland = 0;

  constructor(lands: readonly Land[]) {
    const inOrder = [...lands].sort((a, b) => a.id - b.id);
    this.radius = Math.max(0, ...lands.map((l) => l.outerRadius));
    for (const land of inOrder) this.fill(land);
    if (inOrder[0]) this.carveSea(inOrder[0].seed);
    if (inOrder[0]) this.carveDoors();
    this.labelComponents();
    this.dry = this.tiles.slice();
  }

  /** Cho nước phủ lên những vành này, các chỗ khác trở lại như lúc biển đã rút. */
  drown(rings: readonly Ring[]): void {
    const r = RING.day_can.outer;
    for (let y = -r; y <= r; y++) {
      for (let x = -r; x <= r; x++) {
        const ring = ringAt(x, y);
        const i = this.index(x, y);
        this.tiles[i] = ring && rings.includes(ring) ? Tile.Water : this.dry[i]!;
      }
    }
    this.sea.fill(0);
    this.component.fill(0);
    this.floodSea((SEA.ring[0] + SEA.ring[1]) / 2);
    this.labelComponents();
  }

  private index(x: number, y: number): number {
    return (y + HALF) * SIZE + (x + HALF);
  }

  private inside(x: number, y: number): boolean {
    return x >= -HALF && y >= -HALF && x < HALF && y < HALF;
  }

  private fill(land: Land): void {
    const r = Math.min(HALF - 1, Math.ceil(land.outerRadius));
    for (let y = -r; y <= r; y++) {
      for (let x = -r; x <= r; x++) {
        const radius = Math.hypot(x, y);
        if (radius < land.innerRadius || radius > land.outerRadius) continue;
        this.tiles[this.index(x, y)] = tileOf(x, y, land);
      }
    }
  }

  private set(x: number, y: number, tile: number): void {
    if (this.inside(x, y)) this.tiles[this.index(x, y)] = tile;
  }

  /** Dọn lối đi xuyên tâm qua cửa của mọi ải, để núi hay hồ không bịt mất đường duy nhất qua vực. */
  private carveDoors(): void {
    // Dọn địa hình xa hơn bề rộng cửa vực, để đường tới ải không bị núi hay hồ bịt.
    const reach = BARRIER.half + 9;
    for (const faction of FACTIONS) {
      for (const ring of RINGS) {
        const [gx, gy] = passAim(faction, ring);
        const length = Math.hypot(gx, gy);
        const [cos, sin] = [gx / length, gy / length];
        for (let along = -reach; along <= reach; along++) {
          for (let off = -3; off <= 3; off++) {
            const x = Math.round(gx + along * cos - off * sin);
            const y = Math.round(gy + along * sin + off * cos);
            const tile = this.tile(x, y);
            if (!isPassable(tile)) this.set(x, y, tile === Tile.Water ? Tile.Shore : Tile.Stone);
          }
        }
      }
    }
  }

  /** Đào biển, bắc cầu và dựng bến. Mọi thứ tính từ hạt giống nên lần nào khởi động cũng ra như nhau. */
  private carveSea(seed: number): void {
    const { ring, channel, channelBridges, bridgeHalf, dock } = SEA;
    const [inner, outer] = ring;
    const reach = channel.to + 40;
    const lanes = FACTIONS.map((_, i) => {
      const angle = directionOf(i, 0.5);
      return { cos: Math.cos(angle), sin: Math.sin(angle), phase: hash(i, 1, seed + 301) * 2 * Math.PI };
    });
    /** Vị trí một ô so với con lạch: cách tâm bao xa dọc theo lạch, và lệch bao nhiêu khỏi giữa dòng. */
    const onLane = ({ cos, sin, phase }: (typeof lanes)[number], x: number, y: number) => {
      const along = x * cos + y * sin;
      return { along, off: y * cos - x * sin - this.sway(along, phase) };
    };
    const tileAt = ({ cos, sin, phase }: (typeof lanes)[number], along: number, off: number): [number, number] => {
      const across = off + this.sway(along, phase);
      // Cộng 0 để -0 thành 0, vì qua mạng thì -0 cũng thành 0.
      return [Math.round(along * cos - across * sin) + 0, Math.round(along * sin + across * cos) + 0];
    };
    const { half } = channel;
    const spokes = FACTIONS.map((_, i) => ({ cos: Math.cos(directionOf(i, 0)), sin: Math.sin(directionOf(i, 0)) }));

    for (let y = -reach; y <= reach; y++) {
      for (let x = -reach; x <= reach; x++) {
        const radius = Math.hypot(x, y);
        if (radius > reach || radius < inner - 20) continue;
        const rough = 5 * (noise(x / 14, y / 14, seed + 302) - 0.5);
        // Số ô còn cách mép nước, âm là đang ở dưới nước.
        let shore = Math.abs(radius - (inner + outer) / 2) - (outer - inner) / 2 + rough;
        let bridge = false;
        let pad = false;
        for (const { cos, sin } of spokes) {
          const along = x * cos + y * sin;
          const off = Math.abs(y * cos - x * sin);
          if (along < inner - 14 || along > outer + 14) continue;
          bridge ||= off <= bridgeHalf;
          pad ||= off <= bridgeHalf + 2;
        }
        for (const lane of lanes) {
          const { along, off } = onLane(lane, x, y);
          if (along < channel.from) continue;
          const side = Math.abs(off);
          const past = Math.max(0, along - (channel.to - half));
          shore = Math.min(shore, Math.hypot(side, past) - half + rough / 2);
          if (side > half + 14) continue;
          for (const at of channelBridges) {
            bridge ||= Math.abs(along - at) <= bridgeHalf;
            pad ||= Math.abs(along - at) <= bridgeHalf + 2;
          }
          pad ||= Math.abs(along - dock) <= 5 && side > half;
        }
        if (shore <= 0) this.set(x, y, bridge ? Tile.Bridge : Tile.Water);
        else if (shore <= 3 || (pad && !isPassable(this.tile(x, y)))) this.set(x, y, Tile.Shore);
      }
    }

    this.floodSea((inner + outer) / 2);
    for (const [i, faction] of FACTIONS.entries()) {
      for (const [side, name] of DOCK_NAME[faction].entries()) {
        // Đi từ giữa dòng ra bờ: ô nước cuối cùng là chỗ thuyền đậu, qua dải đất hai ô là bến.
        let berth: [number, number] | null = null;
        for (let off = 0; off < half + 12; off++) {
          const [x, y] = tileAt(lanes[i]!, dock, side ? off : -off);
          if (this.onSea(x, y)) berth = [x, y];
          else if (berth && Math.hypot(x - berth[0], y - berth[1]) >= 2.5) {
            this.docks.push({ x, y, faction, name, berth });
            break;
          }
        }
      }
    }
  }

  private sway = (along: number, phase: number) => SEA.channel.sway * Math.sin(along / 45 + phase) * Math.min(1, Math.max(0, along - SEA.channel.from) / 60);

  /** Loang từ Biển Sâu ra mọi ô nước thông với nó. */
  private floodSea(radius: number): void {
    const angle = directionOf(0, 0.25);
    const stack = [this.index(Math.round(Math.cos(angle) * radius), Math.round(Math.sin(angle) * radius))];
    this.sea[stack[0]!] = 1;
    while (stack.length) {
      const i = stack.pop()!;
      for (const j of [i - 1, i + 1, i - SIZE, i + SIZE]) {
        if (j < 0 || j >= this.tiles.length || this.sea[j] || !isSailable(this.tiles[j]!)) continue;
        this.sea[j] = 1;
        stack.push(j);
      }
    }
  }

  /** Đánh dấu các mảng đất đi bộ thông nhau, để không đặt trại lên đảo hay thung lũng kín. */
  private labelComponents(): void {
    const stack = new Int32Array(SIZE * SIZE);
    let label = 0;
    let biggest = 0;
    for (let start = 0; start < this.tiles.length; start++) {
      if (this.component[start] || !isPassable(this.tiles[start]!)) continue;
      label = Math.min(label + 1, 65_535);
      let top = 0;
      let size = 0;
      stack[top++] = start;
      this.component[start] = label;
      while (top) {
        const i = stack[--top]!;
        size++;
        for (const j of [i - 1, i + 1, i - SIZE, i + SIZE]) {
          if (j < 0 || j >= this.tiles.length || this.component[j] || !isPassable(this.tiles[j]!)) continue;
          this.component[j] = label;
          stack[top++] = j;
        }
      }
      if (size > biggest) {
        biggest = size;
        this.mainland = label;
      }
    }
  }

  tile(x: number, y: number): number {
    return this.inside(x, y) ? this.tiles[this.index(x, y)]! : Tile.Water;
  }

  passable(x: number, y: number): boolean {
    return isPassable(this.tile(x, y));
  }

  onMainland(x: number, y: number): boolean {
    return this.inside(x, y) && this.component[this.index(x, y)] === this.mainland && this.tile(x, y) !== Tile.Bridge;
  }

  /** Ô nước thuyền tới được, kể cả dưới cầu. */
  onSea(x: number, y: number): boolean {
    return this.inside(x, y) && this.sea[this.index(x, y)] === 1;
  }

  /** Chỗ gần nhất mà `ok` chấp nhận, tìm theo vòng rộng dần. */
  nearest(x: number, y: number, ok: (x: number, y: number) => boolean, limit = 80): [number, number] | null {
    for (let r = 0; r <= limit; r++) {
      let best: [number, number] | null = null;
      for (let dy = -r; dy <= r; dy++) {
        for (let dx = -r; dx <= r; dx += Math.abs(dy) === r ? 1 : 2 * r) {
          if (ok(x + dx, y + dy) && (!best || Math.hypot(dx, dy) < Math.hypot(best[0] - x, best[1] - y))) best = [x + dx, y + dy];
        }
      }
      if (best) return best;
    }
    return null;
  }

  landTiles(): number {
    let n = 0;
    for (const tile of this.tiles) if (tile !== Tile.Water) n++;
    return n;
  }
}
