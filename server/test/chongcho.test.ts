import { describe, expect, it } from "vitest";
import { SITES } from "@game/shared";
import { Sites, type SiteState } from "../src/sites.ts";
import { terrainNow } from "./device.ts";

describe("đặt bãi và bầy thú", () => {
  it("không chỗ nào đè lên chỗ nào, mà vùng nhà vẫn đông", async () => {
    const { terrain, seed, radius } = await terrainNow();
    const all: SiteState[] = [...new Sites(terrain, seed, radius, 1).near(0, 0, radius)].filter((s) => s.content.kind !== "dock");
    const sites = new Sites(terrain, seed, radius, 1);
    expect(all.filter((s) => sites.crowded(s.x, s.y, sites.get(s.id)))).toEqual([]);
    const home = all.filter((s) => s.base !== undefined);
    expect(home.length).toBeGreaterThan((Math.PI * (radius ** 2 - SITES.homeRadius ** 2)) / 90);
  });
});
