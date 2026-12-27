import { describe, expect, it } from "vitest";
import { workPosts } from "../src/game/campPaths.ts";

const house = { x: 5, y: 5, size: 3 };

describe("chỗ đứng của thợ", () => {
  it("mỗi người một chỗ riêng, không ai đứng lên trên nhà", () => {
    const posts = workPosts(house, 18);
    expect(posts.length).toBeGreaterThanOrEqual(3);
    for (const [i, a] of posts.entries()) {
      expect(a.x > house.x && a.x < house.x + house.size && a.y < house.y + house.size).toBe(false);
      for (const b of posts.slice(i + 1)) expect(Math.hypot(a.x - b.x, a.y - b.y)).toBeGreaterThan(0.8);
    }
  });

  it("ai cũng quay mặt vào giữa nhà", () => {
    for (const { x, y, heading } of workPosts(house, 18)) {
      const [dx, dy] = [6.5 - x, 6.5 - y];
      expect((Math.cos(heading) * dx + Math.sin(heading) * dy) / Math.hypot(dx, dy)).toBeCloseTo(1);
    }
  });

  it("nhà sát mép đất thì bỏ chỗ nằm ngoài đất", () => {
    const posts = workPosts({ x: 0, y: 15, size: 3 }, 18);
    expect(posts.length).toBeGreaterThan(0);
    for (const { x, y } of posts) expect(x >= 0 && x < 18 && y >= 0 && y < 18).toBe(true);
  });
});
