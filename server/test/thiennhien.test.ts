import { randomUUID } from "node:crypto";
import { beforeEach, describe, expect, it } from "vitest";
import { FOG_CELL, SEASON_WEEKS, SPRING, Tile, countTroops, isFleet, type Disaster, type NatureEvent, type Report } from "@game/shared";
import { codeAt, stepAt } from "../src/totp.ts";
import { Device, app, clearFog, crowd, login, newAdmin, openGround, reboot, register, sql, terrainNow } from "./device.ts";

const change = (key: string, value: unknown, base = 0) => ({ key, base, value, note: "" });
async function admin(): Promise<(payload: object) => Promise<number>> {
  const { name, password, secret } = await newAdmin();
  const { token } = (await app.admin.inject({ method: "POST", url: "/login", payload: { name, password, code: codeAt(secret, stepAt(Date.now())) } })).json();
  return async (payload) => (await app.admin.inject({ method: "POST", url: "/settings", payload, headers: { authorization: `Bearer ${token}` } })).statusCode;
}

/** Đặt sẵn một đợt đã báo động, ập tới sau `inMs` và kéo dài `lasts`. */
async function plan(kind: Disaster, over: Partial<NatureEvent> = {}, inMs = 1_500, lasts = 2_500): Promise<NatureEvent> {
  const strikeAt = Date.now() + inMs;
  const event: NatureEvent = { week: 0, kind, levels: { nha: 2, bien_vien: 2, day_can: 2, ron_nuoc: 2 }, storm: false, sirenAt: strikeAt - 3_600_000, lockAt: strikeAt - 1_800_000, strikeAt, endAt: strikeAt + lasts, ...over };
  await sql.query("insert into disasters (strike_at, body) values ($1, $2)", [new Date(strikeAt), JSON.stringify(event)]);
  return event;
}
const TROOPS = "update camps set troops = '{\"vach_da:1\": 2000}', people = 9000, buildings = jsonb_set(jsonb_set(jsonb_set(buildings, '{ruong,level}', '3'), '{xuong_go,level}', '3'), '{benh_xa,level}', '3')";
const reports = <K extends Report["kind"]>(device: Device, kind: K) =>
  [...device.all("welcome").flatMap((w) => w.reports), ...device.all("report").map((r) => r.report)].filter((r): r is Extract<Report, { kind: K }> => r.kind === kind);

beforeEach(async () => { await sql.query("truncate admins, gifts cascade"); });

describe("thiên tai", () => {
  it("ập tới mọi trại kể cả người vắng mặt, sửa và chữa được, rồi có cứu trợ và cơ hội", async () => {
    await crowd(1, ["Có Mặt", "sa_lu"], ["Đi Vắng", "sa_lu"]);
    await reboot(async () => { await sql.query(TROOPS); await plan("giong_set"); }, 20_000);
    const device = await login("Có Mặt");
    expect(device.all("welcome")[0]!.nature.events[0]).toMatchObject({ kind: "giong_set" });
    await device.until(() => reports(device, "strike").length === 1);
    const { blow, level } = reports(device, "strike")[0]!;
    expect(level).toBe(2);
    expect(blow).toMatchObject({ prepared: false, sick: 200 });
    expect(blow.goods.go).toBeGreaterThan(0);
    expect(blow.buildings).toHaveLength(3);
    await device.until(() => reports(device, "aftermath").length === 1);
    expect(reports(device, "aftermath")[0]!.after).toMatchObject({ minutes: 15, boon: "go", illness: null });
    // Người vắng mặt được ghi sau, nên có thể còn thiếu lúc người đang chơi vừa nhận tin.
    await expect.poll(async () => (await sql.query("select a.name, body->>'kind' as kind from reports r join accounts a on a.id = r.player_id where body->>'kind' in ('strike', 'aftermath') order by 1, 2")).rows, { timeout: 15_000 }).toHaveLength(4);
  });

  it("đã phòng thì nhẹ hơn, sửa nhà và chữa bệnh chạy đúng", async () => {
    await crowd(1, ["Cẩn Thận", "sa_lu"]);
    let event!: NatureEvent;
    await reboot(async () => { await sql.query(TROOPS); event = await plan("giong_set", {}, 6_000, 60_000); });
    const device = await login("Cẩn Thận");
    expect(await device.command({ t: "guard", at: event.strikeAt + 1 })).toMatch(/vừa đổi/);
    expect(await device.command({ t: "repair" })).toMatch(/Không có nhà/);
    expect(await device.command({ t: "cure" })).toMatch(/Không có ai ốm/);
    const wood = device.camp.resources.go;
    expect(await device.command({ t: "guard", at: event.strikeAt })).toBeNull();
    expect(device.camp.resources.go).toBeLessThan(wood);
    expect(await device.command({ t: "guard", at: event.strikeAt })).toMatch(/đã phòng xong/);
    await device.until(() => reports(device, "strike").length === 1);
    expect(reports(device, "strike")[0]!.blow).toMatchObject({ prepared: true, sick: 40, buildings: ["xuong_go"] });
    expect(await device.command({ t: "repair" })).toBeNull();
    expect((device.camp.nature.repairUntil! - Date.now()) / 60_000).toBeCloseTo(30, 0);
    expect(await device.command({ t: "cure" })).toBeNull();
    expect(device.camp.nature.sick[0]).toMatchObject({ cured: true });
    expect(await device.command({ t: "cure" })).toMatch(/đang chữa/);
  });

  it("bật lại máy chủ giữa đợt thì không ai bị hai lần", async () => {
    await crowd(1, ["Một Lần", "sa_lu"]);
    await reboot(async () => { await sql.query(TROOPS); await plan("sat_lo", {}, 500, 60_000); });
    const device = await login("Một Lần");
    await device.until(() => reports(device, "strike").length === 1);
    const { sick } = device.camp.nature;
    await reboot(async () => {});
    const again = await login("Một Lần");
    await new Promise((done) => setTimeout(done, 1_800));
    expect(reports(again, "strike")).toHaveLength(1);
    expect(again.camp.nature.sick).toEqual(sick);
  });

  it("người mới được miễn đợt theo lịch, và đợt bị bỏ thì trả lại vật liệu phòng", async () => {
    await crowd(1, ["Người Mới", "sa_lu"]);
    let event!: NatureEvent;
    await reboot(async () => { await sql.query(TROOPS); event = await plan("giong_set", { week: 6 }, 4_000, 60_000); });
    const device = await login("Người Mới");
    expect(await device.command({ t: "guard", at: event.strikeAt })).toMatch(/9 ngày đầu/);
    await device.until(() => reports(device, "strike").length === 1);
    expect(reports(device, "strike")[0]).toMatchObject({ exempt: expect.stringMatching(/được miễn/), blow: { goods: {}, buildings: [], sick: 0 } });

    await reboot(async () => { await sql.query("truncate disasters"); event = await plan("ret_muon", {}, 60_000); });
    const back = await login("Người Mới");
    const wood = back.camp.resources.go;
    expect(await back.command({ t: "guard", at: event.strikeAt })).toBeNull();
    const paid = back.camp.nature.ready!.paid.go!;
    await reboot(() => sql.query("truncate disasters"));
    const last = await login("Người Mới");
    await last.until(() => last.camp.nature.ready === null);
    expect(paid).toBeGreaterThan(0);
    expect(last.camp.resources.go).toBeGreaterThanOrEqual(wood - 1);
  });

  it("đang có thiên tai thì không dời trại được", async () => {
    await crowd(1, ["Chạy Lũ", "sa_lu"]);
    await reboot(() => plan("lu_tuyet_tan", {}, 60_000));
    const device = await login("Chạy Lũ");
    const { camp } = device.all("welcome")[0]!.player;
    expect(await device.command({ t: "relocate", x: camp.x + 20, y: camp.y })).toMatch(/Lũ Tuyết Tan đang tới/);
  });

  it("thuyền ở ngoài bến trúng bão, thuyền trong bến thì không, và mỗi đoàn chỉ trúng một lần", async () => {
    await crowd(1, ["Thuyền Trưởng", "sa_lu"]);
    const { terrain } = await terrainNow();
    const { berth } = terrain.docks.find((d) => d.faction === "sa_lu")!;
    const out = terrain.nearest(145, 0, (x, y) => terrain.onSea(x, y) && terrain.tile(x, y) === Tile.Water)!;
    const { rows: [{ id: owner }] } = await sql.query("select id from players");
    await reboot(async () => {
      for (const [x, y] of [berth, out]) {
        await sql.query("insert into units (id, player_id, kind, x, y, march, army) values ($1, $2, 'army', $3, $4, null, $5)", [randomUUID(), owner, x + 0.5, y + 0.5,
          JSON.stringify({ troops: { "thuyen_khoet:1": 100 }, wounded: {}, task: { kind: "hold" }, load: null, food: 1e6, fedAt: Date.now() })]);
      }
      await sql.query("update camps set away = 200");
      await plan("sat_lo", { storm: true, levels: { nha: 0, bien_vien: 0, day_can: 0, ron_nuoc: 0 } }, 300, 60_000);
    });
    const device = await login("Thuyền Trưởng");
    await device.until(() => reports(device, "note").length === 1);
    await new Promise((done) => setTimeout(done, 1_500));
    const fleets = [...device.units.values()].filter((u) => u.army && isFleet(u.army.troops));
    expect(fleets.map((u) => countTroops(u.army!.wounded)).sort()).toEqual([0, 15]);
    expect(reports(device, "note")[0]!.text).toMatch(/15 thuyền hư/);
  });
});

describe("quản trị viên", () => {
  it("gọi thử một đợt thì còi kêu ngay, và một lần bấm chỉ ra một đợt", async () => {
    const device = await Device.join(await register("Nghe Còi"));
    const post = await admin();
    expect(await post(change("goi_thien_tai", { luc: 123, loai: "mua_dam", cap: 1 }))).toBe(200);
    await device.until(() => device.all("nature").some((m) => m.nature.events[0]?.week === 0));
    const event = device.all("nature").at(-1)!.nature.events[0]!;
    expect(event).toMatchObject({ kind: "mua_dam", levels: { nha: 1, ron_nuoc: 1 }, storm: true });
    expect((event.strikeAt - Date.now()) / 60_000).toBeCloseTo(10, 0);
    await reboot(async () => {});
    await new Promise((done) => setTimeout(done, 1_500));
    expect((await sql.query("select 1 from disasters")).rowCount).toBe(1);
  });

  it("tắt lịch hoặc đổi lịch thì người đang chơi thấy ngay, số sai thì bị từ chối", async () => {
    const device = await Device.join(await register("Xem Lịch"));
    expect(device.all("welcome")[0]!.nature.events).toHaveLength(SEASON_WEEKS);
    const post = await admin();
    const value = { bat: true, muc: 1, tran_chuyen: 15, tran_linh: 0.05, mien_ngay: 9, lich: SPRING };
    expect(await post(change("thien_tai", { ...value, muc: 3 }))).not.toBe(200);
    expect(await post(change("thien_tai", { ...value, lich: SPRING.slice(1) }))).not.toBe(200);
    expect(await post(change("thien_tai", { ...value, bat: false }))).toBe(200);
    await device.until(() => device.all("nature").some((m) => !m.nature.on && m.nature.events.length === 0));
  });
});

describe("biển rút", () => {
  it("vành chưa mở nằm dưới nước, tới lúc mở thì đất lộ ra, thuyền lùi về nước và người đang xem thấy ngay", async () => {
    await crowd(1, ["Chờ Triều", "sa_lu"]);
    const { terrain } = await terrainNow();
    const dry = terrain.nearest(230, 0, (x, y) => terrain.onMainland(x, y) && terrain.nearest(x, y, (a, b) => terrain.onSea(a, b), 3) === null)!;
    const { rows: [{ id: owner }] } = await sql.query("select id from players");
    await reboot(async () => {
      await clearFog();
      await sql.query("insert into server_settings (key, value, updated_at) values ('ngay_mo_vung', $1, now())", [JSON.stringify({ bien_vien: 1, day_can: 29, ron_nuoc: 50 })]);
      await sql.query("insert into units (id, player_id, kind, x, y, march, army) values ($1, $2, 'army', $3, $4, null, $5)", [randomUUID(), owner, dry[0] + 0.5, dry[1] + 0.5,
        JSON.stringify({ troops: { "thuyen_khoet:1": 10 }, wounded: {}, task: { kind: "hold" }, load: null, food: 1e6, fedAt: Date.now() })]);
      await sql.query("update camps set away = 10");
    });
    const device = await login("Chờ Triều");
    const tileAt = (x: number, y: number) => {
      const [cx, cy] = [Math.floor(x / FOG_CELL), Math.floor(y / FOG_CELL)];
      const data = device.all("cells").flatMap((m) => m.cells).filter(([a, b]) => a === cx && b === cy).at(-1)?.[2];
      return data && Buffer.from(data, "base64")[(y - cy * FOG_CELL) * FOG_CELL + (x - cx * FOG_CELL)];
    };
    expect(device.all("welcome")[0]!.nature.drowned).toEqual(["day_can", "ron_nuoc"]);
    device.send({ t: "view", x0: -10, y0: -10, x1: 10, y1: 10 });
    await device.until(() => tileAt(...dry) !== undefined);
    expect(tileAt(...dry)).toBe(Tile.Water);
    const boat = [...device.units.values()].find((u) => u.army)!;
    expect([Math.floor(boat.x), Math.floor(boat.y)]).toEqual(dry);

    const post = await admin();
    // Bản ghi cấu hình đặt thẳng vào bảng nên nhật ký chưa có lần đổi nào.
    expect(await post(change("ngay_mo_vung", { bien_vien: 1, day_can: 1, ron_nuoc: 50 }))).toBe(200);
    await device.until(() => device.all("tide").length === 1);
    expect(device.all("tide")[0]).toMatchObject({ ring: "day_can", out: true });
    await device.until(() => tileAt(...dry) !== Tile.Water);
    await device.until(() => reports(device, "note").some((r) => /Nước rút/.test(r.text)));
    const moved = device.units.get(boat.id)!;
    expect(terrain.onSea(Math.floor(moved.x), Math.floor(moved.y))).toBe(true);
    expect(moved.army!.troops).toEqual({ "thuyen_khoet:1": 10 });
    expect(tileAt(0, 0)).toBe(Tile.Water);
  });

  it("đóng lại một vành: không có trại thì nước dâng và quân lên bờ, có trại thì giữ khô", async () => {
    await crowd(1, ["Lội Nước", "sa_lu"], ["Ở Đáy", "ky_nguyen"]);
    const { terrain } = await terrainNow();
    const spot = terrain.nearest(230, 20, (x, y) => terrain.onMainland(x, y))!;
    const { rows: [{ id: owner }] } = await sql.query("select id from accounts where name = 'Lội Nước'");
    await reboot(async () => {
      await sql.query("insert into units (id, player_id, kind, x, y, march, army) values ($1, $2, 'army', $3, $4, null, $5)", [randomUUID(), owner, spot[0] + 0.5, spot[1] + 0.5,
        JSON.stringify({ troops: { "vach_da:1": 50 }, wounded: {}, task: { kind: "hold" }, load: null, food: 1e6, fedAt: Date.now() })]);
      await sql.query("update camps set away = 50 where player_id = $1", [owner]);
    });
    const device = await login("Lội Nước");
    const post = await admin();
    expect(await post(change("ngay_mo_vung", { bien_vien: 1, day_can: 29, ron_nuoc: 50 }))).toBe(200);
    await device.until(() => device.all("tide").length === 2);
    await device.until(() => reports(device, "note").some((r) => /Nước dâng/.test(r.text)));
    const army = [...device.units.values()].find((u) => u.army)!;
    expect(countTroops(army.army!.troops)).toBe(50);
    expect(Math.hypot(army.x, army.y)).toBeGreaterThan(290);

    const ground = await openGround();
    const k = 230 / Math.hypot(ground.x, ground.y);
    const low = terrain.nearest(Math.round(ground.x * k), Math.round(ground.y * k), (x, y) => terrain.onMainland(x, y))!;
    await reboot(() => sql.query("update players set camp_x = $1, camp_y = $2 where id <> $3", [...low, owner]));
    const later = await login("Lội Nước");
    expect(later.all("welcome")[0]!.nature.drowned).toEqual(["ron_nuoc"]);
  });
});
