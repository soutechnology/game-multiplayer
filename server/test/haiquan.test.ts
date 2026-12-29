import { randomUUID } from "node:crypto";
import { describe, expect, it } from "vitest";
import { DEFAULT_SUPPLY, NAVY, REGIONAL_TRAINING, TIER, Tile, countTroops, inTraining, ringAt, type Report } from "@game/shared";
import { Sites } from "../src/sites.ts";
import type { Terrain } from "../src/terrain.ts";
import { Terrain as Land } from "../src/terrain.ts";
import { clearFog, crowd, login, reboot, sql, terrainNow, type Device } from "./device.ts";

const pace = 20_000;
const idOf = (device: Device) => device.all("welcome")[0]!.player.id;
const last = (device: Device) => device.all("report").at(-1)?.report;
const duels = (device: Device) => device.all("report").map((r) => r.report).filter((r): r is Extract<Report, { kind: "duel" }> => r.kind === "duel");
const give = (name: string, troops: object, more = "") => sql.query(`update camps set troops = troops || $2 ${more} where player_id = (select id from accounts where name = $1)`, [name, JSON.stringify(troops)]);
async function put(owner: string, x: number, y: number, troops: Record<string, number>, extra: object = {}): Promise<string> {
  const id = randomUUID();
  const army = { troops, wounded: {}, task: { kind: "hold" }, load: null, food: 1e6, fedAt: Date.now(), ...extra };
  await sql.query("insert into units (id, player_id, kind, x, y, march, army) values ($1, $2, 'army', $3, $4, null, $5)", [id, owner, x + 0.5, y + 0.5, JSON.stringify(army)]);
  await sql.query("update camps set away = away + $2 where player_id = $1", [owner, countTroops(troops)]);
  return id;
}
/** Một chỗ giữa lạch, xa bến, có bờ đi bộ được trong tầm đổ bộ. */
function channelSpot(terrain: Terrain, faction: string): { water: [number, number]; shore: [number, number] } {
  const { berth } = terrain.docks.find((d) => d.faction === faction)!;
  const k = 330 / Math.hypot(...berth);
  // nearest quét theo vòng vuông, nên góc (3, 3) cách 4,24 ô, ngoài tầm bắn từ bờ.
  const bank = (x: number, y: number) => terrain.nearest(x, y, (a, b) => terrain.onMainland(a, b) && Math.hypot(a - x, b - y) <= NAVY.reach, 3);
  const water = terrain.nearest(Math.round(berth[0] * k), Math.round(berth[1] * k), (x, y) => terrain.onSea(x, y) && terrain.tile(x, y) === Tile.Water
    && bank(x, y) !== null)!;
  return { water, shore: bank(...water)! };
}

describe("biển và bến", () => {
  it("hạt giống nào cũng có đủ mười bến thông ra biển, và quân bộ vẫn đi được khắp nơi qua cầu", () => {
    for (const seed of [1, 13, 42, 777, 2_024, 31_337]) {
      const terrain = new Land([{ id: 0, seed, innerRadius: 0, outerRadius: 680 }]);
      expect(terrain.docks).toHaveLength(10);
      // Số âm 0 qua mạng thành 0, máy chủ và máy người chơi sẽ lệch nhau.
      for (const { x, y, berth } of terrain.docks) expect([x, y, ...berth].some((n) => Object.is(n, -0)), `${seed}: ${x},${y}`).toBe(false);
      for (const { x, y, berth } of terrain.docks) expect(terrain.onMainland(x, y) && terrain.onSea(...berth), `${seed}: ${x},${y}`).toBe(true);
      let [inside, joined] = [0, 0];
      for (let y = -100; y <= 100; y += 4) for (let x = -100; x <= 100; x += 4) if (Math.hypot(x, y) < 100 && terrain.passable(x, y)) { inside++; joined += Number(terrain.onMainland(x, y)); }
      expect(joined / inside).toBeGreaterThan(0.97);
      const fish = new Sites(terrain, seed, 680, 1).near(0, 0, 460).filter((s) => s.mine?.sea);
      expect(fish.length).toBeGreaterThan(80);
      for (const s of fish) expect(terrain.onSea(s.x, s.y)).toBe(true);
    }
  });

  it("trại cũ nằm đúng chỗ biển mới thì được dời lên bờ khi bật máy chủ", async () => {
    await crowd(1, ["TraiCu", "sa_lu"]);
    await reboot(() => sql.query("update players set camp_x = 0, camp_y = 145"));
    const { player } = (await login("TraiCu")).all("welcome")[0]!;
    expect((await terrainNow()).terrain.onMainland(player.camp.x, player.camp.y)).toBe(true);
    expect(Math.hypot(player.camp.x, player.camp.y - 145)).toBeLessThan(80);
  });
});

describe("thuyền", () => {
  it("đóng thuyền, ra khơi từ bến phe mình, đánh cá rồi về bến", async () => {
    await crowd(1, ["NguDan", "hai_dang"]);
    await reboot(clearFog, pace);
    const device = await login("NguDan");
    const ship = { t: "train", barracks: "ben", branch: "thuyen_khoet", tier: 1, count: 40 } as const;
    expect(await device.command({ ...ship, barracks: "trai_bo" })).toMatch(/không luyện/);
    expect(await device.command(ship)).toBeNull();
    await device.until(() => device.camp.troops["thuyen_khoet:1"] === 40);
    const { terrain, seed, radius } = await terrainNow();
    const docks = terrain.docks.filter((d) => d.faction === "hai_dang");
    expect(device.all("welcome")[0]!.docks).toEqual(docks.map(({ x, y }) => ({ x, y })));
    const near = (x: number, y: number) => Math.min(...docks.map((d) => Math.hypot(d.x - x, d.y - y)));
    const [fish] = new Sites(terrain, seed, radius, 1).near(0, 0, 460).filter((s) => s.mine?.sea === "luong" && ringAt(s.x, s.y) === "bien_vien").sort((a, b) => near(a.x, a.y) - near(b.x, b.y));
    expect(await device.command({ t: "dispatch", troops: { "thuyen_khoet:1": 40, "vach_da:1": 5 }, x: fish!.x, y: fish!.y })).toMatch(/hai đạo riêng/);
    expect(await device.command({ t: "dispatch", troops: { "vach_da:1": 5 }, x: fish!.x, y: fish!.y })).toMatch(/không đứng được/);
    expect(await device.command({ t: "dispatch", troops: { "thuyen_khoet:1": 40 }, x: docks[0]!.x, y: docks[0]!.y })).toMatch(/Biển Sâu/);
    const food = device.camp.resources.luong;
    expect(await device.command({ t: "dispatch", troops: { "thuyen_khoet:1": 40 }, x: fish!.x, y: fish!.y })).toBeNull();
    const fleet = device.unit("army");
    expect(near(...fleet.march!.path[0] as [number, number])).toBeLessThan(6);
    for (const [x, y] of fleet.march!.path) expect(terrain.onSea(Math.floor(x), Math.floor(y))).toBe(true);
    await device.until(() => last(device)?.kind === "gather", 15_000);
    expect(last(device)).toMatchObject({ kind: "gather", resource: "luong" });
    expect(device.camp.troops["thuyen_khoet:1"]).toBe(40);
    expect(device.camp.resources.luong).toBeGreaterThan(food - 1_000);
  });

  it("quân bộ lên thuyền rồi đổ bộ, đếm quân không lệch, và vẫn tính là một đạo", async () => {
    const [device] = await crowd(1, ["ChoQuan", "ky_nguyen"]) as [Device];
    const { terrain } = await terrainNow();
    const { water, shore } = channelSpot(terrain, "ky_nguyen");
    let [boat, army] = ["", ""];
    await reboot(async () => {
      await clearFog();
      boat = await put(idOf(device), ...water, {}, { ferry: { hp: 5_000, max: 5_000, readyAt: 0 } });
      await sql.query("update units set kind = 'ferry' where id = $1", [boat]);
      army = await put(idOf(device), ...shore, { "vach_da:1": 350 }, { wounded: { "vach_da:1": 20 }, leaders: { chief: "kieu_thanh_moc" } });
      await sql.query("update camps set away = away + 20");
    });
    const after = await login("ChoQuan");
    const { away } = after.camp;
    expect(await after.command({ t: "board", unitId: boat, fleet: army })).toMatch(/Chỉ quân bộ/);
    expect(await after.command({ t: "board", unitId: army, fleet: boat })).toBeNull();
    expect(after.units.has(army)).toBe(false);
    expect(after.units.get(boat)!.army!.cargo).toEqual({ troops: { "vach_da:1": 350 }, wounded: { "vach_da:1": 20 }, leaders: { chief: "kieu_thanh_moc" } });
    expect(after.camp.away).toBe(away);
    expect(await after.command({ t: "dispatch", troops: { "vach_da:1": 5 }, x: after.all("welcome")[0]!.player.camp.x, y: after.all("welcome")[0]!.player.camp.y + 3, leaders: { chief: "kieu_thanh_moc" } })).toMatch(/đang dẫn đạo khác/);
    expect(await after.command({ t: "land", unitId: boat, x: water[0], y: water[1] })).toMatch(/không đứng được/);
    expect(await after.command({ t: "land", unitId: boat, x: shore[0], y: shore[1] })).toBeNull();
    const landed = [...after.units.values()].find((u) => u.army && u.id !== boat)!;
    expect(landed.army).toMatchObject({ troops: { "vach_da:1": 350 }, wounded: { "vach_da:1": 20 }, task: { kind: "hold" }, leaders: { chief: "kieu_thanh_moc" } });
    expect(after.units.get(boat)!.army!.cargo).toBeUndefined();
    expect(after.camp.away).toBe(away);
  });

  it("thuyền đánh thuyền: bên thua mất cả một phần quân đang chở. Quân đánh gần không đánh được thuyền", async () => {
    const [an, dich] = await crowd(1, ["Anh", "sa_lu"], ["Dich", "lam_uoc"]) as [Device, Device];
    const { terrain } = await terrainNow();
    const { water, shore } = channelSpot(terrain, "sa_lu");
    let [mine, walkers, enemy] = ["", "", ""];
    await reboot(async () => {
      await clearFog();
      mine = await put(idOf(an), water[0], water[1], { "be_lao:1": 800 });
      walkers = await put(idOf(an), shore[0], shore[1], { "vach_da:1": 50 });
      enemy = await put(idOf(dich), water[0], water[1], { "be_huc:1": 300 }, { cargo: { troops: { "sao_vot:1": 1_000 }, wounded: {} } });
      await sql.query("update camps set away = away + 1000 where player_id = $1", [idOf(dich)]);
    }, 200);
    const [a, d] = await Promise.all(["Anh", "Dich"].map(login)) as [Device, Device];
    const away = d.camp.away;
    expect(await a.command({ t: "march", unitId: walkers, x: water[0], y: water[1], raid: enemy })).toMatch(/Cung Búp, Lao Dây hoặc Quăng Lửa/);
    expect(await a.command({ t: "march", unitId: mine, x: water[0], y: water[1], raid: enemy })).toBeNull();
    await d.until(() => duels(d).length > 0, 15_000);
    const [lost] = duels(d);
    expect(lost).toMatchObject({ won: false, foe: { look: "be_lao" } });
    const boat = d.units.get(enemy)!.army!;
    const down = countTroops(lost!.fallen) / 300;
    expect(boat.cargo!.troops["sao_vot:1"]).toBe(1_000 - Math.floor(1_000 * down * NAVY.cargoLoss));
    expect(d.camp.away).toBe(away - lost!.dead!);
    expect(away - lost!.dead!).toBe(countTroops(boat.troops) + countTroops(boat.wounded) + countTroops(boat.cargo!.troops) + countTroops(boat.cargo!.wounded));
  }, 40_000);

  it("Bè Lao ném lao vào quân đứng sát bờ, thuyền khác thì không", async () => {
    const [an, dich] = await crowd(1, ["Anh", "sa_lu"], ["Dich", "lam_uoc"]) as [Device, Device];
    const { terrain } = await terrainNow();
    const { water, shore } = channelSpot(terrain, "sa_lu");
    let [throwers, others, camped] = ["", "", ""];
    await reboot(async () => {
      await clearFog();
      throwers = await put(idOf(an), water[0], water[1], { "be_lao:1": 900, "be_huc:1": 50 });
      others = await put(idOf(an), water[0], water[1], { "be_huc:1": 50 });
      camped = await put(idOf(dich), shore[0], shore[1], { "cung_bup:1": 100 });
    }, 200);
    const [a, d] = await Promise.all(["Anh", "Dich"].map(login)) as [Device, Device];
    const raid = { t: "march", x: shore[0], y: shore[1], raid: camped } as const;
    expect(await a.command({ ...raid, unitId: others })).toMatch(/Chỉ Bè Lao/);
    expect(await a.command({ ...raid, unitId: throwers })).toBeNull();
    await a.until(() => duels(a).length > 0 && duels(d).length > 0, 15_000);
    expect(duels(a)[0]).toMatchObject({ won: true, enemy: 100 });
    // Địch chỉ thấy số Bè Lao tham gia ném, và Bè Húc không ai bị thương.
    expect(duels(d)[0]).toMatchObject({ won: false, enemy: 900 });
    expect(duels(a)[0]!.fallen["be_huc:1"]).toBeUndefined();
  }, 40_000);

  it("đóng thuyền lớn cần Bậc Trại riêng và vật liệu. Đánh cá thì vớt được xương cá lớn", async () => {
    await crowd(1, ["ThoBe", "hai_dang"]);
    await reboot(async () => {
      await clearFog();
      await give("ThoBe", { "thuyen_khoet:1": 1500 }, `, craft = jsonb_set(craft, '{ranks,do_duong}', '14')`);
    }, pace);
    const device = await login("ThoBe");
    const order = { t: "train", barracks: "ben", tier: 1, count: 20 } as const;
    expect(await device.command({ ...order, branch: "be_moc" })).toMatch(/Cần 2 xương cá lớn/);
    const { terrain, seed, radius } = await terrainNow();
    const { berth } = terrain.docks.find((d) => d.faction === "hai_dang")!;
    const from = (s: { x: number; y: number }) => Math.hypot(s.x - berth[0], s.y - berth[1]);
    const [fish] = new Sites(terrain, seed, radius, 1).near(0, 0, 460).filter((s) => s.mine?.sea === "luong" && ringAt(s.x, s.y) === "bien_vien").sort((a, b) => from(a) - from(b));
    expect(await device.command({ t: "dispatch", troops: { "thuyen_khoet:1": 1500 }, x: fish!.x, y: fish!.y })).toBeNull();
    await device.until(() => last(device)?.kind === "gather", 15_000);
    expect(last(device)).toMatchObject({ extra: { material: "xuong_ca" } });
    const held = device.camp.lore.materials.xuong_ca!;
    expect(held).toBeGreaterThanOrEqual(2);
    expect(await device.command({ ...order, branch: "be_moc" })).toBeNull();
    expect(device.camp.lore.materials.xuong_ca).toBe(held - 2);
    await device.until(() => device.camp.troops["be_moc:1"] === 20);
  }, 40_000);

  it("Bè Đá ném tới chỗ Bè Lao không tới, Thuyền Sậy đậu sát bờ thì phe khác không thấy", async () => {
    const [an, dich] = await crowd(1, ["Anh", "sa_lu"], ["Dich", "lam_uoc"]) as [Device, Device];
    const { terrain } = await terrainNow();
    const { water } = channelSpot(terrain, "sa_lu");
    const gap = (x: number, y: number) => { const w = terrain.nearest(x, y, (a, b) => terrain.onSea(a, b), 8); return w ? Math.hypot(w[0] - x, w[1] - y) : 99; };
    const inland = terrain.nearest(...water, (x, y) => terrain.onMainland(x, y) && gap(x, y) > NAVY.reach + 0.5 && gap(x, y) < NAVY.farReach - 0.5, 60)!;
    let [stones, spears, camped, reeds, seenShip] = ["", "", "", "", ""];
    await reboot(async () => {
      await clearFog();
      stones = await put(idOf(an), water[0], water[1], { "be_da:1": 900 });
      spears = await put(idOf(an), water[0], water[1], { "be_lao:1": 900 });
      camped = await put(idOf(dich), inland[0], inland[1], { "cung_bup:1": 100 });
      reeds = await put(idOf(dich), water[0], water[1], { "thuyen_say:1": 60, "be_lao:1": 40 });
      seenShip = await put(idOf(dich), water[0], water[1], { "thuyen_say:1": 40, "be_lao:1": 60 });
    }, 200);
    const [a] = await Promise.all(["Anh", "Dich"].map(login)) as [Device, Device];
    const seen = () => new Set(a.all("others").flatMap((m) => m.show.map((o) => o.id)));
    await a.until(() => seen().has(seenShip) && seen().has(camped));
    expect(seen().has(reeds)).toBe(false);
    const raid = { t: "march", x: inland[0], y: inland[1], raid: camped } as const;
    expect(await a.command({ ...raid, unitId: spears })).toMatch(/đứng xa bờ quá/);
    expect(await a.command({ ...raid, unitId: stones })).toBeNull();
    await a.until(() => duels(a).length > 0, 15_000);
    expect(duels(a)[0]).toMatchObject({ won: true, enemy: 100 });
  }, 40_000);
});

describe("đánh qua mép nước và đất biển", () => {
  it("quân bắn ném đứng trên bờ bắn xuống được thuyền, quân đánh gần đi cùng đứng ngoài", async () => {
    const [an, dich] = await crowd(1, ["Anh", "sa_lu"], ["Dich", "lam_uoc"]) as [Device, Device];
    const { terrain } = await terrainNow();
    const { water, shore } = channelSpot(terrain, "sa_lu");
    let [archers, fleet] = ["", ""];
    await reboot(async () => {
      await clearFog();
      archers = await put(idOf(an), shore[0], shore[1], { "cung_bup:1": 900, "vach_da:1": 100 });
      fleet = await put(idOf(dich), water[0], water[1], { "thuyen_khoet:1": 200 });
    }, 200);
    const [a, d] = await Promise.all(["Anh", "Dich"].map(login)) as [Device, Device];
    expect(await a.command({ t: "march", unitId: archers, x: water[0], y: water[1], raid: fleet })).toBeNull();
    await d.until(() => duels(a).length > 0 && duels(d).length > 0, 15_000);
    expect(duels(a)[0]).toMatchObject({ won: true, enemy: 200 });
    // Địch chỉ thấy 900 cung, Vách Da không tham gia nên không ai bị thương.
    expect(duels(d)[0]).toMatchObject({ won: false, enemy: 900 });
    expect(duels(a)[0]!.fallen["vach_da:1"]).toBeUndefined();
    const { rows: [row] } = await sql.query("select attacker, defender from battle_log");
    expect(row.attacker.shore).toEqual({ role: "attack", power: NAVY.shorePower });
    expect(row.defender.shore).toEqual({ role: "defend", power: NAVY.shorePower });
  }, 40_000);

  it("thuyền dựng được trại nổi trên mặt nước, quân bộ không dựng ở đó được", async () => {
    const [an] = await crowd(1, ["Anh", "sa_lu"]) as [Device];
    const { terrain, seed, radius } = await terrainNow();
    const sites = new Sites(terrain, seed, radius, 1);
    const { water, shore } = channelSpot(terrain, "sa_lu");
    // Trại không dựng được sát bãi tài nguyên hay bầy thú, mà chỗ của chúng đổi theo từng bản đồ.
    const open = terrain.nearest(...water, (x, y) => terrain.onSea(x, y) && terrain.tile(x, y) === Tile.Water && terrain.nearest(x, y, (a, b) => terrain.passable(a, b), 3) === null && sites.near(x, y, 2).length === 0, 30) ?? water;
    let [boat, walkers] = ["", ""];
    await reboot(async () => {
      await clearFog();
      boat = await put(idOf(an), water[0], water[1], { "be_huc:1": 100 });
      walkers = await put(idOf(an), shore[0], shore[1], { "vach_da:1": 100 });
    }, 200);
    const me = await login("Anh");
    expect(await me.command({ t: "march", unitId: walkers, x: open[0], y: open[1], found: true })).toMatch(/không đứng được/);
    expect(await me.command({ t: "march", unitId: boat, x: open[0], y: open[1], found: true })).toBeNull();
    await me.until(() => me.all("outposts").at(-1)?.outposts.length === 1, 15_000);
    expect(me.all("outposts").at(-1)!.outposts[0]).toMatchObject({ x: open[0], y: open[1], sea: true });
    expect((await sql.query("select sea from outposts")).rows).toEqual([{ sea: true }]);
    await me.until(() => me.units.get(boat)!.march === null);
    expect(me.units.get(boat)!.army!.task.kind).toBe("rest");
  }, 40_000);

  it("liên minh cắm được cờ trên biển nối với cờ trên đất, và thuyền đến giữ cờ", async () => {
    const [an] = await crowd(1, ["Anh", "sa_lu"]) as [Device];
    const { terrain, seed, radius } = await terrainNow();
    const sites = new Sites(terrain, seed, radius, 1);
    const { berth } = terrain.docks.find((d) => d.faction === "sa_lu")!;
    const clear = (x: number, y: number, ok: (a: number, b: number) => boolean) => [-1, 0, 1].every((dy) => [-1, 0, 1].every((dx) => ok(x + dx, y + dy)));
    const wet = (x: number, y: number) => terrain.onSea(x, y) && !terrain.passable(x, y);
    // Biển Sâu và các lạch đều nằm trong vùng chiến tranh, nên cờ trên biển nối từ một cờ trên bờ.
    // Cờ không cắm được sát bãi tài nguyên hay bầy thú, mà chỗ của chúng đổi theo từng bản đồ.
    const sea = terrain.nearest(...berth, (x, y) => clear(x, y, wet) && sites.near(x, y, 3.5).length === 0, 40)!;
    const solid = (x: number, y: number) => clear(x, y, (a, b) => terrain.onMainland(a, b));
    const land = terrain.nearest(...sea, (x, y) => solid(x, y) && Math.hypot(x - sea[0], y - sea[1]) >= 16, 38)!;
    const edge = terrain.nearest(...sea, (x, y) => wet(x, y) && !clear(x, y, wet) && Math.hypot(x - land[0], y - land[1]) >= 12, 30)!;
    let boat = "";
    await reboot(async () => {
      await clearFog();
      boat = await put(idOf(an), berth[0], berth[1], { "be_huc:1": 100 });
    }, 200);
    let me = await login("Anh");
    expect(await me.command({ t: "allyStarter" })).toBeNull();
    expect(await me.command({ t: "flagBuild", x: sea[0], y: sea[1] })).toMatch(/đầu tiên/);
    await reboot(async () => {
      await sql.query("insert into flags (id, alliance_id, x, y, first, anchor, ready_at, burn) select $1, id, $2, $3, true, true, now(), null from alliances", [randomUUID(), land[0], land[1]]);
      await sql.query(`update alliances set treasury = '{"luong": 0, "go": 100000, "da": 100000, "quang": 0}'`);
    }, 200);
    me = await login("Anh");
    expect(await me.command({ t: "flagBuild", x: edge[0], y: edge[1] })).toMatch(/nước thoáng/);
    expect(await me.command({ t: "flagBuild", x: sea[0], y: sea[1] })).toBeNull();
    expect(await me.command({ t: "march", unitId: boat, x: sea[0], y: sea[1] })).toBeNull();
    await me.until(() => me.units.get(boat)!.march === null, 15_000);
    expect(me.units.get(boat)!.army!.task.kind).toBe("guard");
    // Bật lại máy chủ thì cờ vẫn ở trên nước, không bị dời lên bờ.
    await reboot(async () => {});
    expect((await sql.query("select x, y from flags order by first desc")).rows).toEqual([{ x: land[0], y: land[1] }, { x: sea[0], y: sea[1] }]);
  }, 60_000);
});

describe("quân vùng", () => {
  it("cho lính chung học lên, hủy giữa chừng thì lính về đủ", async () => {
    await crowd(1, ["HocTro", "lam_uoc"]);
    await reboot(async () => {
      await give("HocTro", { "cung_bup:1": 100 }, `, buildings = jsonb_set(buildings, '{trai_cung,level}', '3'), lore = '{"region": "moc_khe", "since": 0, "materials": {"nhua_cay": 5}}'`);
    });
    let device = await login("HocTro");
    const learn = { t: "learn", branch: "leo_tan", tier: 1 } as const;
    expect(await device.command({ ...learn, count: 90 })).toMatch(/Cần 9 nhựa cây/);
    expect(await device.command({ t: "train", barracks: "trai_cung", branch: "lan_da", tier: 1, count: 10 })).toMatch(/Chỉ người phe Thạch Trấn/);
    expect(await device.command({ ...learn, branch: "thoi_ong", count: 10 })).toMatch(/đầm bùn|Bậc Trại 14|đủ số lính/);
    expect(await device.command({ ...learn, count: 40 })).toBeNull();
    expect(device.camp.troops["cung_bup:1"]).toBe(60);
    const [job] = device.camp.jobs;
    expect(job).toMatchObject({ kind: "learn", count: 40, materials: { nhua_cay: 4 } });
    expect(await device.command({ t: "cancel", jobId: job!.id })).toBeNull();
    expect(device.camp.troops["cung_bup:1"]).toBe(100);
    expect(Math.floor(device.camp.lore.materials.nhua_cay!)).toBe(3);
    await reboot(async () => {}, 5_000);
    device = await login("HocTro");
    expect(await device.command({ ...learn, count: 10 })).toBeNull();
    await device.until(() => device.camp.troops["leo_tan:1"] === 10);
    expect(REGIONAL_TRAINING.marks).toBe(14);
  });

  it("nâng lính cũ lên bậc cao: trả phần chênh, bậc sát nhất trước, hủy thì về đủ", async () => {
    await crowd(1, ["NangBac", "lam_uoc"]);
    await reboot(async () => { await give("NangBac", { "vach_da:1": 100, "vach_da:2": 30 }, ", tier = 3, buildings = jsonb_set(buildings, '{trai_bo,level}', '3')"); });
    let device = await login("NangBac");
    const promote = { t: "promote", branch: "vach_da" } as const;
    expect(await device.command({ ...promote, tier: 4, count: 10 })).toMatch(/Hang Bí Truyền/);
    expect(await device.command({ ...promote, tier: 2, count: 101 })).toMatch(/không đủ lính bậc thấp|tối đa/);
    expect(await device.command({ ...promote, tier: 3, count: 40 })).toBeNull();
    expect(device.camp.troops["vach_da:1"]).toBe(90);
    expect(device.camp.troops["vach_da:2"] ?? 0).toBe(0);
    const [job] = device.camp.jobs;
    expect(job).toMatchObject({ kind: "learn", branch: "vach_da", tier: 3, count: 40, from: { "vach_da:2": 30, "vach_da:1": 10 } });
    expect(job!.paid.luong).toBe(30 * (TIER[3].food - TIER[2].food) + 10 * (TIER[3].food - TIER[1].food));
    expect(job!.paid.quang).toBe(40 * TIER[3].flint);
    // Người cũ lên bậc, không lấy thêm ai từ dân.
    expect(inTraining(device.camp)).toBe(0);
    const before = device.camp.resources.quang;
    expect(await device.command({ t: "cancel", jobId: job!.id })).toBeNull();
    expect(device.camp.troops).toMatchObject({ "vach_da:1": 100, "vach_da:2": 30 });
    expect(device.camp.resources.quang - before).toBeGreaterThanOrEqual(40 * TIER[3].flint);
    await reboot(async () => {}, 5_000);
    device = await login("NangBac");
    expect(await device.command({ ...promote, tier: 2, count: 10 })).toBeNull();
    await device.until(() => device.camp.troops["vach_da:2"] === 40);
    expect(device.camp.troops["vach_da:1"]).toBe(90);
  });

  it("Leo Tán đứng yên trong rừng thì phe khác không thấy, cử trinh sát tới gần thì thấy", async () => {
    const [an, dich] = await crowd(1, ["Anh", "sa_lu"], ["Dich", "lam_uoc"]) as [Device, Device];
    const { terrain } = await terrainNow();
    const spot = terrain.nearest(0, 330, (x, y) => terrain.onMainland(x, y) && terrain.tile(x, y) === Tile.Forest && terrain.onMainland(x + 4, y))!;
    let [hidden, plain, mine] = ["", "", ""];
    await reboot(async () => {
      await clearFog();
      hidden = await put(idOf(dich), spot[0], spot[1], { "leo_tan:1": 60, "cung_bup:1": 40 });
      plain = await put(idOf(dich), spot[0], spot[1], { "leo_tan:1": 30, "cung_bup:1": 70 });
      mine = await put(idOf(an), spot[0] + 4, spot[1], { "vach_da:1": 500 });
    });
    const a = await login("Anh");
    const seen = () => new Set(a.all("others").flatMap((m) => m.show.map((o) => o.id)));
    await a.until(() => seen().has(plain));
    expect(seen().has(hidden)).toBe(false);
    const scout = [...a.units.values()].find((u) => u.kind === "scout")!.id;
    expect(await a.command({ t: "march", unitId: mine, x: spot[0], y: spot[1], raid: hidden })).toMatch(/Không còn thấy/);
    await reboot(() => sql.query("update units set x = $2, y = $3 where id = $1", [scout, spot[0] + 6, spot[1]]));
    const b = await login("Anh");
    await b.until(() => b.all("others").some((m) => m.show.some((o) => o.id === hidden)));
  });
});

describe("tướng", () => {
  it("dẫn quân đi đánh thú: được kinh nghiệm, mảnh. Trận chóng vánh tướng vẫn kịp ra lệnh. Thua thì mất máu", async () => {
    const [first] = await crowd(1, ["ChuTuong", "lam_uoc"]) as [Device];
    const { terrain, seed, radius } = await terrainNow();
    const [beast, other] = new Sites(terrain, seed, radius, 1).near(0, 520, 120).filter((s) => s.content.kind === "beast" && !s.alpha && terrain.onMainland(s.x, s.y));
    const leaders = { chief: "kieu_thanh_moc" };
    let [strong, weak] = ["", ""];
    await reboot(async () => {
      await clearFog();
      // Mở sẵn mọi cấp bầy, vì bài này không xét luật mở cấp.
      await sql.query("update camps set stats = jsonb_set(stats, '{bestBeast}', '15')");
      strong = await put(idOf(first), beast!.x, beast!.y, { "vach_da:2": 6_000 }, { leaders });
      weak = await put(idOf(first), other!.x, other!.y, { "vach_da:1": 1 }, { leaders });
    }, 200);
    const device = await login("ChuTuong");
    const { camp } = device.all("welcome")[0]!.player;
    expect(await device.command({ t: "dispatch", troops: { "vach_da:1": 5 }, x: camp.x, y: camp.y + 3, leaders: { chief: "cat_tham" } })).toMatch(/chưa có tướng/);
    const fights = async (unitId: string, { x, y }: { x: number; y: number }) => {
      const before = device.all("report").length;
      expect(await device.command({ t: "march", unitId, x, y })).toBeNull();
      await device.until(() => device.all("report").length > before, 20_000);
      return last(device);
    };
    // Bầy thú đổi theo hạt giống nên trận dài ngắn khác nhau, trận dài thì tướng ra lệnh thêm lần nữa.
    expect(await fights(strong, beast!)).toMatchObject({ kind: "battle", chief: "kieu_thanh_moc", won: true, shards: { su_thi: 6, huyen_thoai: 3 }, orders: expect.arrayContaining([{ side: 0, general: "kieu_thanh_moc", beat: 1 }]) });
    expect(device.camp.leaders.owned.kieu_thanh_moc!.level).toBeGreaterThan(1);
    expect(await fights(weak, other!)).toMatchObject({ kind: "battle", won: false });
    // Vùng nhà là vùng an toàn: thua thì mất máu, không chết.
    expect(device.camp.leaders.owned.kieu_thanh_moc!.hp.value).toBeLessThan(70);
  }, 60_000);
});

describe("quân bay", () => {
  /** Một chỗ trên đất liền trong vòng `far` ô quanh trại, cách trại ít nhất nửa quãng đó. */
  const landNear = (terrain: Terrain, camp: { x: number; y: number }, far: number) => {
    const k = 1 - far / Math.hypot(camp.x, camp.y);
    return terrain.nearest(Math.round(camp.x * k), Math.round(camp.y * k), (x, y) => terrain.onMainland(x, y), 40)!;
  };

  it("luyện ở Vách Tổ, bay thẳng qua nước, chỉ trong tầm quanh trại, và không làm việc dưới đất", async () => {
    await crowd(1, ["PhiCong", "hai_dang"]);
    await reboot(async () => {
      await clearFog();
      await give("PhiCong", { "vach_da:1": 50 }, `, craft = jsonb_set(craft, '{ranks,san_danh}', '14'), buildings = jsonb_set(buildings - 'vach_to', '{hoc_vien,level}', '1')`);
    }, pace);
    // Trại lưu từ trước khi có Vách Tổ vẫn đọc được, và nhà này coi như chưa dựng.
    let device = await login("PhiCong");
    expect(device.camp.buildings.vach_to.level).toBe(0);
    const order = { t: "train", barracks: "vach_to", tier: 1, count: 20 } as const;
    expect(await device.command({ ...order, branch: "cuoi_en" })).not.toBeNull();
    await reboot(async () => {
      await give("PhiCong", {}, `, buildings = jsonb_set(buildings, '{vach_to,level}', '1'), lore = '{"region": "moc_khe", "since": 0, "materials": {"nhua_cay": 5}}'`);
      // Bài này thử tầm bay, không thử thể lực: cho đội bay ít mệt để khỏi phải chờ nó dừng lấy sức giữa đường.
      await sql.query("insert into server_settings (key, value, updated_at) values ('tai_nguyen', $1, now()) on conflict (key) do update set value = excluded.value", [JSON.stringify({ ...DEFAULT_SUPPLY, met_di: 0.1 })]);
    }, pace);
    device = await login("PhiCong");
    expect(await device.command({ ...order, branch: "vach_da" })).toMatch(/không luyện/);
    expect(await device.command({ ...order, branch: "dieu_lon" })).toMatch(/Cần Bậc Trại 42/);
    expect(await device.command({ ...order, branch: "cuoi_en" })).toBeNull();
    await device.until(() => device.camp.troops["cuoi_en:1"] === 20, 15_000);

    const { terrain, seed, radius } = await terrainNow();
    const { camp } = device.all("welcome")[0]!.player;
    const go = (x: number, y: number, troops: Record<string, number> = { "cuoi_en:1": 10 }) => device.command({ t: "dispatch", troops, x, y });
    expect(await go(camp.x, camp.y + 3, { "cuoi_en:1": 5, "vach_da:1": 5 })).toMatch(/đội riêng/);
    const far = landNear(terrain, camp, 260);
    expect(await go(...far)).toMatch(/trong vòng 150 ô/);
    const node = new Sites(terrain, seed, radius, 1).near(camp.x, camp.y, 100).find((s) => s.content.kind === "node" && !s.mine)!;
    expect(await go(node.x, node.y)).toMatch(/không khai thác/);
    // `nearest` tìm theo ô vuông, nên góc ô vuông có thể xa hơn tầm bay 150 ô: tự đo lại đường chim bay.
    const water = terrain.nearest(camp.x, camp.y, (x, y) => terrain.tile(x, y) === Tile.Water && Math.hypot(x - camp.x, y - camp.y) <= 140, 140);
    if (water) {
      expect(await go(...water, { "vach_da:1": 5 })).toMatch(/không đứng được/);
      expect(await go(...water)).toBeNull();
      const flight = device.unit("army");
      // Đường bay thẳng, không vòng theo bờ.
      const { path } = flight.march!;
      const length = path.slice(1).reduce((n, [x, y], i) => n + Math.hypot(x - path[i]![0], y - path[i]![1]), 0);
      expect(length).toBeLessThan(Math.hypot(water[0] - camp.x, water[1] - camp.y) * 1.15 + 4);
      // Trại đặt ngẫu nhiên nên nước có thể cách tới 140 ô, mỗi lượt bay khi đó mất chừng 25 giây.
      await device.until(() => device.units.get(flight.id)?.march === null, 40_000);
      expect(await device.command({ t: "recall", unitId: flight.id })).toBeNull();
      await device.until(() => device.camp.troops["cuoi_en:1"] === 20, 40_000);
    }
  }, 120_000);

  it("đánh được cả quân bộ lẫn thuyền, quân bộ không với tới quân bay trên nước, và có quân đậu gần thì mạnh thêm", async () => {
    const [an, dich] = await crowd(1, ["Anh", "sa_lu"], ["Dich", "lam_uoc"]) as [Device, Device];
    const { terrain } = await terrainNow();
    const { water, shore } = channelSpot(terrain, "sa_lu");
    let [wings, ships, walkers, foe] = ["", "", "", ""];
    await reboot(async () => {
      await clearFog();
      // Trại dời về gần chỗ đánh để quân bay còn trong tầm.
      const home = terrain.nearest(...shore, (x, y) => terrain.onMainland(x, y) && Math.hypot(x - shore[0], y - shore[1]) > 30)!;
      await sql.query("update players set camp_x = $2, camp_y = $3 where id = $1", [idOf(an), ...home]);
      wings = await put(idOf(an), shore[0], shore[1], { "cuoi_en:1": 900 });
      walkers = await put(idOf(dich), shore[0], shore[1], { "vach_da:1": 100 });
      ships = await put(idOf(dich), water[0], water[1], { "thuyen_khoet:1": 100 });
      foe = await put(idOf(dich), water[0], water[1], { "cuoi_ken:1": 50 });
    }, 200);
    const [a] = await Promise.all(["Anh", "Dich"].map(login)) as [Device, Device];
    for (const [target, [x, y]] of [[walkers, shore], [ships, water], [foe, water]] as const) {
      const before = duels(a).length;
      expect(await a.command({ t: "march", unitId: wings, x, y, raid: target })).toBeNull();
      await a.until(() => duels(a).length > before, 15_000);
      expect(duels(a).at(-1)).toMatchObject({ won: true });
    }
  }, 60_000);

  it("Bồ Nông chở quân bộ qua nước rồi thả ở vùng giữa, không thả sát trại người khác", async () => {
    const [device] = await crowd(1, ["ChoQuan", "ky_nguyen"]) as [Device];
    const { terrain } = await terrainNow();
    const { water, shore } = channelSpot(terrain, "ky_nguyen");
    let [birds, scouts, army] = ["", "", ""];
    await reboot(async () => {
      await clearFog();
      birds = await put(idOf(device), ...shore, { "bo_nong:1": 100 });
      scouts = await put(idOf(device), ...shore, { "cuoi_en:1": 100 });
      army = await put(idOf(device), ...shore, { "vach_da:1": 180 });
    });
    const after = await login("ChoQuan");
    const { away } = after.camp;
    expect(await after.command({ t: "board", unitId: army, fleet: scouts })).toMatch(/Chỉ quân bộ/);
    expect(await after.command({ t: "board", unitId: scouts, fleet: birds })).toMatch(/Chỉ quân bộ/);
    expect(await after.command({ t: "board", unitId: army, fleet: birds })).toBeNull();
    expect(after.units.get(birds)!.army!.cargo).toMatchObject({ troops: { "vach_da:1": 180 } });
    expect(await after.command({ t: "land", unitId: birds, x: water[0], y: water[1] })).toMatch(/không đứng được/);
    expect(await after.command({ t: "land", unitId: birds, x: shore[0], y: shore[1] })).toBeNull();
    expect(after.units.get(birds)!.army!.cargo).toBeUndefined();
    expect(after.camp.away).toBe(away);
  });

  it("Cưỡi Dơi bay lại gần thì thấy quân đang ẩn", async () => {
    const [an, dich] = await crowd(1, ["Anh", "sa_lu"], ["Dich", "lam_uoc"]) as [Device, Device];
    const { terrain } = await terrainNow();
    const spot = terrain.nearest(0, 330, (x, y) => terrain.onMainland(x, y) && terrain.tile(x, y) === Tile.Forest && terrain.onMainland(x + 8, y))!;
    let hidden = "";
    await reboot(async () => {
      await clearFog();
      hidden = await put(idOf(dich), spot[0], spot[1], { "leo_tan:1": 100 });
      await put(idOf(an), spot[0] + 8, spot[1], { "cuoi_doi:1": 100 });
    });
    const a = await login("Anh");
    await a.until(() => a.all("others").some((m) => m.show.some((o) => o.id === hidden)));
  });
});
