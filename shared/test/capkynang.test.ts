import { describe, expect, it } from "vitest";
import { SKILL_MAX, nextSkillText } from "../src/index.ts";

describe("Cấp kế của kỹ năng tướng", () => {
  it("nói rõ con số ở cấp kế, lệnh tướng không lặp lại tên lệnh", () => {
    // Nâng Cánh: 10% ở cấp 5, cấp 1 bằng một nửa, mỗi cấp thêm một phần tám.
    expect(nextSkillText("ta_nhiet_van", 0, 1)).toBe("Quân mình chịu thêm được 6,3% quân gục rồi mới vỡ trận, trong 3 nhịp.");
    expect(nextSkillText("ta_nhiet_van", 1, 1)).toContain("4%");
  });

  it("cấp cao nhất thì không còn cấp kế", () => {
    expect(nextSkillText("ta_nhiet_van", 0, SKILL_MAX)).toBeNull();
  });

  it("lên cấp mà không đổi gì thì trả về chuỗi rỗng", () => {
    // Thả Neo chỉ có giữ chân hay không, không có con số nào tăng theo cấp.
    expect(nextSkillText("trinh_bach_lang", 0, 1)).toBe("");
    expect(nextSkillText("vong_trieu", 1, 1)).toBe("");
  });
});
