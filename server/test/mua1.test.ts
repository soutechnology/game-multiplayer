import { randomUUID } from "node:crypto";
import { describe, expect, it } from "vitest";
import { BUILDINGS, SITES, countTroops, levelRow, soldiersTotal, walkableFrom, type Building, type Site, homeDepth, type Report } from "@game/shared";
import { landOwner } from "../src/sites.ts";
import { app, beyondStart, boot, Device, reboot, register, sql, terrainNow } from "./device.ts";

const FAST = 2_000;
const whole = { t: "view", x0: -30, y0: -30, x1: 30, y1: 30 };

async function fastBoot(pace = FAST): Promise<void> {
  await app.close();
  await boot(pace);
}

async function newcomer(name: string, faction = "hai_dang"): Promise<{ device: Device; token: string; home: { x: number; y: number } }> {
  const token = await register(name, faction);
  const device = await Device.join(token);
  device.send(whole);
  await device.until(() => device.sites.size > 0 && device.all("cells").length > 0);
  return { device, token, home: device.all("welcome")[0]!.player.camp };
}

/** Người đã dựng đủ mọi nhà cỡ nhỏ, riêng Bãi Tập Giáo cỡ lớn, và Hái lượm cấp 3, để thử những việc cần nhà. */
async function settled(name: string, pace = 1) {
  const { token, home } = await newcomer(name);
  await reboot(() => sql.query("update camps set food = 9000, wood = 9000, stone = 9000, craft = jsonb_set(craft, '{ranks,hai_luom}', '3'), buildings = jsonb_set((select jsonb_object_agg(key, value || '{\"level\": 1}') from jsonb_each(buildings)), '{trai_bo,level}', '3')"), pace);
  const device = await Device.join(token);
  device.send(whole);
  await device.until(() => device.sites.size > 0 && device.all("cells").length > 0);
  return { device, token, home };
}

/** Chỗ gần trại nhất thỏa điều kiện. */
/** Chỗ gần nhất mà quân đi bộ tới được. Bản đồ ngẫu nhiên nên chỗ gần nhất theo đường chim bay có khi bị núi vây. */
const nearest = (d: Device, home: { x: number; y: number }, ok: (s: Site) => boolean) => {
  const reach = walkableFrom(home.x, home.y + 2, d.canWalk);
  return [...d.sites.values()].filter((s) => ok(s) && reach.has(`${s.x},${s.y}`)).sort((a, b) => Math.hypot(a.x - home.x, a.y - home.y) - Math.hypot(b.x - home.x, b.y - home.y))[0]!;
};

const army = (d: Device) => [...d.units.values()].find((u) => u.army);

/** Đem 50 lính đánh bầy cấp 1 gần nhất. */
async function attackNearest(device: Device, home: { x: number; y: number }): Promise<Site> {
  const beast = nearest(device, home, (s) => s.kind === "beast" && s.level === 1);
  expect(await device.command({ t: "dispatch", troops: { "vach_da:1": 50 }, x: beast.x, y: beast.y })).toBeNull();
  return beast;
}

describe("xây trại", () => {
  it("bắt đầu chỉ có Lều Thủ Lĩnh, tự dựng từng nhà, thưởng nhận một lần, cả hai máy cùng thấy", async () => {
    await fastBoot();
    const { device: web, token } = await newcomer("ThoDung");
    const phone = await Device.join(token, "mobile");
    const level = (d: Device) => (b: Building) => d.camp.buildings[b].level;
    expect(BUILDINGS.filter((b) => level(web)(b) > 0)).toEqual(["nha_chinh"]);

    expect(await web.command({ t: "claim", quest: "ruong_1" })).toMatch(/chưa xong/);
    expect(await web.command({ t: "upgrade", building: "ruong" })).toMatch(/chọn chỗ dựng/);
    expect(await web.command({ t: "build", building: "mo_quang", x: 16, y: 1 })).toMatch(/Cần Bậc Trại 18/);
    expect(await web.command({ t: "build", building: "ruong", x: 8, y: 7 })).toMatch(/không đặt vừa/);
    const wood = web.camp.resources.go;
    expect(await web.command({ t: "build", building: "ruong", x: 3, y: 2 })).toBeNull();
    expect(web.camp.resources.go).toBeLessThan(wood - 149);
    await phone.until(() => level(phone)("ruong") === 1);
    expect(phone.camp.buildings.ruong).toEqual({ level: 1, x: 3, y: 2 });
    expect(await web.command({ t: "build", building: "ruong", x: 3, y: 12 })).toMatch(/đã có rồi/);

    const id = randomUUID();
    const before = web.camp.resources.go;
    expect(await web.command({ t: "claim", quest: "ruong_1", id })).toBeNull();
    expect(await web.command({ t: "claim", quest: "ruong_1", id })).toBeNull();
    expect(await web.command({ t: "claim", quest: "ruong_1" })).toMatch(/đã nhận/);
    expect(web.camp.resources.go - before).toBeGreaterThanOrEqual(150);
    expect(web.camp.resources.go - before).toBeLessThan(160);
    expect(await web.command({ t: "claim", quest: "tidied_1" })).toMatch(/chưa mở/);
    // Khai hoang mở ngay từ đầu, chỉ cần đạt mốc.
    expect(await web.command({ t: "claim", quest: "kh_wins_5" })).toMatch(/chưa xong/);
    expect(await web.command({ t: "upgrade", building: "ruong" })).toMatch(/Hái lượm cấp 3 hoặc Bậc Trại 15/);
    expect(await web.command({ t: "upgrade", building: "nha_chinh" })).not.toBeNull();
  });

  it("nhà mới phải đợi dựng xong, còn nới nhà dưới 5 phút thì chạm là xong", async () => {
    const { device } = await newcomer("VoiDung");
    expect(await device.command({ t: "build", building: "ruong", x: 1, y: 1 })).toBeNull();
    const [job] = device.camp.jobs;
    expect(job!.endAt - job!.startAt).toBe(10_000);
    expect(await device.command({ t: "finish", jobId: job!.id })).toMatch(/chưa xong ngay/);
    const { device: builder } = await settled("NangNhanh");
    const minutes = builder.camp.speedupMinutes;
    expect(await builder.command({ t: "upgrade", building: "ruong" })).toBeNull();
    expect(await builder.command({ t: "finish", jobId: builder.camp.jobs[0]!.id })).toBeNull();
    await builder.until(() => builder.camp.buildings.ruong.level === 2);
    expect(builder.camp.speedupMinutes).toBe(minutes);
  }, 30_000);

  it("việc hôm nay: chưa đủ điểm thì không nhận được", async () => {
    const { device } = await newcomer("ViecNgay");
    expect(await device.command({ t: "claim_daily", craft: "che_tac" })).toMatch(/chưa xong/);
    expect(await device.command({ t: "build", building: "ruong", x: 1, y: 1 })).toBeNull();
    await device.until(() => device.camp.buildings.ruong.level === 1, 20_000);
    await device.until(() => device.camp.craft.today.che_tac >= 20, 20_000);
    expect(await device.command({ t: "build", building: "xuong_go", x: 6, y: 1 })).toBeNull();
    await device.until(() => device.camp.craft.today.che_tac >= 30, 20_000);
    const minutes = device.camp.speedupMinutes;
    expect(await device.command({ t: "claim_daily", craft: "che_tac" })).toBeNull();
    expect(device.camp.speedupMinutes).toBe(minutes + 5);
    expect(await device.command({ t: "claim_daily", craft: "che_tac" })).toMatch(/đã nhận/);
  }, 60_000);

  it("rút ngắn chỉ trừ đúng số giây việc đó còn lại", async () => {
    const { device } = await newcomer("TruGiay");
    const before = device.camp.speedupMinutes;
    expect(await device.command({ t: "build", building: "ruong", x: 1, y: 1 })).toBeNull();
    expect(await device.command({ t: "speedup", jobId: device.camp.jobs[0]!.id, minutes: 1 })).toBeNull();
    await device.until(() => device.camp.buildings.ruong.level === 1);
    // Việc dài 10 giây nên chỉ mất tối đa 10 giây, không mất cả phút.
    expect(before - device.camp.speedupMinutes).toBeGreaterThan(0);
    expect(before - device.camp.speedupMinutes).toBeLessThanOrEqual(10 / 60 + 1e-9);
  }, 30_000);

  it("dời nhà được, nhưng không đè lên nhà khác và không dời được nhà chưa dựng", async () => {
    const { device: fresh } = await newcomer("ChuaDung");
    expect(await fresh.command({ t: "place", building: "kho", x: 5, y: 10 })).toMatch(/chưa dựng/);
    const { device } = await settled("SapXep");
    expect(await device.command({ t: "place", building: "kho", x: 8, y: 7 })).toMatch(/không đặt vừa/);
    expect(await device.command({ t: "place", building: "kho", x: 5, y: 10 })).toBeNull();
    expect(device.camp.buildings.kho).toEqual({ level: 1, x: 5, y: 10 });
  });
});

describe("luyện lính", () => {
  it("một mẻ luyện, một mẻ chờ; hủy thì trả đủ; rút ngắn kéo cả mẻ sau", async () => {
    const { device } = await settled("HuanLuyen");
    const train = (count: number) => device.command({ t: "train", barracks: "trai_bo", branch: "vach_da", tier: 1, count });
    const food = device.camp.resources.luong;
    expect(await train(500)).toMatch(/tối đa 100/);
    expect(await device.command({ t: "train", barracks: "trai_bo", branch: "sao_vot", tier: 1, count: 5 })).toMatch(/Bậc Trại chưa đủ/);
    expect(await train(60)).toBeNull();
    expect(await train(6)).toBeNull();
    expect(await train(6)).toMatch(/một mẻ chờ/);
    let [first, second] = device.camp.jobs;
    expect(second!.startAt).toBe(first!.endAt);
    expect(first!.endAt - first!.startAt).toBe(120_000);

    expect(await device.command({ t: "speedup", jobId: second!.id, minutes: 1 })).toMatch(/đang chờ/);
    expect(await device.command({ t: "speedup", jobId: first!.id, minutes: 1 })).toBeNull();
    [first, second] = device.camp.jobs;
    expect(first!.endAt - first!.startAt).toBe(60_000);
    expect(second!.startAt).toBe(first!.endAt);

    expect(await device.command({ t: "cancel", jobId: first!.id })).toBeNull();
    expect(device.camp.jobs[0]!.startAt).toBeLessThanOrEqual(Date.now());
    expect(await device.command({ t: "cancel", jobId: second!.id })).toBeNull();
    expect(device.camp.resources.luong).toBeGreaterThan(food - 1);
  });

  it("cho lính về làm dân thì tổng số người không đổi", async () => {
    const { device } = await newcomer("ChoVe");
    const total = device.camp.people + soldiersTotal(device.camp);
    expect(await device.command({ t: "dismiss", troops: { "vach_da:1": 60 } })).toMatch(/không đủ/);
    expect(await device.command({ t: "dismiss", troops: { "vach_da:1": 20 } })).toBeNull();
    expect(device.camp.troops["vach_da:1"]).toBe(30);
    expect(device.camp.people + soldiersTotal(device.camp)).toBeCloseTo(total, 0);
  });
});

describe("ra bản đồ", () => {
  it("bãi và bầy thú dưới mây không bao giờ được gửi về", async () => {
    const { device, home } = await newcomer("MatTinh");
    const cells = new Set(device.all("cells").flatMap((m) => m.cells.map(([x, y]) => `${x},${y}`)));
    expect([...device.sites.values()].filter((s) => s.kind === "beast" && s.level === 1).length).toBeGreaterThan(0);
    const beyond = beyondStart((await terrainNow()).terrain, home, "hai_dang");
    for (const s of device.sites.values()) {
      expect(cells.has(`${Math.floor(s.x / 10)},${Math.floor(s.y / 10)}`)).toBe(true);
      expect(beyond(s.x, s.y)).toBeLessThan(0);
    }
    expect(await device.command({ t: "dispatch", troops: { "vach_da:1": 50 }, x: home.x, y: home.y + 90 })).toMatch(/mây che/);
  });

  it("đánh thú: hai máy thấy cùng diễn biến, thắng thì có thưởng, người bị thương về lều rồi chữa khỏi", async () => {
    const { device: web, token, home } = await settled("ThoSan", 60);
    const phone = await Device.join(token, "mobile");
    const beast = await attackNearest(web, home);
    expect(web.camp.troops).toEqual({});
    expect(web.camp.away).toBe(50);
    expect(await web.command({ t: "dispatch", troops: { "vach_da:1": 1 }, x: beast.x, y: beast.y })).toMatch(/không đủ/);

    const fighting = (d: Device) => { const t = army(d)?.army?.task; return t?.kind === "fight" ? t.battle : null; };
    await web.until(() => fighting(web) !== null, 60_000);
    await phone.until(() => fighting(phone) !== null);
    const battle = fighting(web)!;
    expect(fighting(phone)).toEqual(battle);
    expect(battle.start).toEqual([50, 20]);
    let last = battle.start;
    for (const beat of battle.history) {
      expect(beat[0]).toBeLessThanOrEqual(last[0]);
      expect(beat[1]).toBeLessThan(last[1]);
      last = beat;
    }

    const times = () => { const t = army(web)!.army!.task; return t.kind === "fight" ? { since: t.since!, until: t.until! } : null; };
    const slow = times()!;
    const unit = army(web)!.id;
    expect(await web.command({ t: "hurry", unitId: unit })).toBeNull();
    await web.until(() => times() !== null && times()!.until < slow.until);
    expect(times()!.until - times()!.since).toBeLessThan(slow.until - slow.since);

    await web.until(() => web.all("report").length > 0, 20_000);
    const { report } = web.all("report")[0]!;
    // Lần đầu hạ cấp này nên được thêm 5 phút.
    expect(report).toMatchObject({ kind: "battle", won: true, minutes: 7 });
    const { rows: log } = await sql.query("select * from battle_log");
    expect(log).toHaveLength(1);
    expect(log[0]).toMatchObject({
      kind: "beast", tuning: 0, ring: null, won: true, beats: battle.history.length,
      attacker: { player: web.all("welcome")[0]!.player.id, troops: { "vach_da:1": 50 }, fallen: report.kind === "battle" && report.fallen, start: 50, solo: false },
      defender: { level: 1, bandit: false, start: 20, left: battle.history.at(-1)![1] },
    });
    expect(web.camp.stats.wins).toBe(1);
    // Phần kết: một dòng, nối được với trận và với báo cáo người chơi thấy.
    const { rows: ends } = await sql.query("select * from battle_ends");
    expect(ends).toHaveLength(1);
    expect(ends[0]).toMatchObject({
      battle_id: log[0].id, unit: log[0].attacker.unit, player: log[0].attacker.player, before: { troops: { "vach_da:1": 50 }, task: { kind: "fight" } }, after: { task: { kind: "return" } },
      report: { id: report.id, battle: log[0].id, won: true, minutes: 7 },
    });
    expect(ends[0].report.history).toBeUndefined();
    await web.until(() => !web.sites.has(beast.id));
    await web.until(() => !army(web), 60_000);
    await phone.until(() => !army(phone));
    expect(web.camp.away).toBe(0);
    expect(countTroops(web.camp.troops) + countTroops(web.camp.wounded)).toBe(50);
    if (countTroops(web.camp.wounded)) {
      expect(await web.command({ t: "heal" })).toBeNull();
      await web.until(() => web.camp.troops["vach_da:1"] === 50);
      expect(web.camp.stats.healed).toBeGreaterThan(0);
    }
    await phone.until(() => phone.camp.at === web.camp.at);
    expect(phone.camp).toEqual(web.camp);
  }, 150_000);

  it("thu thập: tắt máy chủ giữa chừng vẫn mang đủ về, bãi vơi đi đúng phần đã lấy", async () => {
    await fastBoot(2_000);
    const { device, token, home } = await newcomer("TieuPhu");
    // Trại có khi ở sát ranh giới, bãi gần nhất lại thuộc đất phe khác nên không được cộng phần của Hải Đăng.
    const node = nearest(device, home, (s) => s.kind === "node" && s.resource === "go" && landOwner(s.x, s.y) === "hai_dang");
    if (node.kind !== "node") throw new Error("Không có bãi gỗ");
    expect(await device.command({ t: "dispatch", troops: { "vach_da:1": 50 }, x: node.x, y: node.y })).toBeNull();
    const unit = army(device)!;
    // Ra quân không trừ trước thức ăn.
    expect(unit.army!.food).toBe(0);
    await reboot(async () => {}, 2_000);

    const again = await Device.join(token);
    again.send(whole);
    await again.until(() => again.all("report").length > 0 || again.all("welcome")[0]!.reports.length > 0, 90_000);
    const report = again.all("report")[0]?.report ?? again.all("welcome")[0]!.reports[0]!;
    // Hải Đăng mạnh về gỗ: 50 Vách Da, sức chở 1,2, mang 600 điểm, cộng 30%.
    expect(report).toMatchObject({ kind: "gather", resource: "go", round: 1 });
    // Bãi càng gần tâm càng được thêm.
    const deep = 1 + SITES.depthGather * homeDepth(node.x, node.y);
    expect(Math.abs((report as Extract<Report, { kind: "gather" }>).amount - 780 * deep)).toBeLessThanOrEqual(1);
    expect(again.camp.stats.trips).toBe(1);
    const left = again.sites.get(node.id);
    expect(left && left.kind === "node" && left.points).toBe(node.points - 600);
  }, 120_000);

  it("gọi về giữa chừng thì được phần đã nhặt, và số đạo bị giới hạn theo Bậc Trại", async () => {
    // 30 lính nhặt đầy trong một phút, chia 10 còn 6 giây: đủ dài để gọi về giữa chừng cả trên máy chậm.
    await fastBoot(10);
    const { device, home } = await newcomer("VoiVang");
    // Trại sát ranh giới thì bãi gần nhất có khi là mỏ lớn bên kia, nhiều đội cùng lấy nên không báo đầy.
    const node = nearest(device, home, (s) => s.kind === "node" && s.resource === "go" && !s.mine);
    const id = randomUUID();
    const order = { t: "dispatch" as const, id, troops: { "vach_da:1": 30 }, x: node.x, y: node.y };
    expect(await device.command(order)).toBeNull();
    expect(await device.command(order)).toBeNull();
    expect([...device.units.values()].filter((u) => u.army)).toHaveLength(1);
    expect(await device.command({ ...order, id: randomUUID(), troops: { "vach_da:1": 5 } })).toMatch(/1 đạo quân/);
    const task = () => { const t = army(device)?.army?.task; return t?.kind === "gather" ? t : null; };
    await device.until(() => task()?.until != null, 60_000);
    expect(device.sites.get(node.id)!.busy).toBe(true);
    await new Promise((resolve) => setTimeout(resolve, 600));
    expect(await device.command({ t: "recall", unitId: army(device)!.id })).toBeNull();
    const { load } = army(device)!.army!;
    expect(load!.amount).toBeGreaterThan(0);
    expect(load!.amount).toBeLessThan(390);
    await device.until(() => !device.sites.get(node.id)!.busy);
  }, 90_000);
});

describe("mỏ cạn", () => {
  const isNode = (s: Site) => s.kind === "node" && s.resource === "go";
  const kindOf = (s: Site) => (s.kind === "node" ? { resource: s.resource, level: s.level } : null);

  it("nhặt hết thì mọc lại đầy ở chỗ khác, khởi động lại vẫn nằm chỗ mới", async () => {
    const { device: before, token, home } = await newcomer("DoiMo");
    const node = nearest(before, home, isNode);
    await reboot(() => sql.query("insert into sites (x, y, points, back_at) values ($1, $2, 300, now() + interval '1 day')", [node.x, node.y]), FAST);
    const device = await Device.join(token);
    device.send(whole);
    await device.until(() => device.sites.has(node.id));
    const old = new Set(device.sites.keys());
    expect(await device.command({ t: "dispatch", troops: { "vach_da:1": 50 }, x: node.x, y: node.y })).toBeNull();
    await device.until(() => !device.sites.has(node.id), 60_000);
    const moved = async () => (await sql.query("select at_x, at_y, points from sites where x = $1 and y = $2", [node.x, node.y])).rows[0];
    await expect.poll(async () => (await moved()).at_x, { timeout: 30_000 }).not.toBeNull();
    const { at_x: x, at_y: y } = await moved();
    const fresh = () => [...device.sites.values()].find((s) => s.x === x && s.y === y);
    await device.until(() => !!fresh(), 10_000);
    expect(old.has(fresh()!.id)).toBe(false);
    expect(kindOf(fresh()!)).toEqual(kindOf(node));
    expect(Math.hypot(x - node.x, y - node.y)).toBeGreaterThanOrEqual(SITES.moveFar);
    expect(Math.hypot(x - home.x, y - home.y)).toBeGreaterThan(SITES.campClearing);

    await reboot(async () => {}, 1);
    const again = await Device.join(token);
    again.send(whole);
    await again.until(() => [...again.sites.values()].some((s) => s.x === x && s.y === y));
    expect(again.sites.has(node.id)).toBe(false);
  }, 150_000);

  it("lấy dở mà để lâu không ai tới thì cũng dời đi", async () => {
    const { device: before, home } = await newcomer("BoDo");
    const node = nearest(before, home, isNode);
    await reboot(() => sql.query("insert into sites (x, y, points, back_at) values ($1, $2, 300, now())", [node.x, node.y]), FAST);
    await expect.poll(async () => (await sql.query("select at_x from sites where x = $1 and y = $2", [node.x, node.y])).rows[0].at_x, { timeout: 30_000 }).not.toBeNull();
  }, 60_000);
});

describe("dữ liệu cũ và luật xuất quân", () => {
  it("tài khoản từ bước 1 chưa có trại vẫn vào được và nhận trại mới", async () => {
    const { token } = await newcomer("NguoiCu");
    await reboot(async () => {
      await sql.query("delete from camps");
      await sql.query("delete from units where id = (select max(id::text)::uuid from units)");
    });
    const device = await Device.join(token);
    expect(device.camp.troops["vach_da:1"]).toBe(50);
    expect([...device.units.values()].filter((u) => u.kind === "scout")).toHaveLength(2);
  });

  it("trận đánh dở từ bản cũ, còn hẹn hai phút nữa mới xong, thì xong ngay khi bật bản mới", async () => {
    const { device, token, home } = await newcomer("DanhDo");
    await attackNearest(device, home);
    const fighting = () => { const t = army(device)?.army?.task; return t?.kind === "fight" && t.until !== null; };
    await device.until(fighting, 60_000);
    await reboot(() => sql.query("update units set army = jsonb_set(army, '{task,until}', to_jsonb((army #>> '{task,until}')::bigint + 120000)) where army is not null"));
    const again = await Device.join(token);
    await again.until(() => again.all("report").length > 0 || again.all("welcome")[0]!.reports.length > 0, 15_000);
    expect(again.camp.stats.wins).toBe(1);
  }, 90_000);

  it("trại cũ đã cạn sức bền vẫn đi đánh thú được, và mỗi đạo không vượt sức chứa", async () => {
    const { token, home } = await newcomer("KietSuc");
    await reboot(() => sql.query("update camps set stamina = 0, troops = '{\"vach_da:1\": 700}'"));
    const device = await Device.join(token);
    device.send(whole);
    await device.until(() => device.sites.size > 0 && device.all("cells").length > 0);
    const beast = nearest(device, home, (s) => s.kind === "beast" && s.level === 1 && !s.alpha);
    const go = (count: number) => device.command({ t: "dispatch", troops: { "vach_da:1": count }, x: beast.x, y: beast.y });
    expect(await go(301)).toMatch(new RegExp(`${levelRow(1).capacity} lính`));
    expect(await go(100)).toBeNull();
  });
});
