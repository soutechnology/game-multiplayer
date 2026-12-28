import { describe, expect, it, vi } from "vitest";
import { MINE, RING, ringAt, type Site } from "@game/shared";
import { Sites } from "../src/sites.ts";
import { Terrain } from "../src/terrain.ts";
import { Device, clearFog, crowd, login, openGround, putArmy, reboot, register, sql, terrainNow } from "./device.ts";

const idOf = (d: Device) => d.all("welcome")[0]!.player.id;
const mineAt = (d: Device, id: string) => { const site = d.sites.get(id); return site?.kind === "node" ? site : undefined; };


describe("mỏ lớn", () => {
  it("nhiều người cùng lấy một mỏ và được Ngọc Triều; cạn thì mọc lại chỗ khác trong cùng vùng, báo trước rồi mới lấy được", async () => {
    const [an, dich] = await crowd(1, ["Anh", "sa_lu"], ["Dich", "lam_uoc"]) as [Device, Device];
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
    const [an2, dich2] = await Promise.all(["Anh", "Dich"].map(login)) as [Device, Device];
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

  it("trinh sát đếm được quân giữ mỏ; đánh thắng thì lấy trọn phần đã đào và vào đào tiếp", async () => {
    const [an, dich] = await crowd(1, ["Anh", "sa_lu"], ["Dich", "lam_uoc"]) as [Device, Device];
    const { terrain, seed, radius } = await terrainNow();
    const mine = [...new Sites(terrain, seed, radius, 1).near(0, 0, 295)].find((s) => s.mine?.ring === "day_can" && !s.mine.sea && s.level === 1 && terrain.onMainland(s.x + 2, s.y))!;
    let [a, d, scout] = ["", "", an.unit("scout").id];
    await reboot(async () => {
      a = await putArmy(idOf(an), mine.x + 2, mine.y, 3_000);
      d = await putArmy(idOf(dich), mine.x, mine.y, 200);
      await sql.query("update units set x = $2, y = $3 where id = $1", [scout, mine.x + 2.5, mine.y + 0.5]);
      await clearFog();
    });
    const dich2 = await login("Dich");
    expect(await dich2.command({ t: "march", unitId: d, x: mine.x, y: mine.y })).toBeNull();
    await dich2.until(() => dich2.units.get(d)?.army?.load === null && dich2.units.get(d)!.army!.task.kind === "gather" && dich2.units.get(d)!.march === null);
    // Coi như đã đào được một nửa chuyến.
    await reboot(() => sql.query(`update units set army = jsonb_set(jsonb_set(army, '{task,since}', to_jsonb($2::bigint)), '{task,until}', to_jsonb($3::bigint)) where id = $1`, [d, Date.now() - 3_600_000, Date.now() + 3_600_000]));
    const [an2, dich3] = await Promise.all(["Anh", "Dich"].map(login)) as [Device, Device];
    const reports = (who: Device) => who.all("report").map((m) => m.report);

    expect(await an2.command({ t: "march", unitId: scout, x: mine.x, y: mine.y })).toBeNull();
    await an2.until(() => reports(an2).some((r) => r.kind === "recon"));
    const recon = reports(an2).find((r) => r.kind === "recon")!;
    expect(recon).toMatchObject({ x: mine.x, y: mine.y, armies: [{ name: "Tộc Dich", soldiers: 200, gathering: true }] });
    const held = recon.kind === "recon" ? recon.armies[0]!.held : 0;
    expect(held).toBeGreaterThan(0);

    expect(await an2.command({ t: "march", unitId: a, x: mine.x, y: mine.y, raid: d })).toBeNull();
    await an2.until(() => reports(an2).some((r) => r.kind === "duel"), 40_000);
    const won = reports(an2).find((r) => r.kind === "duel")!;
    expect(won).toMatchObject({ won: true, seized: true });
    const looted = won.kind === "duel" ? won.looted!.amount : 0;
    // Cả phần đã đào về tay bên thắng, không chỉ một nửa.
    expect(looted).toBeGreaterThanOrEqual(held);
    expect(looted).toBeLessThan(held * 1.1);
    await dich3.until(() => reports(dich3).some((r) => r.kind === "duel"), 10_000);
    const lost = reports(dich3).find((r) => r.kind === "duel")!;
    expect(lost).toMatchObject({ won: false, robbed: { amount: looted } });
    await an2.until(() => an2.units.get(a)?.army?.task.kind === "gather");
    expect(an2.units.get(a)!.army!.load).toMatchObject({ amount: looted });
    expect(dich3.units.get(d)?.army?.load ?? null).toBeNull();

    // Gọi về: mang cả phần cướp lẫn phần tự đào.
    await new Promise((resolve) => setTimeout(resolve, 2_000));
    expect(await an2.command({ t: "recall", unitId: a })).toBeNull();
    await an2.until(() => an2.units.get(a)?.army?.task.kind === "return");
    expect(an2.units.get(a)!.army!.load!.amount).toBeGreaterThanOrEqual(looted);
  }, 90_000);

  it("đội đang đào đánh thắng thì ở lại đào tiếp cho đủ sức khiêng, không tính thêm chuyến", async () => {
    const [an, dich] = await crowd(1, ["Anh", "sa_lu"], ["Dich", "lam_uoc"]) as [Device, Device];
    const { terrain, seed, radius } = await terrainNow();
    const mine = [...new Sites(terrain, seed, radius, 1).near(0, 0, 295)].find((s) => s.mine?.ring === "day_can" && !s.mine.sea && s.level === 1 && terrain.onMainland(s.x + 2, s.y))!;
    let [a, d] = ["", ""];
    await reboot(async () => {
      a = await putArmy(idOf(an), mine.x + 2, mine.y, 100);
      d = await putArmy(idOf(dich), mine.x, mine.y, 3_000);
      await clearFog();
    });
    const dich2 = await login("Dich");
    expect(await dich2.command({ t: "march", unitId: d, x: mine.x, y: mine.y })).toBeNull();
    await dich2.until(() => dich2.units.get(d)?.army?.task.kind === "gather" && dich2.units.get(d)!.march === null);
    await reboot(() => sql.query(`update units set army = jsonb_set(jsonb_set(army, '{task,since}', to_jsonb($2::bigint)), '{task,until}', to_jsonb($3::bigint)) where id = $1`, [d, Date.now() - 3_600_000, Date.now() + 3_600_000]));
    const [an2, dich3] = await Promise.all(["Anh", "Dich"].map(login)) as [Device, Device];
    const duel = (who: Device) => who.all("report").map((m) => m.report).find((r) => r.kind === "duel");
    const rounds = dich3.camp.gather.count;

    expect(await an2.command({ t: "march", unitId: a, x: mine.x, y: mine.y, raid: d })).toBeNull();
    await dich3.until(() => duel(dich3) !== undefined, 40_000);
    expect(duel(dich3)).toMatchObject({ won: true, seized: true });
    await dich3.until(() => { const t = dich3.units.get(d)?.army?.task; return t?.kind === "gather" && t.until !== null; });
    const held = dich3.units.get(d)!.army!.load!.amount;
    expect(held).toBeGreaterThan(0);
    expect(dich3.camp.gather.count).toBe(rounds);

    // Đào xong phần còn lại thì tự về, mang cả hai phần.
    await reboot(() => sql.query(`update units set army = jsonb_set(army, '{task,until}', to_jsonb($2::bigint)) where id = $1`, [d, Date.now() + 1_000]));
    const dich4 = await login("Dich");
    await dich4.until(() => dich4.units.get(d)?.army?.task.kind === "return");
    expect(dich4.units.get(d)!.army!.load!.amount).toBeGreaterThan(held);
  }, 90_000);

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
      await sql.query(`insert into server_settings (key, value) values ('ngay_mo_vung', '{"bien_vien":15,"day_can":29,"ron_nuoc":50}') on conflict (key) do update set value = excluded.value`);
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
    await register("DauTien", "sa_lu");
    await reboot(() => sql.query("update lands set opened_at = now() - interval '40 days'"));
    await register("DenSau", "lam_uoc");
    const { rows } = await sql.query("select name, (war->>'newbieUntil')::float8 as until from camps join accounts on id = player_id order by created_at");
    const days = (ms: number) => (ms - Date.now()) / 86_400_000;
    expect(days(rows[0].until)).toBeCloseTo(3, 1);
    expect(days(rows[1].until)).toBeCloseTo(20, 1);

    // Quản trị viên đổi tỷ lệ thì chỉ người vào sau tính theo số mới.
    await reboot(() => sql.query(`insert into server_settings (key, value) values ('bao_ve_nguoi_moi', '{"share":0.5,"minDays":3,"maxDays":7}')`));
    await register("MuonNhat", "ky_nguyen");
    const { rows: [late] } = await sql.query("select (war->>'newbieUntil')::float8 as until from camps join accounts on id = player_id where name = 'MuonNhat'");
    expect(days(late.until)).toBeCloseTo(7, 1);

    const [dau, sau] = await Promise.all(["DauTien", "DenSau"].map(login)) as [Device, Device];
    const spot = await openGround();
    let [a, b] = ["", ""];
    await reboot(async () => {
      a = await putArmy(idOf(dau), spot.x, spot.y, 100);
      b = await putArmy(idOf(sau), spot.x + 4, spot.y, 100);
      await clearFog();
    });
    const [dau2, sau2] = await Promise.all(["DauTien", "DenSau"].map(login)) as [Device, Device];
    expect(await sau2.command({ t: "march", unitId: b, x: spot.x + 5, y: spot.y })).toBeNull();
    expect(sau2.camp.war.newbieUntil).toBeGreaterThan(Date.now());
    await sau2.until(() => sau2.units.get(b)!.march === null, 20_000);
    expect(await sau2.command({ t: "march", unitId: b, x: spot.x, y: spot.y, raid: a })).toBeNull();
    expect(sau2.camp.war.newbieUntil).toBeLessThanOrEqual(Date.now());
    expect(dau2.camp.war.newbieUntil).toBeGreaterThan(Date.now());
  }, 60_000);
});
