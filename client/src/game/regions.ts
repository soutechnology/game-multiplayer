import { Container, Graphics, Sprite, Text, type Texture } from "pixi.js";
import {
  CORE_RADIUS, DRAINED, DRAINED_RADIUS, FACTIONS, FRONTIER, HOME, REGION, REGIONS, SITES, regionAt, regionCenter, ringAt, toneOf,
  type Gauges, type Point, type Region, type Ring, type SpiralView, type Tone,
} from "@game/shared";
import { TILE_H, TILE_W } from "./ground.ts";

/** Bờ ngoài của vùng rìa, xa hơn nữa là biển. */
export const WORLD_RADIUS = 740;
/** Thu nhỏ quá mức này thì bản đồ tô màu và ghi tên từng vùng, bấm vào đất là mở thẻ vùng. */
export const REGION_ZOOM = 0.3;
/** Màu tô trên bản đồ đêm, sáng hơn màu trong bảng để vẫn rõ trên nền tối. */
const NIGHT_TONE: Record<Tone, number> = { xanh: 0x35e07a, vang: 0xffc21f, do: 0xff3b2e };
export const TONE_COLOR: Record<Tone, number> = { xanh: 0x4f9d5b, vang: 0xe0a01f, do: 0xc4362a };

/** Mảnh vòng tròn của mỗi vùng: từ và tới phần nào của vòng, bán kính trong và ngoài. Khớp với regionAt. */
export interface Sector { from: number; to: number; inner: number; outer: number }
const n = FACTIONS.length;
export const SECTOR = Object.fromEntries(REGIONS.map((region): [Region, Sector] => {
  if (HOME.includes(region)) { const i = HOME.indexOf(region); return [region, { from: i / n, to: (i + 1) / n, inner: SITES.homeRadius, outer: WORLD_RADIUS }]; }
  if (FRONTIER.includes(region)) { const i = FRONTIER.indexOf(region); return [region, { from: i / (2 * n), to: (i + 1) / (2 * n), inner: DRAINED_RADIUS, outer: SITES.homeRadius }]; }
  if (DRAINED.includes(region)) { const i = DRAINED.indexOf(region); return [region, { from: (i + 0.5) / n, to: (i + 1.5) / n, inner: CORE_RADIUS, outer: DRAINED_RADIUS }]; }
  return [region, { from: 0, to: 1, inner: 0, outer: CORE_RADIUS }];
})) as Record<Region, Sector>;

/** Viền của một vùng, tính bằng ô. */
export function outline({ from, to, inner, outer }: Sector, steps = 24): Point[] {
  const arc = (radius: number, a: number, b: number) => Array.from({ length: steps + 1 }, (_, i): Point => {
    const angle = (a + ((b - a) * i) / steps - 0.25) * 2 * Math.PI;
    return [Math.cos(angle) * radius, Math.sin(angle) * radius];
  });
  return [...arc(outer, from, to), ...(inner > 0 ? arc(inner, to, from) : [])];
}

export const worseTone = ({ luong, khoe }: Gauges): Tone => toneOf(Math.min(luong, khoe));

/** Đất ở vùng này đã nổi lên và mở cửa chưa. */
export function isRegionOpen(region: Region, rings: Record<Ring, number>, now: number): boolean {
  const ring = ringAt(...regionCenter(region));
  return ring === null || rings[ring] <= now;
}

/** Chỗ ghi tên từng vùng trong khung nhìn, tính bằng ô: giữa phần đang thấy của vùng đó. */
export function labelSpots({ x, y, width, height }: { x: number; y: number; width: number; height: number }): Map<Region, Point> {
  const step = 30;
  const seen = new Map<Region, Point[]>();
  for (let ty = Math.ceil(y / step) * step; ty <= y + height; ty += step) {
    for (let tx = Math.ceil(x / step) * step; tx <= x + width; tx += step) {
      if (Math.hypot(tx, ty) >= WORLD_RADIUS - 60) continue;
      const region = regionAt(tx, ty);
      const points = seen.get(region);
      if (points) points.push([tx, ty]);
      else seen.set(region, [[tx, ty]]);
    }
  }
  return new Map([...seen].filter(([, points]) => points.length >= 3).map(([region, points]) => {
    const [mx, my] = [0, 1].map((axis) => points.reduce((sum, p) => sum + p[axis]!, 0) / points.length) as [number, number];
    // Mảnh vòng cung cong nên điểm giữa có thể rơi sang vùng khác, vì vậy lấy điểm thật gần nó nhất.
    return [region, points.reduce((best, p) => (Math.hypot(p[0] - mx, p[1] - my) < Math.hypot(best[0] - mx, best[1] - my) ? p : best))];
  }));
}

/** Lớp màu và tên vùng phủ lên bản đồ khi thu nhỏ. */
export class RegionLayer {
  readonly tint = new Graphics();
  readonly names = new Container();
  private drawn: SpiralView | null = null;
  private readonly labels = new Map<Region, { root: Container; text: Text; food: Sprite; health: Sprite }>();
  private readonly icons: { food: Texture; health: Texture };

  constructor(icons: { food: Texture; health: Texture }) {
    this.icons = icons;
  }

  /** bounds: phần bản đồ đang thấy, tính bằng điểm ảnh của bản đồ. */
  update(spiral: SpiralView, scale: number, bounds: { x: number; y: number; width: number; height: number }, camp: { x: number; y: number }): void {
    const shown = spiral.on && scale < REGION_ZOOM;
    this.tint.visible = this.names.visible = shown;
    if (!shown) return;
    if (this.drawn !== spiral) this.paint(spiral);
    // Chừa mép để tên không nằm dưới thanh trên cùng và thanh dưới cùng của màn hình.
    const spots = labelSpots({ x: bounds.x / TILE_W + (bounds.width / TILE_W) * 0.1, y: bounds.y / TILE_H + (bounds.height / TILE_H) * 0.22, width: (bounds.width / TILE_W) * 0.8, height: (bounds.height / TILE_H) * 0.56 });
    for (const [region, { root }] of this.labels) {
      const spot = spots.get(region);
      root.visible = spot !== undefined;
      if (!spot) continue;
      // Tên vùng nhích lên khi trúng ngay trại của mình.
      const near = Math.hypot((spot[0] - camp.x) * TILE_W, (spot[1] - camp.y) * TILE_H) * scale < 90;
      root.position.set(spot[0] * TILE_W, spot[1] * TILE_H - (near ? 110 / scale : 0));
      root.scale.set(1 / scale);
    }
  }

  private paint(spiral: SpiralView): void {
    this.drawn = spiral;
    this.tint.clear();
    for (const view of spiral.regions) {
      const color = TONE_COLOR[worseTone(view)];
      this.tint.poly(outline(SECTOR[view.region]).flatMap(([x, y]) => [x * TILE_W, y * TILE_H])).fill({ color: NIGHT_TONE[worseTone(view)], alpha: 0.2 }).stroke({ color: 0xdfeaff, width: 14, alpha: 0.5 });
      const label = this.labels.get(view.region) ?? this.label(view.region);
      label.text.style.stroke = { color, width: 5, join: "round" };
      label.food.visible = toneOf(view.luong) !== "xanh";
      label.health.visible = toneOf(view.khoe) !== "xanh";
      const marks = [label.food, label.health].filter((s) => s.visible);
      marks.forEach((s, i) => s.position.set((i - (marks.length - 1) / 2) * 30, 24));
    }
  }

  private label(region: Region) {
    const text = new Text({ text: REGION[region].name, style: { fontFamily: "Nunito", fontWeight: "800", fontSize: 15, fill: 0xffffff }, resolution: 2 });
    text.anchor.set(0.5, 0.5);
    const icon = (texture: Texture) => { const s = new Sprite(texture); s.anchor.set(0.5); s.scale.set(28 / texture.width); return s; };
    const label = { root: new Container(), text, food: icon(this.icons.food), health: icon(this.icons.health) };
    label.root.addChild(label.text, label.food, label.health);
    this.names.addChild(label.root);
    this.labels.set(region, label);
    return label;
  }
}
