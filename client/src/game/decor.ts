import { Container, Sprite, type Texture } from "pixi.js";
import { CHUNK, Tile } from "@game/shared";
import { TILE_H, TILE_W, type TileAt } from "./ground.ts";

type Choice = readonly [name: string, chance: number, scale: number];

/** Cây cỏ và đá chỉ để trang trí, chọn theo tọa độ nên máy nào cũng thấy giống nhau. */
const DECOR: Partial<Record<number, readonly Choice[]>> = {
  [Tile.Shore]: [["ben_1", 0.012, 0.8], ["ben_2", 0.02, 0.8], ["ben_3", 0.01, 0.8]],
  [Tile.Grass]: [["co_1", 0.03, 0.8], ["co_3", 0.03, 0.8], ["rung_3", 0.012, 0.9], ["rung_2", 0.006, 1], ["co_2", 0.003, 0.9]],
  [Tile.Forest]: [["rung_1", 0.13, 1.15], ["rung_2", 0.11, 1.15], ["rung_3", 0.05, 0.9]],
  [Tile.Stone]: [["da_1", 0.025, 0.9], ["da_2", 0.015, 0.9], ["da_3", 0.03, 0.9]],
  [Tile.Sand]: [["cat_2", 0.012, 0.9], ["cat_3", 0.015, 0.9], ["cat_1", 0.003, 0.9]],
  [Tile.Frontier]: [["bien_1", 0.02, 0.9], ["bien_2", 0.01, 0.9], ["bien_3", 0.02, 0.9]],
  [Tile.Drained]: [["ron_1", 0.03, 0.9], ["ron_2", 0.03, 0.9], ["ron_3", 0.008, 0.9]],
  [Tile.Basin]: [["day_1", 0.012, 0.9], ["day_2", 0.01, 0.9], ["day_3", 0.012, 0.9], ["day_4", 0.01, 0.9]],
};

function random(x: number, y: number, salt: number): number {
  let h = Math.imul(x + 5000, 374761393) ^ Math.imul(y + 5000, 668265263) ^ Math.imul(salt, 2147483647);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 2 ** 32;
}

/** Không đặt gì sát mép mây, để vật không nhô ra ngoài lớp mây. */
function clearOfClouds(tileAt: TileAt, x: number, y: number): boolean {
  return [[3, 0], [-3, 0], [0, 3], [0, -3], [3, -3], [-3, -3]].every(([dx, dy]) => tileAt(x + dx!, y + dy!) !== undefined);
}

export function createDecor(cx: number, cy: number, tileAt: TileAt, textures: Record<string, Texture>, isBlocked: (x: number, y: number) => boolean): Sprite[] {
  const sprites: Sprite[] = [];
  const add = (name: string, x: number, y: number, scale: number) => {
    const sprite = new Sprite(textures[name]);
    sprite.position.set(x * TILE_W, y * TILE_H);
    sprite.scale.set(scale);
    sprite.zIndex = sprite.y;
    sprites.push(sprite);
  };
  for (let y = cy * CHUNK; y < (cy + 1) * CHUNK; y++) {
    for (let x = cx * CHUNK; x < (cx + 1) * CHUNK; x++) {
      const tile = tileAt(x, y);
      if (tile === undefined || isBlocked(x, y)) continue;
      if (tile === Tile.Mountain) {
        if (x % 3 === 0 && y % 3 === 0 && clearOfClouds(tileAt, x, y)) {
          const size = 0.5 + random(x, y, 9) * 0.35;
          add(random(x, y, 8) > 0.5 ? "nui_da" : "nui_dat", x + 0.5 + random(x, y, 6), y + 0.8 + random(x, y, 7), size);
        }
        continue;
      }
      let roll = random(x, y, 1);
      for (const [name, chance, scale] of DECOR[tile] ?? []) {
        if ((roll -= chance) >= 0) continue;
        if (clearOfClouds(tileAt, x, y)) add(name, x + random(x, y, 2), y + random(x, y, 3), scale * (0.85 + random(x, y, 4) * 0.3));
        break;
      }
    }
  }
  return sprites;
}

export function destroyAll(layer: Container, sprites: readonly Sprite[]): void {
  for (const sprite of sprites) {
    layer.removeChild(sprite);
    sprite.destroy();
  }
}
