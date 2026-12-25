import { FOG_CELL } from "./constants.ts";

/** Khối lưu trữ: 32 × 32 khối mây, tức 1.024 bit hay 128 byte. */
const BLOCK = 32;
const BLOCK_BYTES = (BLOCK * BLOCK) / 8;

export type Cell = readonly [cx: number, cy: number];

export interface FogBlock {
  bx: number;
  by: number;
  bits: Uint8Array;
}

const mod = (a: number, n: number) => ((a % n) + n) % n;
export const cellKey = (cx: number, cy: number) => `${cx},${cy}`;

/** Phần bản đồ một người chơi đã khám phá. Chấp nhận tọa độ âm và không cần biết bản đồ lớn bao nhiêu. */
export class ExploredMap {
  private readonly blocks = new Map<string, FogBlock>();
  private readonly dirty = new Set<string>();

  load(block: FogBlock): void {
    this.blocks.set(cellKey(block.bx, block.by), block);
  }

  hasCell(cx: number, cy: number): boolean {
    const block = this.blocks.get(cellKey(Math.floor(cx / BLOCK), Math.floor(cy / BLOCK)));
    if (!block) return false;
    const bit = mod(cy, BLOCK) * BLOCK + mod(cx, BLOCK);
    return (block.bits[bit >> 3]! & (1 << (bit & 7))) !== 0;
  }

  hasTile(x: number, y: number): boolean {
    return this.hasCell(Math.floor(x / FOG_CELL), Math.floor(y / FOG_CELL));
  }

  /** Mở các khối mây chạm vào vòng tròn, trả về những khối vừa được mở. */
  reveal(x: number, y: number, radius: number): Cell[] {
    const opened: Cell[] = [];
    const x1 = Math.floor((x + radius) / FOG_CELL);
    const y1 = Math.floor((y + radius) / FOG_CELL);
    for (let cy = Math.floor((y - radius) / FOG_CELL); cy <= y1; cy++) {
      for (let cx = Math.floor((x - radius) / FOG_CELL); cx <= x1; cx++) {
        const nearX = Math.max(cx * FOG_CELL, Math.min(x, (cx + 1) * FOG_CELL));
        const nearY = Math.max(cy * FOG_CELL, Math.min(y, (cy + 1) * FOG_CELL));
        if (Math.hypot(nearX - x, nearY - y) <= radius && this.open(cx, cy)) opened.push([cx, cy]);
      }
    }
    return opened;
  }

  private open(cx: number, cy: number): boolean {
    const bx = Math.floor(cx / BLOCK);
    const by = Math.floor(cy / BLOCK);
    const key = cellKey(bx, by);
    let block = this.blocks.get(key);
    if (!block) {
      block = { bx, by, bits: new Uint8Array(BLOCK_BYTES) };
      this.blocks.set(key, block);
    }
    const bit = mod(cy, BLOCK) * BLOCK + mod(cx, BLOCK);
    const mask = 1 << (bit & 7);
    if (block.bits[bit >> 3]! & mask) return false;
    block.bits[bit >> 3]! |= mask;
    this.dirty.add(key);
    return true;
  }

  /** Các khối thay đổi kể từ lần lấy trước. Gọi xong thì coi như đã lưu. */
  takeDirty(): FogBlock[] {
    const out = [...this.dirty].map((key) => this.blocks.get(key)!);
    this.dirty.clear();
    return out;
  }

  /** Trả lại các khối chưa lưu được để lần sau ghi lại. */
  markDirty(blocks: readonly FogBlock[]): void {
    for (const block of blocks) this.dirty.add(cellKey(block.bx, block.by));
  }
}
