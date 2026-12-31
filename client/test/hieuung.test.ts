import { existsSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { GENERALS, GENERAL, type BattleView } from "@game/shared";
import { SOUNDS, takesOf, type Sound } from "../src/fx/audio.ts";
import { EFFECTS, FRAMES } from "../src/fx/effects.ts";
import { popAt } from "../src/fx/numbers.ts";
import { onArc } from "../src/fx/overlay.ts";
import { FrameWatch, Quality, guessLevel, type Level } from "../src/fx/quality.ts";
import { battleAt, healthShare, routed } from "../src/game/battleClock.ts";
import { ORDER_FX } from "../src/game/battleFx.ts";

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
    const weak = new FrameWatch();
    expect(Array.from({ length: 180 }, () => weak.feed(60)).filter(Boolean)).toHaveLength(1);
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
    for (const name of (Object.keys(SOUNDS) as Sound[]).flatMap(takesOf)) expect(existsSync(new URL(`am_thanh/${name}.mp3`, assets)), name).toBe(true);
  });

  it("lệnh của từng tướng trỏ đúng hiệu ứng có thật", () => {
    const orders = GENERALS.map((g) => GENERAL[g].order);
    expect(Object.keys(ORDER_FX).sort()).toEqual([...orders].sort());
    // Lệnh nào cũng có hiệu ứng riêng, không mượn cột lửa lên cấp nhà.
    for (const [order, fx] of Object.entries(ORDER_FX))
      for (const effect of [fx.self, fx.hit ?? fx.self]) {
        expect(EFFECTS, order).toContain(effect);
        expect(effect, order).not.toBe("nang_cap");
      }
  });

  it("mỗi tướng một dáng chiêu riêng, không hai tướng nào giống nhau", () => {
    const looks = Object.values(ORDER_FX).map((fx) => JSON.stringify([fx.self, fx.tint, fx.shot, fx.hit]));
    expect(new Set(looks).size).toBe(looks.length);
  });

  it("chiêu đánh địch thì có đòn bay sang rồi nổ ở đó, chiêu cứu quân mình thì không", () => {
    for (const g of GENERALS) {
      const fx = ORDER_FX[GENERAL[g].order]!;
      // Đèn Về cứu quân mình, không nhắm vào ai.
      expect(fx.shot !== undefined, g).toBe(g !== "le_hai_trieu");
      expect(fx.hit !== undefined, g).toBe(g !== "le_hai_trieu");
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

describe("Số máu và thanh máu trong trận", () => {
  const battle = { start: [100, 80], history: [[90, 60], [80, 40]] } as BattleView;

  it("thanh máu chảy liên tục giữa hai đòn, còn số quân nhảy theo từng đòn", () => {
    const at = (ms: number) => battleAt(battle, 0, 1_500, ms);
    const flow = Array.from({ length: 16 }, (_, i) => at(i * 100).flow[1]);
    for (let i = 1; i < flow.length; i++) expect(flow[i]!).toBeLessThan(flow[i - 1]!);
    expect(flow.at(-1)).toBeCloseTo(40);
    expect(new Set(Array.from({ length: 16 }, (_, i) => at(i * 100).counts[1])).size).toBeLessThan(6);
    expect(at(99_000).flow).toEqual([80, 40]);
  });

  it("cộng số máu của mọi đòn đúng bằng số quân mất", () => {
    let [seen, sum] = [0, 0];
    for (let ms = 0; ms <= 1_500; ms += 10) {
      const { strike, lost } = battleAt(battle, 0, 1_500, ms);
      if (strike > seen) sum += lost[1];
      seen = strike;
    }
    expect(sum).toBe(40);
  });

  it.each([
    ["vỡ trận ngay trong một nhịp", [[95, 0]]],
    ["tụt quá nửa ở nhịp cuối", [[98, 60], [96, 45], [94, 5]]],
    ["còn bị giữ lại đánh thêm dù đã quá mốc vỡ trận", [[95, 38], [90, 20]]],
  ] as const)("bên thua chỉ bị ghi vỡ trận đúng lúc trận xong, thanh máu khớp số quân: %s", (_, history) => {
    const fought = { start: [100, 80], history } as unknown as BattleView;
    const at = (ms: number) => {
      const m = battleAt(fought, 0, 4_000, ms);
      return { bar: healthShare(m.flow[1], 80), fled: routed({ count: m.flow[1], start: 80, end: m.end[1] }, { count: m.flow[0], start: 100, end: m.end[0] }), left: m.flow[1] };
    };
    for (let ms = 0; ms < 4_000; ms += 100) expect(at(ms).fled).toBe(false);
    expect(at(4_000).fled).toBe(true);
    expect(at(4_000).bar).toBeCloseTo(at(4_000).left / 80);
  });

  it("bên thắng xuống quá mốc vì giữ quân giỏi thì không bị ghi vỡ trận", () => {
    expect(routed({ count: 47, start: 100, end: 47 }, { count: 20, start: 100, end: 20 })).toBe(false);
  });

  it("con số bật to ra rồi trôi lên và mờ đi", () => {
    expect(popAt(0.12).scale).toBeGreaterThan(1.4);
    expect(popAt(0.6).scale).toBeCloseTo(1);
    expect(popAt(0.9).rise).toBeGreaterThan(popAt(0.3).rise);
    expect(popAt(1).alpha).toBe(0);
  });
});
