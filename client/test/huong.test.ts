import { describe, expect, it } from "vitest";
import type { Texture } from "pixi.js";
import { frameOf, type Model } from "../src/game/actor.ts";

const TRAI = 4;
const PHAI = 0;
const model = (...names: string[]): Model => ({ body: Object.fromEntries(names.map((n) => [n, {} as Texture])), tint: {}, left: "xong" });

describe("khung hình theo hướng", () => {
  it("quay phải thì dùng thẳng hình hướng phải", () => {
    expect(frameOf(model(), "vach_da", "di", PHAI, 3)).toEqual({ name: "vach_da_di_d_03", flip: 1 });
  });
  it("quay trái thì dùng hình chụp riêng, không lật gương nên bóng không ngả ngược", () => {
    expect(frameOf(model("vach_da_di_t_03"), "vach_da", "di", TRAI, 3)).toEqual({ name: "vach_da_di_t_03", flip: 1 });
    expect(frameOf(model("vach_da_di_tn_03"), "vach_da", "di", TRAI - 1, 3)).toEqual({ name: "vach_da_di_tn_03", flip: 1 });
    expect(frameOf(model("vach_da_di_tb_03"), "vach_da", "di", TRAI + 1, 3)).toEqual({ name: "vach_da_di_tb_03", flip: 1 });
  });
  it("chưa có hình hướng trái thì lật gương hình hướng phải", () => {
    expect(frameOf(model(), "vach_da", "di", TRAI, 3)).toEqual({ name: "vach_da_di_d_03", flip: -1 });
  });
});
