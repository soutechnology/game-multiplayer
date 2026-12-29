import { describe, expect, it } from "vitest";
import { NEARBY, beastSide, fight, fightGroup, type Report } from "@game/shared";
import { Sites } from "../src/sites.ts";
import { Device, clearFog, crowd, login, openGround, putArmy, reboot, sql, terrainNow } from "./device.ts";

const idOf = (d: Device) => d.all("welcome")[0]!.player.id;
const reports = <K extends Report["kind"]>(who: Device, kind: K) => who.all("report").map((m) => m.report).filter((r): r is Extract<Report, { kind: K }> => r.kind === kind);
const army = (count: number) => ({ troops: { "sao_vot:1": count } });

describe("đánh hội đồng", () => {
  it("đạo thứ hai tới bầy thú đang đánh thì nhập trận, cộng đòn và chia thưởng", async () => {
    const [an] = await crowd(1, ["Anh", "sa_lu"]) as [Device];
    const { terrain, seed, radius } = await terrainNow();
    const { camp } = an.all("welcome")[0]!.player;
    const beast = [...new Sites(terrain, seed, radius, 1).near(camp.x, camp.y, 400)].find((s) => s.content.kind === "beast" && s.level === 3 && Math.hypot(s.x - camp.x, s.y - camp.y) > NEARBY.reach && terrain.onMainland(s.x + 2, s.y) && terrain.onMainland(s.x - 2, s.y))!;
    // Chỉ lấy bầy ngoài tầm trại: bầy gần trại được máy chủ nâng cấp, không còn là cấp 3 như bài này tính.
    const content = beast.content as Extract<typeof beast.content, { kind: "beast" }>;
    const herd = beastSide(content.beast, beast.level);
    // Số lính mà một đạo đánh riêng thì thua, hai đạo cùng đánh thì thắng.
    let n = 10;
    while (!fightGroup([{ side: army(n), join: 0 }, { side: army(n), join: 0 }], herd, undefined).parties[0]!.won) n += 5;
    n += 10;
    expect(fight(army(n), herd, undefined).won).toBe(false);
    let [a, b] = ["", ""];
    await reboot(async () => {
      await sql.query("insert into tunings (id, admin_name, note, body, at) values (1, 'thu', '', $1, now())", [JSON.stringify({ time: { beast: { beat: 2, min: 20, max: 40 } } })]);
      a = await putArmy(idOf(an), beast.x + 2, beast.y, n);
      b = await putArmy(idOf(an), beast.x - 2, beast.y, n);
      await clearFog();
    });
    const an2 = await login("Anh");
    expect(await an2.command({ t: "march", unitId: a, x: beast.x, y: beast.y })).toBeNull();
    await an2.until(() => an2.units.get(a)?.army?.task.kind === "fight" && (an2.units.get(a)!.army!.task as { until: number | null }).until !== null);
    expect(await an2.command({ t: "march", unitId: b, x: beast.x, y: beast.y })).toBeNull();
    await an2.until(() => reports(an2, "note").some((r) => r.text.includes("đánh hội đồng")), 15_000);
    await an2.until(() => reports(an2, "battle").length === 2, 45_000);
    const [first, second] = reports(an2, "battle");
    expect([first!.won, second!.won]).toEqual([true, true]);
    const { rows } = await sql.query("select won from battle_log");
    expect(rows).toEqual([{ won: true }, { won: true }]);
  }, 90_000);

  it("đạo tới sau đánh cùng một đạo người chơi đang bị đánh, quân hai bên tính chung một trận", async () => {
    const [an, ban, dich] = await crowd(1, ["Anh", "sa_lu"], ["Ban", "sa_lu"], ["Dich", "lam_uoc"]) as [Device, Device, Device];
    const spot = await openGround();
    let [a, b, d] = ["", "", ""];
    await reboot(async () => {
      a = await putArmy(idOf(an), spot.x + 2, spot.y, 700);
      b = await putArmy(idOf(ban), spot.x - 2, spot.y, 700);
      d = await putArmy(idOf(dich), spot.x, spot.y, 1_000);
      await sql.query("insert into tunings (id, admin_name, note, body, at) values (1, 'thu', '', $1, now())", [JSON.stringify({ time: { field: { beat: 2, min: 20, max: 40 } } })]);
      await clearFog();
    });
    const [an2, ban2, dich2] = await Promise.all(["Anh", "Ban", "Dich"].map(login)) as [Device, Device, Device];
    expect(await an2.command({ t: "march", unitId: a, x: spot.x, y: spot.y, raid: d })).toBeNull();
    await an2.until(() => an2.units.get(a)?.army?.task.kind === "duel");
    expect(await ban2.command({ t: "march", unitId: b, x: spot.x, y: spot.y, raid: d })).toBeNull();
    await ban2.until(() => ban2.units.get(b)?.army?.task.kind === "duel", 15_000);
    await dich2.until(() => reports(dich2, "duel").length === 1, 45_000);
    await an2.until(() => reports(an2, "duel").length === 1, 10_000);
    await ban2.until(() => reports(ban2, "duel").length === 1, 10_000);
    expect(reports(dich2, "duel")[0]).toMatchObject({ won: false, enemy: 1_400 });
    expect([reports(an2, "duel")[0]!.won, reports(ban2, "duel")[0]!.won]).toEqual([true, true]);
  }, 90_000);
});
