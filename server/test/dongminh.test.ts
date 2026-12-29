import { describe, expect, it } from "vitest";
import { countTroops, type AllyState, type Report } from "@game/shared";
import { Device, clearFog, crowd, login, openGround, putArmy, reboot, sql } from "./device.ts";

const idOf = (d: Device) => d.all("welcome")[0]!.player.id;
const state = (d: Device): AllyState | null => d.all("alliance").at(-1)?.state ?? null;
const duel = (d: Device) => d.all("report").map((m) => m.report).find((r): r is Extract<Report, { kind: "duel" }> => r.kind === "duel");

describe("đồng minh", () => {
  it("mời và đồng ý thì đang đánh cũng dừng, sau đó không đánh được nhau; rời khối phải báo trước", async () => {
    const [an, dich] = await crowd(1, ["Anh", "sa_lu"], ["Dich", "lam_uoc"]) as [Device, Device];
    const spot = await openGround();
    let [a, d] = ["", ""];
    await reboot(async () => {
      a = await putArmy(idOf(an), spot.x + 1, spot.y, 3_000);
      d = await putArmy(idOf(dich), spot.x, spot.y, 3_000);
      await clearFog();
    });
    const [an1, dich1] = await Promise.all(["Anh", "Dich"].map(login)) as [Device, Device];
    for (const who of [an1, dich1]) {
      expect(await who.command({ t: "allyStarter" })).toBeNull();
      await who.until(() => state(who) !== null);
    }
    expect(await an1.command({ t: "march", unitId: a, x: spot.x, y: spot.y, raid: d })).toBeNull();
    await an1.until(() => an1.units.get(a)?.army?.task.kind === "duel", 40_000);
    // Kéo trận dài ra, coi như đang ở giữa chừng.
    await reboot(() => sql.query(`update units set army = jsonb_set(jsonb_set(army, '{task,since}', to_jsonb($1::bigint)), '{task,until}', to_jsonb($2::bigint)) where army->'task'->>'kind' = 'duel'`,
      [Date.now() - 3_600_000, Date.now() + 3_600_000]));
    const [an2, dich2] = await Promise.all(["Anh", "Dich"].map(login)) as [Device, Device];
    await an2.until(() => state(an2) !== null);
    await dich2.until(() => state(dich2) !== null);

    expect(await an2.command({ t: "allyPactOffer", ally: state(dich2)!.id })).toBeNull();
    await dich2.until(() => state(dich2)!.pact.offers.length === 1, 20_000);
    expect(await dich2.command({ t: "allyPactAnswer", ally: state(an2)!.id, accept: true })).toBeNull();
    await an2.until(() => duel(an2) !== undefined, 20_000);
    await dich2.until(() => duel(dich2) !== undefined, 20_000);
    const report = duel(an2)!;
    expect(report).toMatchObject({ truce: true, won: false });
    // Mới đánh một phần thì chỉ mất một phần, không vỡ trận.
    expect(countTroops(report.fallen)).toBeLessThan(countTroops(report.sent) / 2);
    expect(duel(dich2)).toMatchObject({ truce: true });
    await an2.until(() => state(an2)!.pact.allies.length === 1, 20_000);
    expect(await an2.command({ t: "march", unitId: a, x: spot.x, y: spot.y, raid: d })).toMatch(/đồng minh/);

    expect(await an2.command({ t: "allyPactLeave" })).toBeNull();
    await an2.until(() => state(an2)!.pact.leaveAt !== null, 20_000);
    expect(state(an2)!.pact.allies).toHaveLength(1);
  }, 120_000);

  it("phe khác vào chung liên minh thì không đánh nhau được", async () => {
    const [an, dich] = await crowd(1, ["Anh", "sa_lu"], ["Dich", "lam_uoc"]) as [Device, Device];
    const spot = await openGround();
    let [a, d] = ["", ""];
    await reboot(async () => {
      a = await putArmy(idOf(an), spot.x + 1, spot.y, 100);
      d = await putArmy(idOf(dich), spot.x, spot.y, 100);
      await clearFog();
    });
    const [an1, dich1] = await Promise.all(["Anh", "Dich"].map(login)) as [Device, Device];
    expect(await an1.command({ t: "allyStarter" })).toBeNull();
    await an1.until(() => state(an1) !== null);
    expect(await dich1.command({ t: "allyJoin", ally: state(an1)!.id })).toBeNull();
    await dich1.until(() => state(dich1) !== null);
    expect(await an1.command({ t: "march", unitId: a, x: spot.x, y: spot.y, raid: d })).toMatch(/cùng liên minh/);
  }, 60_000);

  it("cùng phe mà khác liên minh: vòng trong đánh được nhau", async () => {
    const [an, ban] = await crowd(1, ["Anh", "sa_lu"], ["BanCu", "sa_lu"]) as [Device, Device];
    const spot = await openGround();
    let [a, b] = ["", ""];
    await reboot(async () => {
      a = await putArmy(idOf(an), spot.x + 1, spot.y, 100);
      b = await putArmy(idOf(ban), spot.x, spot.y, 100);
      await clearFog();
    });
    const [an1, ban1] = await Promise.all(["Anh", "BanCu"].map(login)) as [Device, Device];
    expect(await ban1.command({ t: "march", unitId: b, x: spot.x + 1, y: spot.y, raid: a })).toBeNull();
    await an1.until(() => an1.units.get(a)?.army?.task.kind === "duel" || duel(an1) !== undefined, 40_000);
  }, 60_000);
});
