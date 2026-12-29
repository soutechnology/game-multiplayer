import { describe, expect, it } from "vitest";
import type { AllyState } from "@game/shared";
import { Device, crowd, login, reboot, sql } from "./device.ts";

const idOf = (d: Device) => d.all("welcome")[0]!.player.id;
const state = (d: Device): AllyState | null => d.all("alliance").at(-1)?.state ?? null;
const points = (craft: string, n: number) => sql.query("update camps set craft = jsonb_set(craft, $1, $2)", [`{points,${craft}}`, String(n)]);

describe("năm nghề và Bậc Trại", () => {
  it("dọn bãi được điểm mỗi ngày một lần; đủ điểm mới lên Bậc Trại; người khác thấy bậc mới; khởi động lại vẫn còn", async () => {
    const [an] = await crowd(1, ["Anh", "sa_lu"]) as [Device];
    expect(an.all("welcome")[0]!.crafts.points.don_bai).toBe(5);
    expect(await an.command({ t: "tidy" })).toMatch(/đã dọn xong/);
    expect(await an.command({ t: "carve", craft: "hai_luom" })).toMatch(/điểm Hái lượm/);
    await reboot(() => sql.query("update camps set buildings = jsonb_set(jsonb_set(buildings, '{ruong,level}', '1'), '{mo_da,level}', '1')"));
    const an2 = await login("Anh");
    expect(await an2.command({ t: "tidy" })).toBeNull();
    // Hai bãi, mỗi bãi 5 điểm, gấp đôi trong ba ngày đầu.
    expect(an2.camp.craft.points.hai_luom).toBe(20);
    expect(an2.camp.stats.tidied).toBe(1);
    expect(await an2.command({ t: "tidy" })).toMatch(/đã dọn xong/);

    await reboot(() => points("hai_luom", 5_000));
    const an3 = await login("Anh");
    const food = an3.camp.resources.luong;
    expect(await an3.command({ t: "carve", craft: "hai_luom" })).toBeNull();
    expect(an3.camp.craft.ranks).toMatchObject({ hai_luom: 1, quay_quan: 18 });
    expect(an3.camp.craft.points.hai_luom).toBeLessThan(5_000);
    expect(an3.camp.resources.luong).toBeLessThan(food);
    await reboot(async () => {});
    expect((await login("Anh")).camp.craft.ranks.hai_luom).toBe(1);
  }, 60_000);

  it("chọn nét riêng theo mốc, đổi được một lần; trại cũ chia lại cấp nghề được một lần", async () => {
    const [an] = await crowd(1, ["Anh", "sa_lu"]) as [Device];
    expect(await an.command({ t: "quirk", quirk: "lung_deo" })).toMatch(/Bậc Trại 25/);
    expect(await an.command({ t: "quirk", quirk: "bep_lua" })).toBeNull();
    expect(await an.command({ t: "quirk", quirk: "tay_kheo" })).toBeNull();
    expect(an.camp.craft.quirks).toEqual(["tay_kheo"]);
    expect(await an.command({ t: "quirk", quirk: "bep_lua" })).toMatch(/một lần/);
    const ranks = { hai_luom: 9, san_danh: 9, che_tac: 0, do_duong: 0, quay_quan: 0 };
    expect(await an.command({ t: "resplit", ranks })).toMatch(/đã chia lại/);
    await reboot(() => sql.query("update camps set craft = craft || '{\"resplit\": true}'"));
    const an2 = await login("Anh");
    expect(await an2.command({ t: "resplit", ranks: { ...ranks, hai_luom: 10 } })).toMatch(/đúng bằng 18/);
    expect(await an2.command({ t: "resplit", ranks })).toBeNull();
    expect(an2.camp.craft).toMatchObject({ ranks, resplit: false });
  }, 60_000);

  it("giúp đồng minh thì việc của họ nhanh hơn, mỗi người giúp một việc một lần, và được điểm Quây quần", async () => {
    const [an, binh] = await crowd(1, ["Anh", "sa_lu"], ["Binh", "sa_lu"]) as [Device, Device];
    expect(await an.command({ t: "allyCreate", name: "Người Giữ Lửa", tag: "lua" })).toBeNull();
    await an.until(() => state(an) !== null);
    expect(await binh.command({ t: "allyJoin", ally: state(an)!.id })).toBeNull();
    expect(await binh.command({ t: "allyHelp" })).toMatch(/chưa có việc nào/);
    expect(await an.command({ t: "train", barracks: "trai_bo", branch: "vach_da", tier: 1, count: 200 })).toBeNull();
    await binh.until(() => state(binh)?.helpEnds.length === 1);
    expect(state(an)!.helpEnds).toEqual([]);
    const before = an.camp.jobs[0]!.endAt;
    const had = binh.camp.craft.points.quay_quan;
    expect(await binh.command({ t: "allyHelp" })).toBeNull();
    await an.until(() => an.camp.jobs[0]!.endAt < before);
    expect(before - an.camp.jobs[0]!.endAt).toBe(30_000);
    expect(an.camp.jobs[0]!.helpers).toEqual([idOf(binh)]);
    expect(binh.camp.craft.points.quay_quan).toBe(had + 4);
    expect(await binh.command({ t: "allyHelp" })).toMatch(/chưa có việc nào/);

    // Chủ việc hủy thì đồng minh được báo lại, nút Giúp không còn sáng cho một việc đã mất.
    expect(await an.command({ t: "cancel", jobId: an.camp.jobs[0]!.id })).toBeNull();
    expect(await an.command({ t: "train", barracks: "trai_bo", branch: "vach_da", tier: 1, count: 200 })).toBeNull();
    await binh.until(() => state(binh)?.helpEnds.length === 1, 15_000);
    expect(await an.command({ t: "cancel", jobId: an.camp.jobs[0]!.id })).toBeNull();
    await binh.until(() => state(binh)?.helpEnds.length === 0, 15_000);
  }, 60_000);

  it("luyện xong một mẻ và đi dò đường đều có điểm nghề", async () => {
    await crowd(1, ["Anh", "sa_lu"]);
    await reboot(async () => {}, 200);
    const an = await login("Anh");
    const [crafted, scouted] = [an.camp.craft.points.che_tac, an.camp.craft.points.do_duong];
    expect(await an.command({ t: "train", barracks: "trai_bo", branch: "vach_da", tier: 1, count: 250 })).toBeNull();
    const scout = an.unit("scout");
    // Đi ra ngoài phần đã thấy, hướng nào cũng còn mây.
    expect(await an.command({ t: "march", unitId: scout.id, x: Math.floor(scout.x * 0.8), y: Math.floor(scout.y * 0.8) })).toBeNull();
    await an.until(() => an.camp.craft.points.che_tac > crafted, 15_000);
    await an.until(() => an.camp.craft.points.do_duong > scouted, 15_000);
  }, 60_000);
});
