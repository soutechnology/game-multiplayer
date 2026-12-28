import { describe, expect, it } from "vitest";
import type { RankBoard, Report } from "@game/shared";
import { Device, crowd, login, reboot, sql } from "./device.ts";

const ask = async (d: Device, board: RankBoard, bracket: number | null = null) => {
  const before = d.all("ranks").length;
  d.send({ t: "ranks", board, faction: null, bracket });
  await d.until(() => d.all("ranks").length > before, 40_000);
  return d.all("ranks").at(-1)!;
};
const told = (d: Device) => d.all("report").map((r) => r.report).filter((r): r is Extract<Report, { kind: "note" }> => r.kind === "note" && r.text.startsWith("Mùa đã kết thúc"));
const GROW = "update camps set troops = '{\"vach_da:1\": 500}' where player_id = (select id from accounts where name = $1)";

describe("tổng kết mùa", () => {
  it("chưa hết mùa thì bảng vẫn chạy, chưa chốt", async () => {
    await crowd(1, ["Anh", "sa_lu"]);
    const an = await login("Anh");
    expect((await ask(an, "quan")).closedAt).toBeUndefined();
    expect((await sql.query("select count(*)::int as n from season_boards")).rows[0].n).toBe(0);
  });

  it("hết mùa thì chốt mọi loại bảng một lần, báo cho người chơi, sau đó số không đổi và không mất gì", async () => {
    await crowd(1, ["Anh", "sa_lu"], ["Binh", "lam_uoc"]);
    await reboot(async () => { await sql.query(GROW, ["Binh"]); await sql.query("update lands set opened_at = now() - interval '80 days'"); });
    const an = await login("Anh");
    await an.until(() => told(an).length === 1, 40_000);
    const quan = await ask(an, "quan");
    expect(quan.closedAt).toBeGreaterThan(0);
    expect(quan.rows[0]!.name).toBe("Tộc Binh");
    expect(quan.rows[0]!.score).toBe(500);
    for (const board of ["nguoi", "lien_minh"] as const) expect((await ask(an, board)).closedAt).toBe(quan.closedAt);
    // Cả năm người đều có Quây quần cấp 18 từ dữ liệu thử.
    expect((await ask(an, "nghe", 4)).rows).toHaveLength(2);
    expect((await ask(an, "tang_truong")).closedAt).toBeUndefined();

    await reboot(() => sql.query("update camps set troops = '{}'"));
    const again = await login("Anh");
    expect((await ask(again, "quan")).rows[0]!.score).toBe(500);
    expect((await sql.query("select count(*)::int as n from season_boards")).rows[0].n).toBe(8);
    expect((await sql.query("select count(*)::int as n from accounts")).rows[0].n).toBe(2);
  });
});
