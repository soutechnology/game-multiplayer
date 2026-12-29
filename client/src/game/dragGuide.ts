import { Container, Graphics, Text } from "pixi.js";
import type { DragTag } from "./dragOrder.ts";

/** Màu nét theo việc sắp làm: vàng đồng là đi làm, ngà là chỉ đi, đỏ là có thể thua. */
const TONE = { go: 0xf0bd4f, move: 0xf4e6c3, danger: 0xe5533c } as const;
const INK = 0x1c130b;
/** Số đoạn khi vẽ đường cong. */
const STEPS = 40;

interface Point { x: number; y: number }

const words = (size: number) => new Text({ text: "", style: { fontFamily: "Nunito", fontWeight: "800", fontSize: size, fill: 0xffffff }, resolution: 2 });

/** Đường hành quân khi đang kéo một đạo: vệt cong thon dần, mũi tên chạy về đích, vòng ngắm và bảng tên. */
export class DragGuide extends Container {
  private readonly path = new Graphics();
  private readonly plate = new Container();
  private readonly back = new Graphics();
  private readonly title = words(14);
  private readonly note = words(12);
  private shown = "";

  constructor() {
    super();
    this.title.anchor.set(0.5, 0);
    this.note.anchor.set(0.5, 0);
    this.title.y = 7;
    this.note.y = 26;
    this.plate.addChild(this.back, this.title, this.note);
    this.addChild(this.path, this.plate);
    this.visible = false;
  }

  hide(): void { this.visible = false; }

  /** from, to: điểm trên bản đồ. px: một điểm màn hình bằng bao nhiêu điểm bản đồ. */
  draw(from: Point, to: Point, px: number, seconds: number, tag: DragTag): void {
    this.visible = true;
    const color = TONE[tag.tone];
    const length = Math.hypot(to.x - from.x, to.y - from.y);
    const lift = Math.min(length * 0.22, 130 * px);
    const mid = { x: (from.x + to.x) / 2, y: (from.y + to.y) / 2 - lift };
    const at = (t: number): Point => ({
      x: (1 - t) * (1 - t) * from.x + 2 * (1 - t) * t * mid.x + t * t * to.x,
      y: (1 - t) * (1 - t) * from.y + 2 * (1 - t) * t * mid.y + t * t * to.y,
    });
    const heading = (t: number) => {
      const [a, b] = [at(Math.max(0, t - 0.01)), at(Math.min(1, t + 0.01))];
      return Math.atan2(b.y - a.y, b.x - a.x);
    };
    const g = this.path.clear();

    // Vệt đường: mảnh ở chân quân, nở dần về đích, viền tối để nổi trên mọi nền đất.
    const ribbon = (extra: number) => {
      const left: number[] = [];
      const right: Point[] = [];
      for (let i = 0; i <= STEPS; i++) {
        const t = i / STEPS;
        const p = at(t);
        const side = heading(t) + Math.PI / 2;
        const half = (1.5 + 4 * t + extra) * px;
        left.push(p.x + Math.cos(side) * half, p.y + Math.sin(side) * half);
        right.push({ x: p.x - Math.cos(side) * half, y: p.y - Math.sin(side) * half });
      }
      for (const p of right.reverse()) left.push(p.x, p.y);
      return g.poly(left);
    };
    if (length > 30 * px) {
      ribbon(2).fill({ color: INK, alpha: 0.45 });
      ribbon(0).fill({ color, alpha: 0.85 });
      // Các dấu mũi tên chạy dọc đường, cho thấy hướng quân sẽ đi.
      const gap = 34 * px;
      for (let d = (seconds * 55 * px) % gap; d < length - 34 * px; d += gap) {
        const t = d / length;
        if (t < 0.06) continue;
        const [p, a, size] = [at(t), heading(t), (3 + 3 * t) * px];
        const arm = (turn: number) => ({ x: p.x + Math.cos(a + turn) * size * 1.5, y: p.y + Math.sin(a + turn) * size * 1.5 });
        const [l, r] = [arm(2.45), arm(-2.45)];
        g.moveTo(l.x, l.y).lineTo(p.x, p.y).lineTo(r.x, r.y).stroke({ color: INK, width: 2.2 * px, alpha: 0.7, cap: "round", join: "round" });
      }
      // Đầu mũi tên chạm vào vòng ngắm.
      const t = Math.max(0, 1 - (30 * px) / length);
      const [tip, a] = [at(t), heading(t)];
      const point = (along: number, across: number) => [tip.x + Math.cos(a) * along * px - Math.sin(a) * across * px, tip.y + Math.sin(a) * along * px + Math.cos(a) * across * px] as const;
      g.poly([...point(14, 0), ...point(-6, 12), ...point(-1, 0), ...point(-6, -12)]).fill({ color }).stroke({ color: INK, width: 2 * px, alpha: 0.7, join: "round" });
    }

    // Vòng ngắm nằm trên mặt đất: quầng mờ, vòng mảnh, bốn cung xoay chậm.
    const [rx, ry] = [42 * px, 26 * px];
    const arc = (center: Point, sx: number, sy: number, start: number, sweep: number) => {
      for (let i = 0; i <= 10; i++) {
        const a = start + (sweep * i) / 10;
        g[i ? "lineTo" : "moveTo"](center.x + Math.cos(a) * sx, center.y + Math.sin(a) * sy);
      }
    };
    const pulse = 1 + 0.04 * Math.sin(seconds * 5);
    g.ellipse(to.x, to.y, rx, ry).fill({ color, alpha: 0.14 });
    g.ellipse(to.x, to.y, rx * 0.72, ry * 0.72).stroke({ color, width: 1.5 * px, alpha: 0.7 });
    for (const [tone, width] of [[INK, 6], [color, 3.2]] as const) {
      for (let i = 0; i < 4; i++) arc(to, rx * pulse, ry * pulse, seconds * 1.1 + (i * Math.PI) / 2, Math.PI / 3.4);
      g.stroke({ color: tone, width: width * px, alpha: tone === INK ? 0.5 : 1, cap: "round" });
    }
    g.ellipse(from.x, from.y, 30 * px, 18 * px).stroke({ color, width: 2 * px, alpha: 0.9 });

    const key = `${tag.title}|${tag.note}|${tag.tone}`;
    if (key !== this.shown) {
      this.shown = key;
      this.title.text = tag.title;
      this.note.text = tag.note;
      this.note.style.fill = color;
      const width = Math.max(this.title.width, this.note.width) + 28;
      this.back.clear().roundRect(-width / 2, 0, width, 48, 9).fill({ color: INK, alpha: 0.9 }).stroke({ color, width: 1.5 });
    }
    this.plate.scale.set(px);
    // Bảng tên nằm trên đích, cao hơn ngón tay đang che.
    this.plate.position.set(to.x, to.y - 100 * px);
  }
}
