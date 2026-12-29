import { describe, expect, it } from "vitest";
import { clusters, type ServerList } from "@game/shared";
import { app } from "./device.ts";

describe("chọn thế giới", () => {
  it("xếp cụm mới lên trên, trong cụm thế giới mới lên trên", () => {
    const list = clusters([1, 2, 3, 4, 5, 6, 7].map((world) => ({ world })));
    expect(list.map((c) => [c.cluster, c.servers.map((s) => s.world)])).toEqual([[2, [7, 6]], [1, [5, 4, 3, 2, 1]]]);
  });

  it("danh sách cho người chơi có thế giới đang chạy", async () => {
    const { servers } = (await app.inject({ url: "/api/servers" })).json<ServerList>();
    expect(servers).toEqual([{ world: 1, day: 1, up: true, closed: [] }]);
  });
});
