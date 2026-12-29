import { Sprite, Texture, TilingSprite, type Container } from "pixi.js";
import { keepImage } from "../fx/sheets.ts";
import { CAMP_FLAT } from "./campGround.ts";

/** Cấp tường theo cỡ Hàng Rào Trại: gỗ, gỗ trên nền đá, thành đá. */
export type WallTier = 1 | 2 | 3;

const UNIT = 100;
/** Điểm ảnh trên một đơn vị cảnh, khớp với art/flux/goi_rao.py. */
const PX = 1.17;
/** Tường đứng cách mép khu đất chừng này ô: hai bên, phía sau, phía trước. */
export const WALL_GAP = { side: 0.6, back: 0.3, front: 0.9 } as const;
/** Cổng nằm giữa mặt trước. Trả về góc của khối cổng cỡ `size` ô. */
export const gateSpot = (plot: number, size: number) => ({ x: (plot - size) / 2, y: plot + WALL_GAP.front - size / 2 });

interface Art { doan: Texture; doc: Texture; thap: Texture; cong: Texture }
const art = async (tier: WallTier): Promise<Art> => {
  const [doan, doc, thap, cong] = await Promise.all([
    ...(["doan", "doc", "thap"] as const).map((part) => keepImage(`/canh/rao_${tier}_${part}.webp`)),
    keepImage(`/cong_trinh/tuong_${tier}.webp`),
  ]);
  return { doan: doan!, doc: doc!, thap: thap!, cong: cong! };
};

/** Vòng tường quanh trại. gate: tự vẽ cổng khi chưa dựng Hàng Rào Trại, dựng rồi thì cổng là một nhà bấm được. */
export class CampWall {
  private parts: (Sprite | TilingSprite)[] = [];
  private asked = "";

  private readonly layer: Container;

  constructor(layer: Container) { this.layer = layer; }

  show(plot: number, tier: WallTier, gate: boolean): void {
    const key = `${plot}|${tier}|${gate}`;
    if (key === this.asked) return;
    this.asked = key;
    art(tier).then((textures) => {
      if (key === this.asked && !this.layer.destroyed) this.build(plot, textures, gate);
    }, (error) => console.warn("Không tải được hình tường trại", error));
  }

  private build(plot: number, { doan, doc, thap, cong }: Art, gate: boolean): void {
    for (const part of this.parts) part.destroy();
    this.parts = [];
    const put = <T extends Sprite | TilingSprite>(part: T, x: number, y: number, depth = y): T => {
      part.position.set(x, y);
      part.zIndex = depth;
      this.layer.addChild(part);
      this.parts.push(part);
      return part;
    };
    const [left, right] = [-WALL_GAP.side * UNIT, (plot + WALL_GAP.side) * UNIT];
    const [back, front] = [-WALL_GAP.back * UNIT * CAMP_FLAT, (plot + WALL_GAP.front) * UNIT * CAMP_FLAT];
    /** Một dãy đoạn ngang lấp vừa khít từ a tới b. */
    const run = (a: number, b: number, y: number) => {
      const count = Math.max(1, Math.round((b - a) / (doan.width / PX)));
      const width = (b - a) / count;
      for (let i = 0; i < count; i++) {
        const piece = put(new Sprite({ texture: doan, anchor: { x: 0.5, y: 0.95 } }), a + width * (i + 0.5), y);
        piece.scale.set((width * 1.04) / doan.width, 1 / PX);
      }
    };
    run(left, right, back);
    const half = cong.width / PX / 2;
    const middle = (plot / 2) * UNIT;
    run(left, middle - half * 0.94, front);
    run(middle + half * 0.94, right, front);
    if (gate) put(new Sprite({ texture: cong, anchor: { x: 0.5, y: 0.86 }, scale: 1 / PX }), middle, front);
    // Mặt đi lại của đoạn dọc cao ngang đỉnh đoạn ngang, nên nâng cả dải lên chừng đó.
    const lift = (doan.height / PX) * 0.55;
    for (const x of [left, right]) {
      const side = new TilingSprite({ texture: doc, width: doc.width / PX, height: front - back, tileScale: { x: 1 / PX, y: 1 / PX } });
      side.anchor.set(0.5, 0);
      put(side, x, back - lift, back + 1);
    }
    for (const x of [left, right]) {
      for (const y of [back, front]) put(new Sprite({ texture: thap, anchor: { x: 0.5, y: 0.86 }, scale: 1 / PX }), x, y, y + 2);
    }
  }
}
