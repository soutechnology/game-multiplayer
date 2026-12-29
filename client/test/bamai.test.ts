import { Container, Rectangle, Sprite, Texture, TextureSource } from "pixi.js";
import { describe, expect, it } from "vitest";
import atlas from "../../assets/canh/ai@2x.json";
import { onParts } from "../src/game/hit.ts";

/** Hình ải thật trong gói: khung đã cắt viền, neo ở (0.5, 0.66). */
function gate(look: keyof typeof atlas.frames) {
  const { frame, sourceSize, spriteSourceSize: trim, anchor } = atlas.frames[look];
  const size = (r: { x: number; y: number; w: number; h: number }) => new Rectangle(r.x / 2, r.y / 2, r.w / 2, r.h / 2);
  const texture = new Texture({ source: new TextureSource({ width: 736, height: 769 }), frame: size(frame), orig: new Rectangle(0, 0, sourceSize.w / 2, sourceSize.h / 2), trim: size(trim), defaultAnchor: anchor });
  const root = new Container();
  const sprite = new Sprite(texture);
  root.addChild(sprite);
  root.position.set(1000, 2000);
  return { root, parts: [sprite] };
}

describe("bấm vào hình ải", () => {
  const { root, parts } = gate("ai_bien_vien");
  const hit = (dx: number, dy: number) => onParts(root, parts, root.x + dx, root.y + dy);

  it("trúng ở mọi chỗ trên hình: chân cổng, hai cánh tường, đỉnh tháp", () => {
    for (const [dx, dy] of [[0, 0], [0, 70], [-170, 20], [170, 20], [0, -165]] as const) expect(hit(dx, dy), `${dx},${dy}`).toBe(true);
  });

  it("ngoài hình thì không trúng", () => {
    for (const [dx, dy] of [[0, 110], [0, -200], [-200, 0], [200, 0]] as const) expect(hit(dx, dy), `${dx},${dy}`).toBe(false);
  });
});
