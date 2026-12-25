import { expect, it } from "vitest";
import { FLAG, inLand, liveFlags } from "../src/index.ts";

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
