import { randomUUID } from "node:crypto";
import { describe, expect, it, vi } from "vitest";
import { MINE, RING, SURRENDER, ringAt, type SiegeView, type Site } from "@game/shared";
import { Sites } from "../src/sites.ts";
import { Terrain } from "../src/terrain.ts";
import { Device, clearFog, crowd, login, openGround, reboot, register, sql, terrainNow } from "./device.ts";

const idOf = (d: Device) => d.all("welcome")[0]!.player.id;
const campOf = (d: Device) => d.all("moved").at(-1)?.camp ?? d.all("welcome")[0]!.player.camp;
const siegeOf = (d: Device): SiegeView | undefined => d.all("sieges").at(-1)?.sieges[0];
const notes = (d: Device) => [...d.all("welcome").flatMap((m) => m.reports), ...d.all("report").map((m) => m.report)].flatMap((r) => (r.kind === "note" ? [r.text] : []));
const mineAt = (d: Device, id: string) => { const site = d.sites.get(id); return site?.kind === "node" ? site : undefined; };

async function putArmy(owner: string, x: number, y: number, count: number, extra: object = {}): Promise<string> {
  const id = randomUUID();
  const army = { troops: { "sao_vot:1": count }, wounded: {}, task: { kind: "hold" }, load: null, food: 1e6, fedAt: Date.now(), ...extra };
  await sql.query("insert into units (id, player_id, kind, x, y, march, army) values ($1, $2, 'army', $3, $4, null, $5)", [id, owner, x + 0.5, y + 0.5, JSON.stringify(army)]);
  await sql.query("update camps set away = away + $2 where player_id = $1", [owner, count]);
  return id;
}
const endProtection = () => sql.query("update camps set war = war || '{\"newbieUntil\": 0}'");

describe("mỏ lớn", () => {
  it("nhiều người cùng lấy một mỏ và được Ngọc Triều; cạn thì mọc lại chỗ khác trong cùng vùng, báo trước rồi mới lấy được", async () => {
    const [an, dich] = await crowd(1, ["Anh", "sa_lu"], ["Địch", "lam_uoc"]) as [Device, Device];
    const { terrain, seed, radius } = await terrainNow();
    const inner = (s: Site) => ringAt(s.x, s.y) === "day_can";
    const mine = [...new Sites(terrain, seed, radius, 1).near(0, 0, 295)].find((s) => s.mine?.ring === "day_can" && s.level === 1 && terrain.onMainland(s.x + 2, s.y) && terrain.onMainland(s.x - 2, s.y))!;
    expect(mine.max).toBeGreaterThan(0);
    let [a, d] = ["", ""];
    const pace = 6_000;
    await reboot(async () => {
      a = await putArmy(idOf(an), mine.x + 2, mine.y, 5_000);
      d = await putArmy(idOf(dich), mine.x - 2, mine.y, 5_000);
      await clearFog();
    }, pace);
    const [an2, dich2] = await Promise.all(["Anh", "Địch"].map(login)) as [Device, Device];
    const view = { t: "view", x0: Math.floor(mine.x / 40) - 1, y0: Math.floor(mine.y / 40) - 1, x1: Math.floor(mine.x / 40) + 1, y1: Math.floor(mine.y / 40) + 1 };
    an2.send(view);
    await an2.until(() => mineAt(an2, mine.id) !== undefined);
    expect(mineAt(an2, mine.id)).toMatchObject({ max: mine.max, mine: { teams: 0, slots: RING.day_can.slots, opensAt: null } });
    expect(inner(an2.sites.get(mine.id)!)).toBe(true);

    expect(await an2.command({ t: "march", unitId: a, x: mine.x, y: mine.y })).toBeNull();
    expect(await dich2.command({ t: "march", unitId: d, x: mine.x, y: mine.y })).toBeNull();
    for (const [who, unit] of [[an2, a], [dich2, d]] as const) await who.until(() => (who.units.get(unit)?.army?.load?.gems ?? 0) === RING.day_can.gems);
    await an2.until(() => (mineAt(an2, mine.id)?.points ?? 0) < mine.max);
    const { rows: [half] } = await sql.query("select points, touched_at from mines where slot = $1", [mine.mine!.slot]);
    // Hai đội cùng trừ vào một mỏ, không ai ghi đè của ai.
    const { rows: [row] } = await sql.query("select points from mines");
    expect(half.points).toBe(row.points);
    const trip = (mine.max - half.points) / 2;
    expect(trip).toBeGreaterThan(0);
    expect(Number.isInteger(trip)).toBe(true);

    // Còn ít hơn một chuyến: lấy nốt là cạn, mỏ mọc sang chỗ khác.
    await reboot(async () => {
      await sql.query("update mines set points = 50, touched_at = now()");
      await sql.query("delete from units where kind = 'army'");
      a = await putArmy(idOf(an), mine.x, mine.y, 5_000);
    }, pace);
    const an3 = await login("Anh");
    expect(await an3.command({ t: "march", unitId: a, x: mine.x, y: mine.y })).toBeNull();
    await expect.poll(async () => (await sql.query("select x, y from mines")).rows[0], { timeout: 10_000 }).not.toMatchObject({ x: mine.x, y: mine.y });
    const { rows: [moved] } = await sql.query("select x, y, points, opens_at from mines");
    expect(ringAt(moved.x, moved.y)).toBe("day_can");
    expect(moved.points).toBeGreaterThan(0);
    // Trại không được đặt sát mỏ lớn, và mỏ cũng không mọc sát trại.
    expect(MINE.campGap).toBe(5);
    const wait = (moved.opens_at.getTime() - Date.now()) * pace / 3_600_000;
    expect(wait).toBeLessThanOrEqual(RING.day_can.backHours);
    const id = `${moved.x},${moved.y}`;
    // Trước giờ mọc thì chỉ báo chỗ và giờ, chưa lấy được. Tới giờ thì lấy được.
    await reboot(async () => {
      await sql.query("update mines set opens_at = now() + interval '7 seconds'");
      await sql.query("delete from units where kind = 'army'");
      a = await putArmy(idOf(an), moved.x, moved.y, 5_000);
    }, 100);
    const an4 = await login("Anh");
    an4.send({ t: "view", x0: Math.floor(moved.x / 40) - 1, y0: Math.floor(moved.y / 40) - 1, x1: Math.floor(moved.x / 40) + 1, y1: Math.floor(moved.y / 40) + 1 });
    await an4.until(() => (mineAt(an4, id)?.mine?.opensAt ?? 0) > Date.now());
    expect(await an4.command({ t: "march", unitId: a, x: moved.x, y: moved.y })).toMatch(/chưa mọc xong/);
    await an4.until(() => mineAt(an4, id)?.mine?.opensAt === null, 12_000);
    expect(await an4.command({ t: "march", unitId: a, x: moved.x, y: moved.y })).toBeNull();
  }, 60_000);

  it("mỏ mọc lại sát mép vùng vẫn nằm đúng vành của nó", async () => {
    const { terrain, seed, radius } = await terrainNow();
    const sites = new Sites(terrain, seed, radius, 1);
    const inRing = (ring: keyof typeof RING) => [...sites.near(0, 0, 480)].find((s) => s.mine?.ring === ring && !s.mine.sea && s.mine.region === Math.floor(RING[ring].regions / 2))!.mine!;
    // Lần nào cũng rút trúng mép ngoài cùng, đủ mọi góc trong vùng.
    let turn = 0;
    const random = vi.spyOn(Math, "random").mockImplementation(() => (turn++ % 2 === 0 ? 1 - 1e-9 : (turn * 0.618) % 1));
    try {
      for (const ring of ["bien_vien", "day_can", "ron_nuoc"] as const) for (let i = 0; i < 40; i++) {
        const spot = sites.nextSpot(inRing(ring), () => true, () => true);
        if (spot) expect(ringAt(...spot), `${ring} ${spot}`).toBe(ring);
      }
    } finally { random.mockRestore(); }
  });

  it("mỏ rải lúc mở thế giới đều nằm đúng vành của nó", () => {
    for (const seed of [1, 4, 11]) {
      const terrain = new Terrain([{ id: 0, seed, innerRadius: 0, outerRadius: 680 }]);
      const mines = new Sites(terrain, seed, 680, 1).near(0, 0, 480).filter((s) => s.mine && !s.mine.sea);
      expect(mines.length).toBeGreaterThan(6_000);
      expect(mines.filter((s) => ringAt(s.x, s.y) !== s.mine!.ring).map((s) => s.id), `${seed}`).toEqual([]);
    }
  });

  it("vành chưa tới ngày mở thì không thấy mỏ, không đưa quân vào được", async () => {
    const [an] = await crowd(1, ["Anh", "sa_lu"]) as [Device];
    const spot = await openGround();
    let a = "";
    await reboot(async () => {
      a = await putArmy(idOf(an), spot.x, spot.y, 100);
      await clearFog();
      await sql.query(`insert into server_settings (key, value) values ('ngay_mo_vung', '{"bien_vien":15,"day_can":29,"ron_nuoc":50}')`);
    });
    const an2 = await login("Anh");
    // Bãi trống tùy bản đồ, có khi nằm ở vành trong.
    const ring = ringAt(spot.x + 3, spot.y)!;
    expect(await an2.command({ t: "march", unitId: a, x: spot.x + 3, y: spot.y })).toMatch(new RegExp(`${RING[ring].name} chưa mở.*ngày thứ ${{ bien_vien: 15, day_can: 29, ron_nuoc: 50 }[ring]} `));
    an2.send({ t: "view", x0: -3, y0: -3, x1: 3, y1: 3 });
    await an2.until(() => an2.all("cells").length > 0);
    expect([...an2.sites.values()].filter((s) => ringAt(s.x, s.y))).toEqual([]);
  }, 60_000);
});

describe("bảo vệ người mới", () => {
  it("bằng một nửa tuổi máy chủ lúc vào, tự đi đánh người khác thì mất", async () => {
    await register("Đầu Tiên", "sa_lu");
    await reboot(() => sql.query("update lands set opened_at = now() - interval '40 days'"));
    await register("Đến Sau", "lam_uoc");
    const { rows } = await sql.query("select name, (war->>'newbieUntil')::float8 as until from camps join accounts on id = player_id order by created_at");
    const days = (ms: number) => (ms - Date.now()) / 86_400_000;
    expect(days(rows[0].until)).toBeCloseTo(3, 1);
    expect(days(rows[1].until)).toBeCloseTo(20, 1);

    // Quản trị viên đổi tỷ lệ thì chỉ người vào sau tính theo số mới.
    await reboot(() => sql.query(`insert into server_settings (key, value) values ('bao_ve_nguoi_moi', '{"share":0.5,"minDays":3,"maxDays":7}')`));
    await register("Muộn Nhất", "ky_nguyen");
    const { rows: [late] } = await sql.query("select (war->>'newbieUntil')::float8 as until from camps join accounts on id = player_id where name = 'Muộn Nhất'");
    expect(days(late.until)).toBeCloseTo(7, 1);

    const [dau, sau] = await Promise.all(["Đầu Tiên", "Đến Sau"].map(login)) as [Device, Device];
    const spot = await openGround();
    let [a, b] = ["", ""];
    await reboot(async () => {
      a = await putArmy(idOf(dau), spot.x, spot.y, 100);
      b = await putArmy(idOf(sau), spot.x + 4, spot.y, 100);
      await clearFog();
    });
    const [dau2, sau2] = await Promise.all(["Đầu Tiên", "Đến Sau"].map(login)) as [Device, Device];
    expect(await sau2.command({ t: "march", unitId: b, x: spot.x + 5, y: spot.y })).toBeNull();
    expect(sau2.camp.war.newbieUntil).toBeGreaterThan(Date.now());
    await sau2.until(() => sau2.units.get(b)!.march === null, 20_000);
    expect(await sau2.command({ t: "march", unitId: b, x: spot.x, y: spot.y, raid: a })).toBeNull();
    expect(sau2.camp.war.newbieUntil).toBeLessThanOrEqual(Date.now());
    expect(dau2.camp.war.newbieUntil).toBeGreaterThan(Date.now());
  }, 60_000);
});

/** An (sa_lu) có trại ở vùng giữa, Địch (lam_uoc) và Ba (lam_uoc) ở liên minh khác. */
async function besieged(pace: number, guards: number, armies: [who: "an" | "dich", dx: number, dy: number, count: number][]) {
  const [an, dich] = await crowd(1, ["Anh", "sa_lu"], ["Địch", "lam_uoc"]) as [Device, Device];
  expect(await an.command({ t: "allyCreate", name: "Người Giữ Lửa", tag: "LUA", color: 1 })).toBeNull();
  expect(await dich.command({ t: "allyCreate", name: "Rừng Sâu", tag: "RUNG", color: 2 })).toBeNull();
  const spot = await openGround();
  const ids: string[] = [];
  const ready = async () => {
    await sql.query("update players set camp_x = $2, camp_y = $3 where id = $1", [idOf(an), spot.x, spot.y]);
    await sql.query("update camps set troops = $2 where player_id = $1", [idOf(an), JSON.stringify(guards ? { "sao_vot:1": guards } : {})]);
    for (const [who, dx, dy, count] of armies) ids.push(await putArmy(idOf(who === "an" ? an : dich), spot.x + dx, spot.y + dy, count));
    await clearFog();
  };
  await reboot(ready);
  const [an2, dich2] = await Promise.all(["Anh", "Địch"].map(login)) as [Device, Device];
  expect(await dich2.command({ t: "siegeDeclare", player: idOf(an) })).toMatch(/bảo vệ người mới/);
  await reboot(endProtection);
  const [an3, dich3] = await Promise.all(["Anh", "Địch"].map(login)) as [Device, Device];
  expect(await an3.command({ t: "siegeDeclare", player: idOf(dich) })).toMatch(/vùng an toàn/);
  expect(await dich3.command({ t: "siegeDeclare", player: idOf(an) })).toBeNull();
  expect(await dich3.command({ t: "siegeDeclare", player: idOf(an) })).toMatch(/đang bị vây/);
  await an3.until(() => siegeOf(an3) !== undefined);
  expect(siegeOf(an3)).toMatchObject({ mine: "owner", stage: "declared", owner: { name: "Anh" }, by: { tag: "RUNG" }, ...spot });
  await dich3.until(() => siegeOf(dich3)?.mine === "by");
  const { opensAt, closesAt } = siegeOf(an3)!;
  expect(opensAt - Date.now()).toBeGreaterThan(24 * 3_600_000 - 5_000);
  expect(new Date(opensAt + 7 * 3_600_000).getUTCHours()).toBe(19);
  expect((closesAt - opensAt) / 3_600_000).toBe(3);
  await openWindow(pace);
  return { spot, ids, an: await login("Anh"), dich: await login("Địch"), anId: idOf(an), dichId: idOf(dich) };
}
/** Bật lại máy chủ ngay giữa Giờ Chiến. */
const openWindow = (pace: number, seconds = 600) => reboot(() => sql.query(
  "update sieges set body = body || jsonb_build_object('opensAt', $1::float8, 'closesAt', $2::float8)", [Date.now(), Date.now() + seconds * 1_000]), pace);

describe("vây trại", () => {
  it("lính trong trại tự ra giữ, vỡ hai mặt thì bị chiếm, có lệnh thì trại bị hủy: để lại phế tích, về vùng nhà, còn quân", async () => {
    const { spot, ids, an, dich, anId, dichId } = await besieged(300, 60, [["dich", 6, 0, 4_000], ["dich", 0, 6, 4_000]]);
    const id = siegeOf(dich)?.id ?? (await dich.until(() => siegeOf(dich) !== undefined), siegeOf(dich)!.id);
    expect(await dich.command({ t: "siegeRaze", siege: id, on: true })).toMatch(/không chiếm trại này/);
    expect(await dich.command({ t: "march", unitId: ids[0], x: 0, y: 0, siege: { id, face: 2 } })).toBeNull();
    expect(await dich.command({ t: "march", unitId: ids[1], x: 0, y: 0, siege: { id, face: 1 } })).toBeNull();
    await an.until(() => an.all("news").some(({ news }) => news.kind === "alarm" && news.target === "trai"));
    // Đội giữ rào do máy chủ cử ra, người chơi không điều được, và người đứng ngoài thấy cả hai bên.
    await an.until(() => [...an.units.values()].some((u) => u.army?.garrison && u.army.task.kind === "duel"), 20_000);
    const guard = [...an.units.values()].find((u) => u.army?.garrison)!;
    expect(await an.command({ t: "recall", unitId: guard.id })).toMatch(/giữ rào/);
    await an.until(() => an.all("others").some((m) => m.show.some((o) => o.duel?.foeId === guard.id && o.duel.battle.history.length > 0)));

    await an.until(() => an.camp.war.occupied, 60_000);
    await an.until(() => siegeOf(an)?.stage === "occupied");
    expect(siegeOf(an)!.mine).toBe("owner");
    expect(await an.command({ t: "train", barracks: "trai_bo", branch: "vach_da", tier: 1, count: 1 })).toMatch(/đang bị chiếm/);
    expect(await an.command({ t: "dispatch", troops: { "sao_vot:1": 1 }, x: spot.x, y: spot.y + 5 })).toMatch(/đang bị chiếm|không đủ/);
    expect(await dich.command({ t: "siegeRaze", siege: id, on: true })).toBeNull();
    await an.until(() => siegeOf(an)?.raze === true);

    await openWindow(300, 0);
    const [an2, dich2] = await Promise.all(["Anh", "Địch"].map(login)) as [Device, Device];
    await expect.poll(async () => (await sql.query("select 1 from sieges")).rowCount, { timeout: 15_000 }).toBe(0);
    await expect.poll(async () => (await sql.query("select x, y, name, by_name from ruins")).rows).toEqual([{ ...spot, name: "Anh", by_name: "Rừng Sâu" }]);
    const { rows: [row] } = await sql.query("select camp_x, camp_y, buildings, craft, war, troops, food, away from camps join players on id = player_id where player_id = $1", [anId]);
    expect(Math.hypot(row.camp_x, row.camp_y)).toBeGreaterThan(470);
    // Trại bị hủy thì nhà về cỡ nhỏ, còn Bậc Trại giữ nguyên.
    expect(row.buildings.trai_bo.level).toBe(1);
    expect(row.craft.ranks.quay_quan).toBe(18);
    expect(row.war).toMatchObject({ occupied: false, best: { trai_bo: 3 } });
    expect(row.war.shieldUntil).toBeGreaterThan(Date.now());
    expect(row.food).toBeLessThan(5_000_000);
    await an2.until(() => notes(an2).some((t) => t.includes("đã bị Rừng Sâu hủy")));
    expect(campOf(an2)).toEqual({ x: row.camp_x, y: row.camp_y });
    await dich2.until(() => notes(dich2).some((t) => t.startsWith("Bạn được chia")));
    const { rows: [winner] } = await sql.query("select war from camps where player_id = $1", [dichId]);
    expect(winner.war.lootPoints).toBeGreaterThan(0);
    // Cuộc vây xong thì quân đi vây tự về.
    await expect.poll(async () => (await sql.query("select count(*)::int as n from units where kind = 'army' and army->'task'->>'kind' = 'camp'")).rows[0].n, { timeout: 15_000 }).toBe(0);
  }, 150_000);

  it("giữ được hết giờ thì có khiên và liên minh kia phải chờ; bỏ chỗ sớm thì dời về vùng nhà còn nguyên", async () => {
    const { ids, an, dich, anId } = await besieged(300, 0, [["dich", 6, 0, 500], ["an", 5, 1, 4_000]]);
    await dich.until(() => siegeOf(dich) !== undefined);
    const { id } = siegeOf(dich)!;
    expect(await an.command({ t: "march", unitId: ids[1], x: 0, y: 0, siege: { id, face: 2 } })).toBeNull();
    await an.until(() => siegeOf(an)!.faces[2]!.defenders === 1, 15_000);
    expect(await dich.command({ t: "march", unitId: ids[0], x: 0, y: 0, siege: { id, face: 2 } })).toBeNull();
    await an.until(() => an.all("report").some(({ report }) => report.kind === "duel" && report.won), 90_000);
    expect(an.units.get(ids[1]!)!.army!.task).toMatchObject({ kind: "camp", face: 2 });
    expect(siegeOf(an)!.faces[2]!.left).toBeGreaterThan(0.5);

    await openWindow(1, 0);
    await expect.poll(async () => (await sql.query("select 1 from sieges")).rowCount, { timeout: 15_000 }).toBe(0);
    const dich2 = await login("Địch");
    expect(await dich2.command({ t: "siegeDeclare", player: anId })).toMatch(/có khiên/);
    await reboot(() => sql.query("update camps set war = war || '{\"shieldUntil\": 0}'"));
    const dich3 = await login("Địch");
    expect(await dich3.command({ t: "siegeDeclare", player: anId })).toMatch(/phải chờ đủ/);
    await reboot(() => sql.query("update camps set war = war || '{\"truces\": {}}'"));
    const [an4, dich4] = await Promise.all(["Anh", "Địch"].map(login)) as [Device, Device];
    expect(await dich4.command({ t: "siegeDeclare", player: anId })).toBeNull();
    expect(await an4.command({ t: "siegeLeave" })).toBeNull();
    await an4.until(() => siegeOf(an4) === undefined && Math.hypot(campOf(an4).x, campOf(an4).y) > 470);
    expect(an4.camp.buildings.trai_bo.level).toBe(3);
    expect(an4.camp.war.exileUntil).toBeGreaterThan(Date.now());
  }, 150_000);

  it("bị chiếm rồi mà phá được hai mặt trong Giờ Chiến sau thì giải vây xong, trại ở nguyên chỗ", async () => {
    const { spot, anId } = await besieged(300, 0, [["an", 6, 0, 4_000], ["an", 0, 6, 4_000]]);
    await reboot(async () => {
      await sql.query("update sieges set body = body || jsonb_build_object('stage', 'occupied', 'opensAt', $1::float8, 'closesAt', $2::float8)", [Date.now(), Date.now() + 600_000]);
      await sql.query("update camps set war = war || '{\"occupied\": true}' where player_id = $1", [anId]);
    }, 300);
    const an = await login("Anh");
    await an.until(() => siegeOf(an) !== undefined);
    const { id } = siegeOf(an)!;
    const armies = [...an.units.values()].filter((u) => u.army);
    for (const unit of armies) expect(await an.command({ t: "march", unitId: unit.id, x: 0, y: 0, siege: { id, face: unit.x > spot.x + 3 ? 2 : 1 } })).toBeNull();
    await an.until(() => !an.camp.war.occupied, 60_000);
    expect(campOf(an)).toEqual(spot);
    expect(an.camp.war.shieldUntil).toBeGreaterThan(Date.now());
  }, 120_000);

  /** Trại của Anh đã bị chiếm, còn lâu mới tới Giờ Chiến sau. */
  const occupied = async (pace: number, dichId: string, anId: string) => {
    await reboot(async () => {
      await sql.query("update sieges set body = body || jsonb_build_object('stage', 'occupied', 'opensAt', $1::float8, 'closesAt', $2::float8, 'fighters', $3::jsonb)",
        [Date.now() + 600_000, Date.now() + 900_000, JSON.stringify([dichId])]);
      await sql.query("update camps set war = war || '{\"occupied\": true}' where player_id = $1", [anId]);
    }, pace);
    const both = await Promise.all(["Anh", "Địch"].map(login)) as [Device, Device];
    for (const d of both) await d.until(() => siegeOf(d) !== undefined);
    return both;
  };

  it("xin đầu hàng ở lại: được đồng ý thì trại ở nguyên chỗ, hai bên không đánh nhau, nộp cống đủ ngày rồi hết hạn", async () => {
    const { spot, anId, dichId } = await besieged(1, 0, []);
    const [an, dich] = await occupied(1, dichId, anId);
    const { id } = siegeOf(dich)!;
    expect(await dich.command({ t: "siegeAnswer", siege: id, yes: true })).toMatch(/Không có lời xin/);
    expect(await dich.command({ t: "siegePlea", how: "rut" })).toMatch(/không bị chiếm/);
    const plea = { t: "siegePlea" as const, id: randomUUID(), how: "o_lai" as const };
    expect(await an.command(plea)).toBeNull();
    expect(await an.command(plea)).toBeNull();
    await dich.until(() => siegeOf(dich)?.plea === "o_lai");
    expect(await an.command({ t: "siegeAnswer", siege: id, yes: true })).toMatch(/không chiếm trại này/);
    expect(await dich.command({ t: "siegeAnswer", siege: id, yes: true })).toBeNull();
    await an.until(() => siegeOf(an) === undefined && an.all("sieges").at(-1)!.tributes.length === 1);
    expect(an.all("sieges").at(-1)!.tributes[0]).toMatchObject({ payer: { name: "Anh" }, to: { tag: "RUNG" }, taking: false, paid: 0 });
    expect(campOf(an)).toEqual(spot);
    expect(an.camp.war.occupied).toBe(false);

    // Hết khiên và hết hạn chờ thì vẫn còn hiệp định giữ yên.
    await reboot(async () => {
      await sql.query("update camps set war = war || '{\"shieldUntil\": 0, \"truces\": {}}'");
      await sql.query("update tributes set paid = $1, next_at = now() + interval '6 seconds'", [SURRENDER.days - 1]);
    });
    const [an2, dich2] = await Promise.all(["Anh", "Địch"].map(login)) as [Device, Device];
    expect(await dich2.command({ t: "siegeDeclare", player: anId })).toMatch(/hiệp định đầu hàng/);
    const [before, mine] = [an2.camp.resources.go, dich2.camp.resources.go];
    await dich2.until(() => notes(dich2).some((t) => t.startsWith("Anh nộp cống ngày 7 trên 7")), 15_000);
    await an2.until(() => notes(an2).some((t) => t.includes("đã hết hạn")));
    expect(dich2.camp.war.lootPoints).toBeGreaterThan(0);
    expect(an2.camp.resources.go).toBeLessThan(before);
    expect(dich2.camp.resources.go).toBeGreaterThan(mine);
    expect((await sql.query("select 1 from tributes")).rowCount).toBe(0);
    expect(await dich2.command({ t: "siegeDeclare", player: anId })).toBeNull();
  }, 90_000);

  it("lời xin bị từ chối thì không xin lại được; xin rút mà không ai trả lời thì hết giờ được rút, dù đã có lệnh hủy", async () => {
    const { anId, dichId } = await besieged(1, 0, []);
    const [an, dich] = await occupied(1, dichId, anId);
    const { id } = siegeOf(dich)!;
    expect(await dich.command({ t: "siegeRaze", siege: id, on: true })).toBeNull();
    expect(await an.command({ t: "siegePlea", how: "o_lai" })).toBeNull();
    expect(await dich.command({ t: "siegeAnswer", siege: id, yes: false })).toBeNull();
    await an.until(() => siegeOf(an)!.refused.includes("o_lai"));
    expect(await an.command({ t: "siegePlea", how: "o_lai" })).toMatch(/đã từ chối/);
    expect(await an.command({ t: "siegePlea", how: "rut" })).toBeNull();
    await openWindow(1, 4);
    const an2 = await login("Anh");
    expect(await an2.command({ t: "siegePlea", how: "rut" })).toMatch(/Đã vào Giờ Chiến/);
    await an2.until(() => Math.hypot(campOf(an2).x, campOf(an2).y) > 470, 15_000);
    expect(an2.camp.buildings.trai_bo.level).toBe(3);
    expect(an2.camp.war.exileUntil - Date.now()).toBeGreaterThan(6.9 * 86_400_000);
    expect((await sql.query("select 1 from ruins union all select 1 from tributes")).rowCount).toBe(0);
  }, 90_000);
});
