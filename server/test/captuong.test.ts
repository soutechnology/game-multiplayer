import { describe, expect, it } from "vitest";
import { crowd, login, reboot, sql } from "./device.ts";

describe("cặp tướng cài sẵn", () => {
  it("lưu, giữ qua lần bật lại, và từ chối danh sách quá số ô", async () => {
    await crowd(1, ["CapTuong", "lam_uoc"]);
    await reboot(async () => {});
    const device = await login("CapTuong");
    const chief = Object.keys(device.camp.leaders.owned)[0]!;
    expect(await device.command({ t: "leaderPairs", pairs: [{ chief }] })).toBeNull();
    await device.until(() => device.camp.leaders.pairs.length === 1);
    expect(await device.command({ t: "leaderPairs", pairs: [{ chief }, { chief, deputy: "cat_tham" }] })).toMatch(/Bậc Trại|chưa có/);
    await reboot(async () => {});
    expect((await login("CapTuong")).camp.leaders.pairs).toEqual([{ chief }]);
    // Trại lưu trước bản này chưa có danh sách cặp.
    await reboot(() => sql.query("update camps set leaders = leaders - 'pairs'"));
    expect((await login("CapTuong")).camp.leaders.pairs).toEqual([]);
  });
});
