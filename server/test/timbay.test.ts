import { describe, expect, it } from "vitest";
import { crowd, login } from "./device.ts";

describe("tìm bầy", () => {
  it("trả về bầy đúng cấp gần trại chính nhất trên phần đất đã mở, chỗ còn mây thì không tính", async () => {
    await crowd(1, ["TimBay", "sa_lu"]);
    // Một máy chưa nhìn đâu cả: máy chủ phải tự gửi chỗ tìm thấy xuống.
    const blind = await login("TimBay");
    // Máy còn lại nhìn cả bản đồ, nên có đủ mọi chỗ trên phần đất đã mở để so.
    const all = await login("TimBay");
    all.send({ t: "view", x0: -26, y0: -26, x1: 26, y1: 26 });
    await all.until(() => all.sites.size > 0);
    const { camp } = all.all("welcome")[0]!.player;
    const away = (s: { x: number; y: number }) => Math.hypot(s.x - camp.x, s.y - camp.y);
    let found = 0;
    for (let level = 1; level <= 15; level++) {
      blind.send({ t: "find", level });
      await blind.until(() => blind.all("found").length === level);
      const { id } = blind.all("found")[level - 1]!;
      const known = [...all.sites.values()].filter((s) => s.kind === "beast" && !s.alpha && s.level === level && !s.busy);
      if (!known.length) { expect(id).toBeNull(); continue; }
      found++;
      expect(away(blind.sites.get(id!)!)).toBe(Math.min(...known.map(away)));
    }
    expect(found).toBeGreaterThan(0);
    // Cấp cao thưa, quanh trại còn mây thì phải báo là chưa thấy.
    expect(found).toBeLessThan(15);

    // Bãi tài nguyên: cùng luật, thêm loại, và không tính bãi ngoài nước.
    // Máy chủ chỉ nhận 30 tin mỗi giây.
    await new Promise((done) => setTimeout(done, 1_100));
    let asked = 15;
    let nodes = 0;
    for (const good of ["luong", "go", "da", "quang"] as const) {
      for (let level = 1; level <= 5; level++) {
        blind.send({ t: "find", level, good });
        await blind.until(() => blind.all("found").length === asked + 1);
        const { id } = blind.all("found")[asked++]!;
        const known = [...all.sites.values()].filter((s) => s.kind === "node" && s.resource === good && s.level === level && !s.busy && !s.mine?.sea && !s.mine?.opensAt);
        if (!known.length) { expect(id).toBeNull(); continue; }
        nodes++;
        expect(away(blind.sites.get(id!)!)).toBe(Math.min(...known.map(away)));
      }
    }
    expect(nodes).toBeGreaterThan(0);
  }, 90_000);
});
