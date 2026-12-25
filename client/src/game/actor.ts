import { Container, Graphics, Sprite, Text, type Texture } from "pixi.js";
import type { Faction, UnitKind } from "@game/shared";
import { TILE_H, TILE_W } from "./ground.ts";

export const FACTION_COLOR: Record<Faction, number> = {
  lam_uoc: 0x3fa065, thach_tran: 0x7d5fc7, hai_dang: 0x2b8fd0, ky_nguyen: 0xdd4668, sa_lu: 0xe0a01f,
};

/** Tạm dùng bộ hình đầu cho tới khi có binh chủng thời đồ đá. */
const SPRITE_NAME: Record<UnitKind, string> = { army: "bo_binh", scout: "ky_binh" };
const FORMATION: Record<UnitKind, readonly (readonly [number, number])[]> = {
  army: [[-20, -13], [2, -15], [24, -12], [-30, 0], [-7, 0], [16, 1], [-19, 13], [5, 14], [28, 12]],
  scout: [[0, 0]],
};

/** Hướng nhìn trên màn hình: 8 hướng, đánh số theo chiều kim đồng hồ từ hướng phải. */
const FRAME_DIRECTIONS = [["d", 1], ["dn", 1], ["n", 1], ["dn", -1], ["d", -1], ["db", -1], ["b", 1], ["db", 1]] as const;
const FRAMES = { di: 8, dung: 4 } as const;
const FPS = 12;

/**
 * Chọn khung hình cho một nhân vật. Gói hình mới đặt tên <mã>_<động tác>_<hướng>_<số khung>;
 * hình tĩnh cũ chỉ có một khung quay sang phải thì lật trái và nhún theo bước chân.
 */
function pickFrame(textures: Record<string, Texture>, name: string, moving: boolean, direction: number, seconds: number) {
  const action = moving ? "di" : "dung";
  const [side, flip] = FRAME_DIRECTIONS[direction]!;
  const index = Math.floor(seconds * FPS) % FRAMES[action];
  const animated = textures[`${name}_${action}_${side}_${String(index).padStart(2, "0")}`];
  if (animated) return { texture: animated, flip, still: false };
  return { texture: textures[name]!, flip: direction >= 3 && direction <= 5 ? -1 : 1, still: true };
}

/** Một đội trên bản đồ: vài nhân vật đứng thành khối để có chiều sâu, kèm cờ và tên. */
export class Actor extends Container {
  private readonly members: { sprite: Sprite; baseX: number; phase: number }[] = [];
  private readonly ring = new Graphics();
  private readonly spriteName: string;
  private direction = 0;

  private readonly textures: Record<string, Texture>;

  constructor(kind: UnitKind, faction: Faction, label: string, own: boolean, textures: Record<string, Texture>) {
    super();
    this.textures = textures;
    this.spriteName = `${SPRITE_NAME[kind]}_${faction}`;
    const reach = kind === "army" ? 46 : 28;
    this.ring.ellipse(0, 2, reach, reach * 0.55).fill({ color: FACTION_COLOR[faction], alpha: 0.18 })
      .stroke({ color: own ? 0xffffff : FACTION_COLOR[faction], width: 2.5, alpha: 0.95 });
    this.ring.visible = false;
    this.addChild(this.ring);
    for (const [x, y] of FORMATION[kind]) {
      const sprite = new Sprite(textures[this.spriteName]);
      sprite.position.set(x, y);
      sprite.scale.set(kind === "army" ? 0.62 : 0.8);
      this.members.push({ sprite, baseX: x, phase: (x * 7 + y * 13) % 6 });
      this.addChild(sprite);
    }
    const text = new Text({
      text: label,
      style: { fontFamily: "Be Vietnam Pro", fontWeight: "600", fontSize: 13, fill: 0xffffff, stroke: { color: 0x26303d, width: 4, join: "round" } },
      resolution: 2,
    });
    text.anchor.set(0.5, 0);
    text.position.set(0, kind === "army" ? 24 : 12);
    this.addChild(text);
  }

  set selected(value: boolean) { this.ring.visible = value; }

  place(x: number, y: number, vx: number, vy: number, seconds: number): void {
    this.position.set(x * TILE_W, y * TILE_H);
    this.zIndex = this.y;
    const moving = vx !== 0 || vy !== 0;
    if (moving) this.direction = (Math.round((Math.atan2(vy * TILE_H, vx * TILE_W) / Math.PI) * 4) + 8) % 8;
    for (const { sprite, baseX, phase } of this.members) {
      const frame = pickFrame(this.textures, this.spriteName, moving, this.direction, seconds + phase);
      const size = Math.abs(sprite.scale.y);
      sprite.texture = frame.texture;
      sprite.scale.x = size * frame.flip;
      sprite.x = baseX * (this.members.length > 1 ? frame.flip : 1);
      // Chỉ hình tĩnh mới cần nhún, gói hoạt cảnh đã có bước chân thật.
      const step = seconds * 7 + phase;
      sprite.pivot.y = frame.still && moving ? Math.abs(Math.sin(step)) * 7 : 0;
      sprite.rotation = frame.still && moving ? Math.sin(step) * 0.05 : 0;
    }
  }
}
