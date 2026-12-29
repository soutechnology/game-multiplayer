import { describe, expect, it } from "vitest";
import { FLAG, claimAt, randomColor, garrisonMax, inLand, liveFlags, maxFlags, noLevels } from "../src/index.ts";

it("mất một cột ở giữa thì phần đất phía sau tắt, cột gốc mới thì tự đứng được", () => {
  const at = (x: number, anchor = false, readyAt = 0) => ({ x, y: 0, anchor, readyAt });
  const [root, middle, far] = [at(0, true), at(FLAG.link), at(FLAG.link * 2)] as const;
  expect(liveFlags([far, middle, root], 1)).toHaveLength(3);
  expect(liveFlags([root, far], 1)).toEqual([root]);
  expect(liveFlags([root, { ...far, anchor: true }], 1)).toHaveLength(2);
  expect(liveFlags([root, at(FLAG.link, false, 5)], 1)).toEqual([root]);
  expect(inLand([root], FLAG.radius, 0)).toBe(true);
  expect(inLand([root], FLAG.radius + 1, 0)).toBe(false);
});

describe("địa bàn và cấp liên minh", () => {
  const at = (id: string, x: number, since: number) => ({ id, x, y: 0, since });
  it("đất chồng nhau thuộc về cột cắm trước", () => {
    const older = at("a", 0, 1), newer = at("b", FLAG.foreignGap, 2);
    expect(claimAt([newer, older], 10, 0)).toBe(older);
    expect(claimAt([newer, older], FLAG.foreignGap + 5, 0)).toBe(newer);
    expect(claimAt([older], 100, 0)).toBeUndefined();
  });
  it("lên cấp thì thêm cờ và thêm chỗ trong thành, cấp 1 không bị hụt cờ", () => {
    expect(maxFlags(noLevels())).toBe(FLAG.baseCount);
    expect(maxFlags({ ...noLevels(), cap: 2, cam_co: 1 })).toBe(FLAG.baseCount + 10);
    expect(garrisonMax({ ...noLevels(), cap: 2 })).toBe(FLAG.garrison + 2 * FLAG.garrisonPerCap);
  });
  it("màu liên minh bốc ngẫu nhiên, không trùng và đủ sáng tối để nhìn", () => {
    const taken: number[] = [];
    for (let i = 0; i < 40; i++) taken.push(randomColor(taken));
    expect(new Set(taken).size).toBe(40);
    for (const c of taken) {
      const parts = [c >> 16, (c >> 8) & 255, c & 255];
      const light = (Math.max(...parts) + Math.min(...parts)) / 510;
      expect(light).toBeGreaterThan(0.36);
      expect(light).toBeLessThan(0.62);
    }
  });
});
