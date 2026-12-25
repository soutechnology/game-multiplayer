import { randomUUID } from "node:crypto";
import { describe, expect, it } from "vitest";
import { SETTINGS, THRIFT, gameDay, regionAt, regionCenter, sickCount, type NatureEvent, type Region, type Report } from "@game/shared";
import { Device, clearFog, crowd, login, reboot, sql, terrainNow } from "./device.ts";

const notes = (device: Device) => [...device.all("welcome").flatMap((w) => w.reports), ...device.all("report").map((r) => r.report)]
  .filter((r): r is Extract<Report, { kind: "note" }> => r.kind === "note").map((r) => r.text);
const spiral = (device: Device) => device.all("spiral").at(-1)?.spiral ?? device.all("welcome")[0]!.spiral;
const view = (device: Device, region: Region = "gio_kho") => spiral(device).regions.find((r) => r.region === region)!;
const today = () => gameDay(Date.now(), 1);
/** Đặt sẵn tình hình một vùng. */
const region = (name: Region, body: object) => sql.query("insert into regions (region, body) values ($1, $2) on conflict (region) do update set body = excluded.body", [name, JSON.stringify({ luong: 75, khoe: 90, day: today(), ...body })]);
/** Trại ra khỏi những ngày được miễn. */
const SETTLED = "update camps set nature = nature || '{\"since\": 0}', troops = '{\"vach_da:1\": 2000}', people = 3000";

describe("hai thước của vùng", () => {
  it("thiên tai trừ vào vùng theo phần đã phòng, và người trong vùng được báo khi đổi màu", async () => {
    await crowd(1, ["Có Phòng", "sa_lu"], ["Không Phòng", "sa_lu"]);
    const strikeAt = Date.now() + 4_000;
    const event: NatureEvent = {
      week: 6, kind: "giong_set", levels: { nha: 2, bien_vien: 0, day_can: 0, ron_nuoc: 0 }, storm: false, regions: { gio_kho: { kind: "mua_dam", level: 2 } },
      sirenAt: strikeAt - 3_600_000, lockAt: strikeAt - 1_800_000, strikeAt, endAt: strikeAt + 60_000,
    };
    await reboot(async () => {
      await sql.query(SETTLED);
      await sql.query("insert into disasters (strike_at, body) values ($1, $2)", [new Date(strikeAt), JSON.stringify(event)]);
    });
    const device = await login("Có Phòng");
    expect(view(device)).toMatchObject({ luong: 75, khoe: 90, camps: 2, guarded: 0 });
    expect(await device.command({ t: "guard", at: strikeAt })).toBeNull();
    await device.until(() => view(device).guarded === 1);
    await device.until(() => view(device).luong < 75);
    // Mưa Dầm cấp 2, một nửa số trại đã phòng. Hai tuần đầu vùng nhà không xuống dưới 30.
    expect(view(device)).toMatchObject({ luong: 75 - 50 * 0.7, khoe: 30, why: { luong: "mua_dam", khoe: "mua_dam" } });
    expect(view(device, "moc_khe")).toMatchObject({ luong: 75, khoe: 90 });
    await device.until(() => notes(device).some((t) => t.includes("Sa mạc Gió Khô")));
    const { rows: [{ body }] } = await sql.query("select body from regions where region = 'gio_kho'");
    expect(body.luong).toBe(40);
    await reboot(async () => {});
    expect(view(await login("Có Phòng"))).toMatchObject({ luong: 40, khoe: 30 });
  });

  it("sang ngày thì vùng tự hồi, tắt vòng xoáy thì vùng đứng yên và không ai bị gì", async () => {
    await crowd(1, ["Qua Đêm", "sa_lu"]);
    await reboot(async () => { await sql.query("update lands set opened_at = now() - interval '30 days'"); await region("gio_kho", { luong: 50, khoe: 80, day: today() - 1 }); });
    let device = await login("Qua Đêm");
    await device.until(() => view(device).khoe === 84);
    expect(view(device).luong).toBeGreaterThanOrEqual(53);
    await reboot(async () => {
      await region("gio_kho", { luong: 10, khoe: 10, day: today() - 1 });
      const off = { ...SETTINGS.vong_xoay.parse(undefined), bat: false };
      await sql.query("insert into server_settings (key, value, updated_at) values ('vong_xoay', $1, now())", [JSON.stringify(off)]);
    });
    device = await login("Qua Đêm");
    expect(spiral(device)).toMatchObject({ on: false, bands: [] });
  });

  it("vùng có dịch làm lính ốm mỗi ngày một lần, trại mới thì được miễn", async () => {
    await crowd(1, ["Trại Cũ", "sa_lu"], ["Trại Mới", "sa_lu"]);
    await reboot(async () => {
      await sql.query(SETTLED);
      await sql.query("update camps set nature = nature || jsonb_build_object('since', $1::bigint) where player_id = (select id from accounts where name = 'Trại Mới')", [Date.now()]);
      await region("gio_kho", { khoe: 10 });
    });
    const [old, fresh] = [await login("Trại Cũ"), await login("Trại Mới")];
    await old.until(() => sickCount(old.camp) > 0);
    expect(sickCount(old.camp)).toBe(60);
    expect(old.camp.nature.sick[0]!.name).toBe("dich");
    await new Promise((resolve) => setTimeout(resolve, 2_500));
    expect(sickCount(old.camp)).toBe(60);
    expect(sickCount(fresh.camp)).toBe(0);
  });
});

describe("người chơi giúp vùng", () => {
  it("xe lương đi trên bản đồ, tới nơi thì lương tăng, gửi lại cùng mã không tính hai lần", async () => {
    await crowd(1, ["Chở Lương", "sa_lu"]);
    await reboot(() => region("gio_kho", { luong: 40 }), 1);
    const device = await login("Chở Lương");
    const food = device.camp.resources.luong;
    const id = randomUUID();
    expect(await device.command({ t: "aid", id, region: "gio_kho", aid: "luong" })).toBeNull();
    expect(await device.command({ t: "aid", id, region: "gio_kho", aid: "luong" })).toBeNull();
    expect(food - device.camp.resources.luong).toBeGreaterThan(1_000);
    expect(device.camp.nature.aid.luong).toBe(1);
    expect(device.camp.craft.today.quay_quan).toBeGreaterThan(0);
    // Ít người chơi thì một chuyến đã đủ mức của ngày.
    expect(await device.command({ t: "aid", region: "gio_kho", aid: "luong" })).toMatch(/nhận đủ/);
    expect(await device.command({ t: "aid", region: "gio_kho", aid: "thuoc" })).toMatch(/đang lành/);
    await device.until(() => device.all("others").some((o) => o.show.some((e) => e.kind === "cart")));
    await reboot(() => sql.query("update wanderers set body = jsonb_set(body, '{march,arriveAt}', to_jsonb($1::bigint))", [Date.now()]));
    const again = await login("Chở Lương");
    await again.until(() => view(again).luong === 44);
    expect((await sql.query("select 1 from wanderers")).rowCount).toBe(0);
  });

  it("ăn no hay ăn dè đổi được bằng lệnh khi sắp hết thức ăn", async () => {
    await crowd(1, ["Ăn Dè", "sa_lu"]);
    await reboot(() => sql.query("update camps set food = 300, people = 100, troops = '{\"vach_da:1\": 5000}'"));
    const device = await login("Ăn Dè");
    expect(await device.command({ t: "meal", meal: "de" })).toBeNull();
    expect(device.camp.nature.meal).toBe("de");
    expect(await device.command({ t: "meal", meal: "no" })).toBeNull();
    expect(device.camp.nature.meal).toBe("no");
    await reboot(() => sql.query("update camps set food = 5000000"));
    const full = await login("Ăn Dè");
    expect(await full.command({ t: "meal", meal: "de" })).toMatch(/còn đủ/);
    expect(THRIFT.eats).toBe(0.5);
  });
});

/** Một ô ngay cạnh trại, cùng vùng với trại. Trại dựng ngẫu nhiên nên có khi sát ranh giới, lệch cố định một phía là sang vùng khác. */
const beside = (x: number, y: number) => [[6, 6], [-6, 6], [6, -6], [-6, -6]].map(([dx, dy]) => [x + dx!, y + dy!] as const).find(([bx, by]) => regionAt(bx, by) === regionAt(x, y))!;

/** Đặt một Đoàn Chạy Đói đang chờ ngay cạnh trại. */
async function band(name: string, over: object = {}): Promise<string> {
  const { rows: [{ camp_x: x, camp_y: y }] } = await sql.query("select camp_x, camp_y from players p join accounts a on a.id = p.id where name = $1", [name]);
  const id = randomUUID();
  const at = beside(Number(x), Number(y));
  const body = { kind: "band", from: "cat_lun", to: "gio_kho", sick: false, march: { path: [at, at], speed: 1, departAt: Date.now() - 2_000, arriveAt: Date.now() - 1_000 }, until: Date.now() + 86_400_000, site: null, ...over };
  await sql.query("insert into wanderers (id, body) values ($1, $2)", [id, JSON.stringify(body)]);
  return id;
}

describe("đoàn chạy đói", () => {
  it("vùng đói thì mỗi ngày hai đoàn đi sang vùng bên còn nhiều lương nhất", async () => {
    await crowd(1, ["Xem Đoàn", "sa_lu"]);
    await reboot(async () => {
      await sql.query("update lands set opened_at = now() - interval '30 days'");
      await region("cat_lun", { luong: 10, day: today() - 1 });
      for (const r of ["oc_dao_cam", "co_thu", "pho_chim"] as const) await region(r, { luong: 50 });
    });
    const device = await login("Xem Đoàn");
    await device.until(() => view(device, "cat_lun").luong === 15 || view(device, "cat_lun").luong > 10);
    const { rows } = await sql.query("select body from wanderers");
    expect(rows.map((r) => [r.body.kind, r.body.from, r.body.to])).toEqual([["band", "cat_lun", "gio_kho"], ["band", "cat_lun", "gio_kho"]]);
  });

  it("đón về thì thêm dân, tiễn về thì vùng cũ thêm lương, mỗi ngày tối đa hai đoàn", async () => {
    await crowd(1, ["Đón Đoàn", "sa_lu"]);
    let ids: string[] = [];
    await reboot(async () => {
      await sql.query(SETTLED);
      await region("cat_lun", { luong: 20 });
      ids = [await band("Đón Đoàn", { sick: true }), await band("Đón Đoàn"), await band("Đón Đoàn")];
    });
    const device = await login("Đón Đoàn");
    await device.until(() => spiral(device).bands.length === 3);
    await device.until(() => device.all("others").some((o) => o.show.some((e) => e.kind === "band" && e.band!.sick)));
    const { people } = device.camp;
    expect(await device.command({ t: "band", band: ids[0]!, act: "don" })).toBeNull();
    expect(device.camp.people).toBeGreaterThan(people + 100);
    expect(sickCount(device.camp)).toBe(40);
    expect(await device.command({ t: "band", band: ids[0]!, act: "don" })).toMatch(/không còn/);
    expect(await device.command({ t: "band", band: ids[1]!, act: "tien" })).toBeNull();
    await device.until(() => view(device, "cat_lun").luong === 21);
    expect(await device.command({ t: "band", band: ids[2]!, act: "tien" })).toMatch(/hai đoàn/);
  });

  it("không ai giúp thì thành cướp, đánh thắng như một bầy thú rồi cướp biến mất", async () => {
    await crowd(1, ["Dẹp Cướp", "sa_lu"]);
    await reboot(async () => {
      await clearFog();
      await sql.query("update camps set troops = '{\"vach_da:1\": 2000}'");
      const rules = { ...SETTINGS.vong_xoay.parse(undefined), cuop: 1 };
      await sql.query("insert into server_settings (key, value, updated_at) values ('vong_xoay', $1, now())", [JSON.stringify(rules)]);
      await band("Dẹp Cướp", { until: Date.now() - 1 });
    }, 200);
    const all = { t: "view", x0: -20, y0: -20, x1: 20, y1: 20 };
    const device = await login("Dẹp Cướp");
    device.send(all);
    const camped = () => [...device.sites.values()].find((s) => s.kind === "beast" && s.bandit);
    await device.until(() => camped() !== undefined);
    const site = camped()!;
    expect(regionAt(site.x, site.y)).toBe("gio_kho");
    // Tắt bật lại thì cướp vẫn đứng đó.
    await reboot(async () => {}, 200);
    const back = await login("Dẹp Cướp");
    back.send(all);
    await back.until(() => back.sites.has(site.id));
    expect(await back.command({ t: "dispatch", troops: { "vach_da:1": 300 }, x: site.x, y: site.y })).toBeNull();
    await back.until(() => back.all("report").some((r) => r.report.kind === "battle"), 15_000);
    expect(back.all("report").map((r) => r.report).find((r) => r.kind === "battle")).toMatchObject({ won: true, bandit: true });
    await back.until(() => !back.sites.has(site.id));
    expect((await sql.query("select 1 from wanderers where body->'site' <> 'null'")).rowCount).toBe(0);
    expect((await sql.query("select 1 from sites where x = $1 and y = $2", [site.x, site.y])).rowCount).toBe(0);
  });

  it("cướp lấy tối đa một phần tư hàng của đoàn hàng đi qua, mỗi đoàn hàng một lần", async () => {
    await crowd(1, ["Người Gửi", "sa_lu"], ["Người Nhận", "sa_lu"]);
    const { rows } = await sql.query("select p.id, name, camp_x, camp_y from players p join accounts a on a.id = p.id order by name");
    await reboot(async () => {
      const [from, to] = rows;
      const path = [[from.camp_x, from.camp_y], [to.camp_x, to.camp_y]];
      const long = Math.hypot(path[1]![0] - path[0]![0], path[1]![1] - path[0]![1]);
      const now = Date.now();
      // Đoàn hàng tới chỗ cướp sau 10 giây, đủ lâu để máy chủ bật xong dù máy đang bận.
      const ambush = [0, 1].map((axis) => Math.round(path[0]![axis]! + ((path[1]![axis]! - path[0]![axis]!) * 12) / 62)) as [number, number];
      await sql.query("insert into convoys (id, from_id, to_id, bag, arrive_at, march) values ($1, $2, $3, $4, $5, $6)",
        [randomUUID(), from.id, to.id, JSON.stringify({ go: 1_000 }), new Date(now + 60_000), JSON.stringify({ path, speed: long / 62, departAt: now - 2_000, arriveAt: now + 60_000 })]);
      await band("Người Gửi", { until: now + 86_400_000, site: { x: ambush[0], y: ambush[1], level: 2 } });
    });
    const device = await login("Người Nhận");
    await device.until(() => notes(device).some((t) => t.includes("Đám Cướp Đói")), 30_000);
    expect((await sql.query("select bag, robbed from convoys")).rows).toEqual([{ bag: { go: 750 }, robbed: true }]);
  });

  it("trinh sát tới vùng đang đói thì báo tin và được điểm Dò đường", async () => {
    await crowd(1, ["Báo Tin", "sa_lu"]);
    const [x, y] = regionCenter("cat_lun");
    await reboot(async () => {
      await region("cat_lun", { luong: 20 });
      await sql.query("update units set x = $1, y = $2 where kind = 'scout'", [x + 3, y]);
    });
    const device = await login("Báo Tin");
    const before = device.camp.craft.today.do_duong;
    expect(await device.command({ t: "march", unitId: device.unit("scout").id, x, y })).toBeNull();
    await device.until(() => (device.camp.nature.news.cat_lun ?? 0) > Date.now(), 15_000);
    expect(notes(device).at(-1)).toMatch(/Lũy Cát Lún/);
    expect(device.camp.craft.today.do_duong).toBeGreaterThan(before);
  });
});

it("vùng thiếu lương thì chuyến thức ăn ít đi, trại mới được miễn thì không", async () => {
  await crowd(1, ["Đi Hái", "sa_lu"]);
  const { terrain } = await terrainNow();
  expect(terrain.landTiles()).toBeGreaterThan(0);
  const amounts: number[] = [];
  for (const [luong, since] of [[75, 0], [40, 0], [40, Date.now()]] as const) {
    await reboot(async () => {
      await clearFog();
      await sql.query("delete from units where kind = 'army'");
      await sql.query("update camps set troops = '{\"vach_da:1\": 2000}', away = 0, gather = '{\"day\":0,\"count\":0}', nature = nature || jsonb_build_object('since', $1::bigint)", [since]);
      await region("gio_kho", { luong });
    }, 1);
    const device = await login("Đi Hái");
    device.send({ t: "view", x0: -20, y0: -20, x1: 20, y1: 20 });
    const near = () => [...device.sites.values()].filter((s) => s.kind === "node" && s.resource === "luong" && regionAt(s.x, s.y) === "gio_kho" && !s.busy)
      .sort((a, b) => Math.hypot(a.x - 0, a.y - 0) - Math.hypot(b.x, b.y) || a.id.localeCompare(b.id));
    await device.until(() => near().length > 0);
    const { camp } = device.all("welcome")[0]!.player;
    const [site] = near().sort((a, b) => Math.hypot(a.x - camp.x, a.y - camp.y) - Math.hypot(b.x - camp.x, b.y - camp.y));
    expect(await device.command({ t: "dispatch", troops: { "vach_da:1": 300 }, x: site!.x, y: site!.y })).toBeNull();
    await reboot(() => sql.query("update units set march = jsonb_set(march, '{arriveAt}', to_jsonb($1::bigint)) where kind = 'army'", [Date.now()]));
    await login("Đi Hái").then((d) => d.until(() => { const task = [...d.units.values()].find((u) => u.army)?.army?.task; return task?.kind === "gather" && task.until !== null; }));
    amounts.push((await sql.query("select army->'harvest'->>'amount' as amount from units where kind = 'army'")).rows[0].amount * 1);
  }
  expect(amounts[1]! / amounts[0]!).toBeCloseTo(0.85, 2);
  expect(amounts[2]! / amounts[0]!).toBeCloseTo(1, 2);
}, 60_000);

