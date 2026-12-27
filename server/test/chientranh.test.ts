import { describe, expect, it, vi } from "vitest";
import { MINE, RING, ringAt, type Site } from "@game/shared";
import { Sites } from "../src/sites.ts";
import { Terrain } from "../src/terrain.ts";
import { Device, clearFog, crowd, login, openGround, putArmy, reboot, register, sql, terrainNow } from "./device.ts";

const idOf = (d: Device) => d.all("welcome")[0]!.player.id;
const mineAt = (d: Device, id: string) => { const site = d.sites.get(id); return site?.kind === "node" ? site : undefined; };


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
