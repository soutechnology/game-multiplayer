import { FACTIONS, isPassable, Tile, type Faction } from "@game/shared";

export interface Land {
  id: number;
  seed: number;
  innerRadius: number;
  outerRadius: number;
}

/** Đủ chỗ cho lục địa sau bốn đợt mở đất (bán kính 959) và phần biển bao quanh. */
const HALF = 1024;
const SIZE = HALF * 2;

function hash(x: number, y: number, seed: number): number {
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

/** Mỗi phe một phần năm vành ngoài. */
export function homeFaction(x: number, y: number): Faction {
  const turn = (Math.atan2(y, x) / (2 * Math.PI) + 1.25) % 1;
  return FACTIONS[Math.floor(turn * 5) % 5]!;
}

const HOME_GROUND: Record<Faction, (wet: number) => number> = {
  lam_uoc: (n) => (n > 0.45 ? Tile.Forest : Tile.Grass),
  thach_tran: (n) => (n > 0.5 ? Tile.Stone : n > 0.32 ? Tile.Grass : Tile.Forest),
  hai_dang: (n) => (n > 0.62 ? Tile.Forest : n > 0.36 ? Tile.Grass : Tile.Shore),
  ky_nguyen: (n) => (n > 0.68 ? Tile.Forest : Tile.Grass),
  sa_lu: (n) => (n > 0.66 ? Tile.Grass : n > 0.28 ? Tile.Sand : Tile.Stone),
};

function groundAt(x: number, y: number, land: Land): number {
  const radius = Math.hypot(x, y);
  // Bờ biển lấy từ nhiễu tự sinh, không dựa vào bản đồ có thật nào.
  const coast = land.outerRadius * (0.93 + 0.14 * fbm(x / 130, y / 130, land.seed));
  if (radius > coast) return Tile.Water;
  if (radius > coast - 5 - 5 * noise(x / 17, y / 17, land.seed + 7)) return Tile.Shore;
  const lake = fbm(x / 60, y / 60, land.seed + 20);
  if (lake < 0.215) return Tile.Water;
  if (lake < 0.24) return Tile.Shore;
  const ridge = Math.abs(fbm(x / 95, y / 95, land.seed + 40) - 0.5);
  if (ridge < 0.018 && noise(x / 26, y / 26, land.seed + 50) > 0.42) return Tile.Mountain;
  if (ridge < 0.026) return Tile.Stone;

  const wobble = radius + 50 * (fbm(x / 40, y / 40, land.seed + 60) - 0.5);
  const wet = fbm(x / 34, y / 34, land.seed + 70);
  if (wobble < 120) return Tile.Basin;
  if (wobble < 295) return wet > 0.55 ? Tile.Basin : Tile.Drained;
  if (wobble < 470) return wet > 0.62 ? Tile.Forest : wet > 0.35 ? Tile.Frontier : Tile.Drained;
  return HOME_GROUND[homeFaction(x + 40 * (wet - 0.5), y)](wet);
}

export class Terrain {
  private readonly tiles = new Uint8Array(SIZE * SIZE);
  private readonly component = new Uint16Array(SIZE * SIZE);
  private mainland = 0;

  constructor(lands: readonly Land[]) {
    for (const land of [...lands].sort((a, b) => a.id - b.id)) this.fill(land);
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
        this.tiles[this.index(x, y)] = groundAt(x, y, land);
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
    return this.inside(x, y) && this.component[this.index(x, y)] === this.mainland;
  }

  landTiles(): number {
    let n = 0;
    for (const tile of this.tiles) if (tile !== Tile.Water) n++;
    return n;
  }
}
