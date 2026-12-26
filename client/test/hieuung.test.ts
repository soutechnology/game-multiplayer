import { existsSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { GENERALS, GENERAL } from "@game/shared";
import { SOUNDS } from "../src/fx/audio.ts";
import { EFFECTS, FRAMES } from "../src/fx/effects.ts";
import { onArc } from "../src/fx/overlay.ts";
import { FrameWatch, Quality, guessLevel, type Level } from "../src/fx/quality.ts";
import { ORDER_EFFECT } from "../src/game/battleFx.ts";

const assets = new URL("../../assets/", import.meta.url);
const memory = (start: Record<string, string> = {}) => {
  const data = new Map(Object.entries(start));
  return { getItem: (k: string) => data.get(k) ?? null, setItem: (k: string, v: string) => { data.set(k, v); }, removeItem: (k: string) => { data.delete(k); } };
};

describe("Mức hiệu ứng theo sức máy", () => {
  it("máy ít bộ nhớ dùng mức nhẹ, điện thoại dùng mức vừa, máy tính khá dùng đầy đủ", () => {
    expect(guessLevel(2, 8, true)).toBe(0);
    expect(guessLevel(undefined, 8, true)).toBe(1);
    expect(guessLevel(8, 8, false)).toBe(2);
  });

  it("chỉ giảm khi chậm liên tục, khựng vài khung hay bị che trang thì không", () => {
    const watch = new FrameWatch();
    const run = (ms: number, count: number) => Array.from({ length: count }, () => watch.feed(ms)).filter(Boolean).length;
    expect(run(16, 400)).toBe(0);
    for (let i = 0; i < 300; i++) expect(watch.feed(i % 10 ? 16 : 200)).toBe(false);
    expect(run(5_000, 400)).toBe(0);
    expect(run(60, 180)).toBe(1);
  });

  it("tự động thì tụt từng mức, người chơi đã chọn thì giữ nguyên", () => {
    const quality = new Quality(memory(), 2);
    quality.lower();
    expect(quality.level).toBe(1);
    quality.set("day_du");
    quality.lower();
    expect(quality.level).toBe(2);
  });

  it("lần trước bị văng thì mở lại ở mức thấp hơn, rời đi êm đẹp thì không", () => {
    const store = memory();
    const first = new Quality(store, 2);
    first.mark(true);
    expect([new Quality(store, 2).crashed, new Quality(store, 2).level]).toEqual([true, 1]);
    first.mark(false);
    expect([new Quality(store, 2).crashed, new Quality(store, 2).level]).toEqual([false, 2]);
  });

  it("trình duyệt chặn lưu thì vẫn chạy", () => {
    const fail = () => { throw new Error("chặn"); };
    const quality = new Quality({ getItem: fail, setItem: fail, removeItem: fail }, 1 as Level);
    quality.set("nhe");
    quality.mark(true);
    quality.mark(false);
    expect(quality.level).toBe(0);
  });
});

describe("Hình và tiếng của hiệu ứng", () => {
  it("mỗi hiệu ứng có đủ khung hình, mỗi tiếng có tệp", () => {
    for (const name of EFFECTS) {
      const sheet = JSON.parse(readFileSync(new URL(`hieu_ung/${name}@2x.json`, assets), "utf8"));
      expect(sheet.animations[name], name).toHaveLength(FRAMES);
      expect(existsSync(new URL(`hieu_ung/${sheet.meta.image}`, assets)), name).toBe(true);
    }
    for (const name of Object.keys(SOUNDS)) expect(existsSync(new URL(`am_thanh/${name}.mp3`, assets)), name).toBe(true);
  });

  it("lệnh của từng tướng trỏ đúng hiệu ứng có thật", () => {
    const orders = new Set(GENERALS.map((g) => GENERAL[g].order));
    for (const [order, effect] of Object.entries(ORDER_EFFECT)) {
      expect(orders.has(order), order).toBe(true);
      expect(EFFECTS).toContain(effect);
    }
  });

  it("đồ nhận được bay đúng từ chỗ bấm tới ô tài nguyên", () => {
    const [from, to] = [{ x: 10, y: 300 }, { x: 400, y: 20 }];
    expect(onArc(from, to, 0.3, 0)).toEqual(from);
    const end = onArc(from, to, 0.3, 1);
    expect(end.x).toBeCloseTo(to.x);
    expect(end.y).toBeCloseTo(to.y);
  });
});
