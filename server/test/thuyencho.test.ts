import { randomUUID } from "node:crypto";
import { describe, expect, it } from "vitest";
import { FERRY, Tile, marchPace, type Report } from "@game/shared";
import type { Terrain } from "../src/terrain.ts";
import { clearFog, crowd, login, reboot, sql, terrainNow, type Device } from "./device.ts";

const pace = 20_000;
const idOf = (device: Device) => device.all("welcome")[0]!.player.id;
const notes = (device: Device) => device.all("report").map((r) => r.report).filter((r): r is Extract<Report, { kind: "note" }> => r.kind === "note").map((r) => r.text);
const rich = (name: string) => sql.query(`update camps set craft = jsonb_set(craft, '{ranks,do_duong}', '14'), wood = 100000, stone = 100000, food = 100000 where player_id = (select id from accounts where name = $1)`, [name]);
async function put(owner: string, kind: string, x: number, y: number, troops: Record<string, number>, extra: object = {}): Promise<string> {
  const id = randomUUID();
  const army = { troops, wounded: {}, task: { kind: "hold" }, load: null, food: 1e6, fedAt: Date.now(), ...extra };
  await sql.query("insert into units (id, player_id, kind, x, y, march, army) values ($1, $2, $3, $4, $5, null, $6)", [id, owner, kind, x + 0.5, y + 0.5, JSON.stringify(army)]);
  return id;
}
/** Một ô đất dựng bến được ở biên viễn, kèm ô nước thuyền đậu. */
function riverside(terrain: Terrain): { land: [number, number]; water: [number, number] } {
  const water = (x: number, y: number) => terrain.onSea(x, y) && !terrain.passable(x, y);
  for (const { berth } of terrain.docks) {
    const k = 330 / Math.hypot(...berth);
    const land = terrain.nearest(Math.round(berth[0] * k), Math.round(berth[1] * k), (x, y) => terrain.onMainland(x, y) && terrain.tile(x, y) !== Tile.Bridge && terrain.nearest(x, y, water, FERRY.shore) !== null, 30);
    if (land) return { land, water: terrain.nearest(...land, water, FERRY.shore)! };
  }
  throw new Error("không có bờ nước");
}
const boat = (max: number) => ({ ferry: { hp: max, max, readyAt: 0 } });
const ferries = (device: Device) => [...device.units.values()].filter((u) => u.kind === "ferry");

describe("thuyền chở quân", () => {
  it("dựng bến, đóng tối đa hai thuyền, chở cả đạo không giới hạn lính rồi đổ lên bờ", async () => {
    await crowd(1, ["ChuBen", "hai_dang"]);
    await reboot(async () => { await clearFog(); await rich("ChuBen"); }, pace);
    const device = await login("ChuBen");
    const { terrain } = await terrainNow();
    const { land, water } = riverside(terrain);
    expect(await device.command({ t: "ferryBuild" })).toMatch(/Bến Chở Quân/);
    const home = device.all("welcome")[0]!.player.camp;
    expect(await device.command({ t: "wharfBuild", x: home.x, y: home.y + 3 })).toMatch(/ngoài vùng nhà/);
    expect(await device.command({ t: "wharfBuild", x: land[0], y: land[1] })).toBeNull();
    expect(device.all("wharf").at(-1)!.wharf).toMatchObject({ x: land[0], y: land[1] });
    await new Promise((r) => setTimeout(r, 300));
    for (let i = 0; i < FERRY.max; i++) {
      expect(await device.command({ t: "ferryBuild" })).toBeNull();
      await new Promise((r) => setTimeout(r, 300));
    }
    expect(await device.command({ t: "ferryBuild" })).toMatch(/2 Thuyền Chở Quân/);
    expect(ferries(device)).toHaveLength(2);

    let army = "";
    await reboot(async () => { army = await put(idOf(device), "army", land[0], land[1], { "vach_da:1": 5000 }); await sql.query("update camps set away = away + 5000"); });
    const after = await login("ChuBen");
    const [ferry] = ferries(after);
    expect(Math.hypot(ferry!.x - water[0] - 0.5, ferry!.y - water[1] - 0.5)).toBeLessThan(3);
    expect(await after.command({ t: "board", unitId: army, fleet: ferry!.id })).toBeNull();
    expect(after.units.get(ferry!.id)!.army!.cargo!.troops).toEqual({ "vach_da:1": 5000 });
    expect(after.all("ferryTransfer").at(-1)?.transfer).toMatchObject({
      kind: "board", unitId: army, branch: "vach_da",
      from: { x: land[0] + 0.5, y: land[1] + 0.5 }, to: { x: ferry!.x, y: ferry!.y },
    });
    expect(await after.command({ t: "land", unitId: ferry!.id, x: land[0], y: land[1] })).toBeNull();
    const landed = [...after.units.values()].find((u) => u.kind === "army")!;
    expect(landed.army).toMatchObject({ troops: { "vach_da:1": 5000 }, crossed: true });
    expect(after.all("ferryTransfer").at(-1)?.transfer).toMatchObject({
      kind: "land", unitId: landed.id, branch: "vach_da",
      from: { x: ferry!.x, y: ferry!.y }, to: { x: landed.x, y: landed.y },
    });
    expect(ferries(after)).toHaveLength(2);
  }, 60_000);

  it("điều thuyền tới ô nhà bến thì cập đúng ô nước bên cạnh", async () => {
    const [owner] = await crowd(1, ["ChuBen", "hai_dang"]) as [Device];
    const { terrain } = await terrainNow();
    const { land, water } = riverside(terrain);
    const start = terrain.nearest(...water, (x, y) => Math.abs(x - water[0]) + Math.abs(y - water[1]) === 1 && terrain.onSea(x, y), 1)!;
    const dock = terrain.docks.find((d) => d.faction === "hai_dang")!;
    let ferry = "";
    let atDock = "";
    await reboot(async () => {
      await clearFog();
      await sql.query("insert into wharves (id, player_id, x, y, ready_at, hp, max_hp) values ($1, $2, $3, $4, now(), 300, 300)", [randomUUID(), idOf(owner), ...land]);
      ferry = await put(idOf(owner), "ferry", ...start, {}, { ferry: { hp: 1400, max: 2000, readyAt: 0 } });
      atDock = await put(idOf(owner), "ferry", ...dock.berth, {}, boat(2_000));
    });
    const device = await login("ChuBen");
    const dry = terrain.nearest(...land, (x, y) => (x !== land[0] || y !== land[1]) && !terrain.onSea(x, y), 3)!;
    expect(await device.command({ t: "march", unitId: ferry, x: dry[0], y: dry[1] })).toMatch(/Biển Sâu/);
    expect(await device.command({ t: "recall", unitId: ferry })).toBeNull();
    const returning = device.units.get(ferry)!.march!;
    expect(returning.speed).toBeCloseTo(FERRY.speed * marchPace(1));
    expect(returning.path.at(-1)).toEqual([water[0] + 0.5, water[1] + 0.5]);
    for (const [x, y] of returning.path) expect(terrain.onSea(Math.floor(x), Math.floor(y))).toBe(true);
    await device.until(() => !device.units.get(ferry)?.march);
    expect(device.units.get(ferry)?.army?.ferry?.hp).toBe(2000);
    for (const [id, [x, y], [bx, by]] of [
      [ferry, land, water], [atDock, [dock.x, dock.y], dock.berth],
    ] as const) {
      expect(await device.command({ t: "march", unitId: id, x, y })).toBeNull();
      await device.until(() => {
        const boat = device.units.get(id);
        return boat?.x === bx + 0.5 && boat.y === by + 0.5 && !boat.march;
      });
    }
  });

  it("chiến thuyền địch bắt gặp thì đánh chìm, mất cả quân, tướng và trang bị", async () => {
    const [an, dich] = await crowd(1, ["Anh", "sa_lu"], ["Dich", "lam_uoc"]) as [Device, Device];
    const { terrain } = await terrainNow();
    const { water } = riverside(terrain);
    let ferry = "";
    await reboot(async () => {
      await clearFog();
      ferry = await put(idOf(an), "ferry", ...water, {}, { ...boat(2_000), cargo: { troops: { "vach_da:1": 100 }, wounded: {}, leaders: { chief: "kieu_thanh_moc" } } });
      await put(idOf(dich), "army", ...water, { "be_lao:1": 200 });
      await sql.query(`update camps set away = away + 100, leaders = jsonb_set(jsonb_set(leaders, '{gear,worn}', '{"kieu_thanh_moc":{"vu_khi":"quy"}}'), '{owned,kieu_thanh_moc}', '{"level":5,"xp":0,"skills":[1,0,0],"hp":{"value":100,"at":0,"rate":0},"heldUntil":0}') where player_id = $1`, [idOf(an)]);
    });
    const a = await login("Anh");
    await a.until(() => !a.units.has(ferry), 30_000);
    expect(notes(a).join("\n")).toMatch(/đánh chìm/);
    expect(a.camp.leaders.owned.kieu_thanh_moc).toBeUndefined();
    expect(a.camp.leaders.fallen.kieu_thanh_moc).toBeDefined();
    expect(a.camp.leaders.gear.worn.kieu_thanh_moc).toBeUndefined();
    expect((await sql.query("select away from camps where player_id = $1", [idOf(an)])).rows[0].away).toBe(0);
  }, 60_000);

  it("người cùng liên minh đi ngang thì không đánh", async () => {
    const [an, ban] = await crowd(1, ["Anh", "sa_lu"], ["BanBe", "sa_lu"]) as [Device, Device];
    const { terrain } = await terrainNow();
    const { water } = riverside(terrain);
    await reboot(async () => { await clearFog(); });
    const chief = await login("Anh");
    const friend = await login("BanBe");
    expect(await chief.command({ t: "allyCreate", name: "Người Giữ Lửa", tag: "lua" })).toBeNull();
    await chief.until(() => chief.all("alliance").some((m) => m.state !== null));
    expect(await friend.command({ t: "allyJoin", ally: chief.all("alliance").at(-1)!.state!.id })).toBeNull();
    // Liên minh tự nhận thì lệnh duyệt bị từ chối, không sao.
    await chief.command({ t: "allyAnswer", player: idOf(ban), accept: true });
    let ferry = "";
    await reboot(async () => {
      ferry = await put(idOf(an), "ferry", ...water, {}, boat(2_000));
      await put(idOf(ban), "army", ...water, { "be_lao:1": 500 });
    });
    const a = await login("Anh");
    await new Promise((r) => setTimeout(r, 2_500));
    expect(a.units.get(ferry)!.army!.ferry).toMatchObject({ hp: 2_000 });
    expect(a.units.get(ferry)!.army!.ferry!.hunters).toBeUndefined();
  }, 60_000);

  it("quân địch phá sập bến, thuyền vẫn còn, dựng lại được", async () => {
    const [an, dich] = await crowd(1, ["Anh", "sa_lu"], ["Dich", "lam_uoc"]) as [Device, Device];
    const { terrain } = await terrainNow();
    const { land, water } = riverside(terrain);
    let [ferry, raiders] = ["", ""];
    await reboot(async () => {
      await clearFog();
      await rich("Anh");
      await sql.query("insert into wharves (id, player_id, x, y, ready_at, hp, max_hp) values ($1, $2, $3, $4, now(), 300, 300)", [randomUUID(), idOf(an), ...land]);
      ferry = await put(idOf(an), "ferry", ...water, {}, boat(2_000));
      raiders = await put(idOf(dich), "army", ...land, { "vach_da:1": 500 });
    }, 200);
    const [a, d] = [await login("Anh"), await login("Dich")];
    expect(await d.command({ t: "march", unitId: raiders, x: land[0], y: land[1] })).toBeNull();
    await a.until(() => a.all("wharf").some((m) => m.wharf === null), 30_000);
    expect(a.units.has(ferry)).toBe(true);
    expect(await a.command({ t: "wharfBuild", x: land[0], y: land[1] })).toBeNull();
  }, 60_000);
});
