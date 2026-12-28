import { describe, expect, it } from "vitest";
import { PROFILE, canKick, canPromote, labelProblem } from "../src/index.ts";

describe("tên, ký hiệu và cấp bậc liên minh", () => {
  it("nói rõ vì sao ký hiệu chưa dùng được", () => {
    const tag = (text: string) => labelProblem(text, "ký hiệu", PROFILE.tag);
    expect(tag("LUA")).toBeNull();
    expect(tag("  ")).toMatch(/Hãy nhập/);
    expect(tag("A")).toMatch(/ít nhất 2/);
    expect(tag("LUAHONG")).toBe("Ký hiệu dài tối đa 4 ký tự, đang có 7.");
    expect(tag("A-B")).toMatch(/chỉ được gồm/);
  });
  it("phó chỉ đổi bậc trong ba bậc thấp nhất, không ai động được người trên mình", () => {
    expect(canPromote("pho", "thanh_vien", "r3")).toBe(true);
    expect(canPromote("pho", "r3", "pho")).toBe(false);
    expect(canPromote("chu", "pho", "chu")).toBe(true);
    expect(canPromote("r3", "thanh_vien", "r2")).toBe(false);
    expect(canKick("pho", "r3")).toBe(true);
    expect(canKick("pho", "pho")).toBe(false);
    expect(canKick("r3", "thanh_vien")).toBe(false);
  });
});
