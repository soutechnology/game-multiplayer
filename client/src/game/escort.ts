import { Container, Graphics, Sprite } from "pixi.js";
import type { General } from "@game/shared";
import { keepImage } from "../fx/sheets.ts";
import { isRigged, loadRig } from "./rigStage.ts";
import { RigBody, type Wish } from "./rigWear.ts";

/** Bề cao tranh đứng của tướng chưa có mô hình 3D, tính bằng điểm bản đồ. */
const PORTRAIT = 72;

/** Một vị tướng đứng trên bản đồ: mô hình 3D có cử động, tướng chưa có mô hình thì đứng bằng tranh. */
export class Escort {
  readonly root = new Container();
  private readonly body = new Sprite();
  private rig: RigBody | null = null;
  private picture = false;

  readonly general: General;

  constructor(general: General, color: number) {
    this.general = general;
    const foot = new Graphics().ellipse(0, 0, 15, 6).fill({ color, alpha: 0.35 }).stroke({ color: 0xeac981, alpha: 0.9, width: 1.4 });
    this.root.addChild(foot, this.body);
    this.root.label = `Tướng ${general}`;
    const stand = () => {
      if (this.root.destroyed) return;
      void keepImage(`/web/nv/${general}_nho.webp`).then((texture) => {
        if (this.root.destroyed || this.rig) return;
        this.body.texture = texture;
        this.body.anchor.set(0.5, 1);
        this.picture = true;
      }, () => undefined);
    };
    const code = `tuong_${general}`;
    if (!isRigged(code)) stand();
    else loadRig(code, this.root).then((model) => { if (!this.root.destroyed) this.rig = new RigBody(model, color, 0); }, stand);
  }

  /** x, y, scale: chỗ đứng và cỡ trong hệ tọa độ của bản đồ. lift: bay hay đứng trên thuyền thì nhấc lên. */
  show(wish: Wish, seconds: number, x: number, y: number, scale: number, size: number, lift: number): void {
    this.body.y = -lift;
    if (this.rig) {
      this.body.scale.set(size);
      this.rig.show(this.body, wish, seconds, x, y - lift * scale, size * scale);
    } else if (this.picture) {
      const fit = (PORTRAIT * size) / this.body.texture.height;
      this.body.scale.set((Math.cos(wish.heading) < 0 ? -1 : 1) * fit, fit);
      // Tranh không có chân để bước, chỉ nhún nhẹ khi đi.
      if (wish.clip === "di") this.body.y -= Math.abs(Math.sin(seconds * 7)) * 2;
    }
  }
}
