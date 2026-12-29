import { randomUUID } from "node:crypto";
import { describe, expect, it } from "vitest";
import { LEADER_HP, countTroops, inReach, meterAt, outpostBeds, outpostCost, ringAt, wardCapacity, type General, type Meter, VIGOR, marchAt } from "@game/shared";
import { Sites } from "../src/sites.ts";
import { Device, clearFog, crowd, login, openGround, putArmy, reboot, sql, terrainNow } from "./device.ts";

const idOf = (d: Device) => d.all("welcome")[0]!.player.id;
const outposts = (d: Device) => d.all("outposts").at(-1)?.outposts ?? d.all("welcome").at(-1)!.outposts;
const own = (name: General, hp: number, level = 30) => sql.query(
  `update camps set leaders = jsonb_set(leaders, array['owned', $1], $2::jsonb) where player_id = (select id from accounts where name = 'Anh')`,
  [name, JSON.stringify({ level, exp: 0, skills: [1, 1, 1, 1], ground: null, heldUntil: 0, hp: { value: hp, at: Date.now(), rate: 0 } })],
);
const pitch = (owner: string, x: number, y: number) => sql.query("insert into outposts (id, player_id, x, y, ready_at) values ($1, $2, $3, $4, now())", [randomUUID(), owner, x, y]);
const task = (d: Device, id: string) => d.units.get(id)?.army?.task.kind;
const notes = (d: Device) => d.all("report").flatMap(({ report }) => (report.kind === "note" ? [report.text] : []));

describe("doanh trại", () => {
  it("dựng ngoài bản đồ, quân vào nghỉ thì lành và hồi sức, đi đánh xong tự quay về đó, nhổ thì lấy lại vật liệu", async () => {
    const [an] = await crowd(1, ["Anh", "sa_lu"]) as [Device];
    const { x, y } = await openGround();
    const pace = 600;
    let a = "";
    await reboot(async () => {
      a = await putArmy(idOf(an), x, y, 200, { wounded: { "sao_vot:1": 100 }, vigor: { value: 40, at: Date.now(), rate: -2 } });
      await clearFog();
    }, pace);
    const me = await login("Anh");
    const wood = me.camp.resources.go;
    expect(await me.command({ t: "march", unitId: a, x: x + 2, y, found: true })).toBeNull();
    await me.until(() => outposts(me).length === 1);
    expect(outposts(me)[0]).toMatchObject({ x: x + 2, y });
    expect(me.camp.resources.go).toBeLessThan(wood - outpostCost(me.camp).go! * 0.9);
    expect(task(me, a)).toBe("rest");
    // Trong doanh trại mỗi giây hồi 2 sức. Mỗi giờ chơi chữa một phần mười sức chứa, ở tốc độ này là sáu giây.
    await new Promise((done) => setTimeout(done, 5_000));
    expect(meterAt(me.units.get(a)!.army!.vigor, Date.now(), pace)).toBeGreaterThan(42);
    expect(await me.command({ t: "march", unitId: a, x, y: y + 2 })).toBeNull();
    expect(me.units.get(a)!.army).toMatchObject({ troops: { "sao_vot:1": 300 }, wounded: {} });
    await me.until(() => me.units.get(a)!.march === null);
    // Dựng sát cái cũ hoặc quá số cho phép đều bị từ chối.
    expect(await me.command({ t: "march", unitId: a, x: x + 3, y, found: true })).toMatch(/sát doanh trại/);
    // Quay lại doanh trại rồi nhổ.
    expect(await me.command({ t: "march", unitId: a, x: x + 2, y })).toBeNull();
    await me.until(() => me.units.get(a)!.march === null);
    const before = me.camp.resources.go;
    expect(await me.command({ t: "strike", outpost: outposts(me)[0]!.id })).toBeNull();
    expect(outposts(me)).toEqual([]);
    expect(me.camp.resources.go).toBeGreaterThan(before);
    expect(task(me, a)).toBe("hold");
    expect((await sql.query("select count(*)::int as n from outposts")).rows[0].n).toBe(0);
  }, 60_000);

  it("dựng sát bãi thì báo rõ ô nào, bãi đang ẩn cũng nói là đang ẩn", async () => {
    const [an] = await crowd(1, ["Anh", "sa_lu"]) as [Device];
    const { terrain, seed, radius } = await terrainNow();
    const sites = new Sites(terrain, seed, radius, 1);
    // Một bãi gần trại, quanh đó hai ô không còn bãi nào khác và ô bên cạnh đứng được.
    const { camp } = an.all("welcome")[0]!.player;
    const site = sites.near(camp.x, camp.y, 40).find((s) => s.content.kind === "node" && !s.mine && Math.hypot(s.x - camp.x, s.y - camp.y) > 12 && sites.near(s.x + 1, s.y, 2).length === 1 && terrain.passable(s.x + 1, s.y) && terrain.onMainland(s.x + 1, s.y))!;
    const [x, y] = [site.x + 1, site.y];
    let a = "";
    const place = async () => { await clearFog(); a = await putArmy(idOf(an), x, y, 200); };
    await reboot(place);
    let me = await login("Anh");
    expect(await me.command({ t: "march", unitId: a, x, y, found: true })).toContain(`ở ô ${site.x}, ${site.y}`);
    await reboot(() => sql.query("insert into sites (x, y, points, back_at) values ($1, $2, 0, now() + interval '1 day')", [site.x, site.y]));
    me = await login("Anh");
    expect(await me.command({ t: "march", unitId: a, x, y, found: true })).toMatch(/đang ẩn/);
  });

  it("người bị thương nghỉ trong doanh trại tự lành, không cần ra lệnh gì", async () => {
    const [an] = await crowd(1, ["Anh", "sa_lu"]) as [Device];
    const { x, y } = await openGround();
    let a = "";
    await reboot(async () => {
      await clearFog();
      const outpost = randomUUID();
      await sql.query("insert into outposts (id, player_id, x, y, ready_at) values ($1, $2, $3, $4, now())", [outpost, idOf(an), x, y]);
      a = await putArmy(idOf(an), x, y, 90, { wounded: { "sao_vot:1": 9 }, task: { kind: "rest", outpost, since: Date.now() }, base: outpost });
      await sql.query("update camps set away = away + 9 where player_id = $1", [idOf(an)]);
    }, 600);
    const me = await login("Anh");
    await me.until(() => countTroops(me.units.get(a)!.army!.wounded) === 0, 20_000);
    expect(me.units.get(a)!.army!.troops).toEqual({ "sao_vot:1": 99 });
  }, 60_000);

  it("Lều Lá Thuốc đầy thì doanh trại ngoài chứa thêm người bị thương của đạo về trại, vượt cả số giường thì mất", async () => {
    const [an] = await crowd(1, ["Anh", "sa_lu"]) as [Device];
    const { x, y } = await openGround();
    const { camp } = an.all("welcome")[0]!.player;
    const beds = wardCapacity(an.camp);
    const extra = outpostBeds(an.camp);
    expect(extra).toBeGreaterThan(0);
    let a = "";
    await reboot(async () => {
      await clearFog();
      await pitch(idOf(an), x, y);
      a = await putArmy(idOf(an), camp.x, camp.y + 6, 10, { wounded: { "sao_vot:1": beds + extra + 7 } });
      await sql.query("update camps set away = away + $2 where player_id = $1", [idOf(an), beds + extra + 7]);
    }, 100);
    const me = await login("Anh");
    const people = me.camp.people;
    expect(await me.command({ t: "recall", unitId: a })).toBeNull();
    await me.until(() => !me.units.has(a), 20_000);
    expect(countTroops(me.camp.wounded)).toBe(beds + extra);
    // Bảy người không có giường thì chết, không quay về làm dân.
    expect(me.camp.people).toBeLessThan(people + 7);
    expect(me.camp.away).toBe(0);
    expect(notes(me).join()).toContain("7 lính bị thương không qua khỏi");
  }, 60_000);

  it("cạn thể lực giữa đường thì đứng lại hồi rồi đi tiếp, kiệt sức vẫn đánh được", async () => {
    const [an, dich] = await crowd(1, ["Anh", "sa_lu"], ["Dich", "lam_uoc"]) as [Device, Device];
    const { x, y } = await openGround();
    let [a, foe] = ["", ""];
    await reboot(async () => {
      await clearFog();
      await pitch(idOf(an), x, y);
      a = await putArmy(idOf(an), x + 4, y, 100, { vigor: { value: 0, at: Date.now(), rate: 0 } });
      foe = await putArmy(idOf(dich), x + 4, y + 3, 100);
    }, 100);
    const me = await login("Anh");
    const before = Date.now();
    expect(await me.command({ t: "march", unitId: a, x: x + 4, y: y + 3, raid: foe })).toBeNull();
    await me.until(() => me.units.get(a)?.march !== null);
    const march = me.units.get(a)!.march!;
    // Sức hồi 1 mỗi giây ngay cả lúc máy chủ đang bật lại, nên máy chậm thì đạo đã hồi được chút ít.
    expect(march.breather?.first).toBeLessThan(5);
    // Đứng nguyên chờ hồi từ 0 lên mức đi lại được rồi mới bước.
    expect(march.arriveAt - before).toBeGreaterThan((VIGOR.resume / VIGOR.idlePerSecond) * 1_000);
    expect(marchAt(march, march.departAt + 5_000)).toMatchObject({ halted: true, vx: 0 });
    await me.until(() => me.all("report").some(({ report }) => report.kind === "duel"), 60_000);
  }, 90_000);

  it("đạo đang mang hàng về vẫn quay sang đánh được, nhưng không đi làm việc khác", async () => {
    const [an, dich] = await crowd(1, ["Anh", "sa_lu"], ["Dich", "lam_uoc"]) as [Device, Device];
    const { x, y } = await openGround();
    let [a, foe] = ["", ""];
    await reboot(async () => {
      await clearFog();
      a = await putArmy(idOf(an), x, y, 100, { task: { kind: "return" }, load: { resource: "go", amount: 5, round: 1 } });
      foe = await putArmy(idOf(dich), x, y + 3, 100);
    }, 100);
    const me = await login("Anh");
    expect(await me.command({ t: "march", unitId: a, x: x + 2, y })).toMatch(/mang tài nguyên/);
    expect(await me.command({ t: "march", unitId: a, x, y: y + 3, raid: foe })).toBeNull();
    await me.until(() => task(me, a) === "raid");
  }, 60_000);

  it("dựng bao nhiêu doanh trại cũng được, đạo đang trên đường về vẫn đi dựng được", async () => {
    const [an] = await crowd(1, ["Anh", "sa_lu"]) as [Device];
    const { x, y } = await openGround();
    let a = "";
    await reboot(async () => {
      await clearFog();
      await pitch(idOf(an), x - 12, y);
      await pitch(idOf(an), x + 12, y);
      a = await putArmy(idOf(an), x, y, 50, { task: { kind: "return" } });
    }, 100);
    const me = await login("Anh");
    expect(await me.command({ t: "march", unitId: a, x, y: y + 1, found: true })).toBeNull();
    await me.until(() => outposts(me).length === 3, 20_000);
  }, 60_000);

  it("đánh ngoài tầm cứu thì lính gục mất luôn, không có ai bị thương để chữa", async () => {
    const [an, dich] = await crowd(1, ["Anh", "sa_lu"], ["Dich", "lam_uoc"]) as [Device, Device];
    const { x, y } = await openGround();
    const { camp } = an.all("welcome")[0]!.player;
    expect(inReach(x, y, [camp])).toBe(false);
    let [a, d] = ["", ""];
    await reboot(async () => {
      await clearFog();
      a = await putArmy(idOf(an), x, y, 100);
      d = await putArmy(idOf(dich), x + 3, y, 5_000);
    }, 100);
    const [me, foe] = await Promise.all(["Anh", "Dich"].map(login)) as [Device, Device];
    expect(await foe.command({ t: "march", unitId: d, x, y, raid: a })).toBeNull();
    await me.until(() => me.all("report").some(({ report }) => report.kind === "duel"), 40_000);
    const { report } = me.all("report").find(({ report }) => report.kind === "duel")!;
    const fallen = report.kind === "duel" ? countTroops(report.fallen) : 0;
    expect(fallen).toBeGreaterThan(0);
    expect(report).toMatchObject({ dead: fallen });
    expect(countTroops(me.units.get(a)?.army?.wounded ?? {})).toBe(0);
  }, 90_000);

  it("ở vùng giữa địch đánh thắng quân bên trong thì đốt được, ở vùng rìa thì không ai phá được", async () => {
    const [an, dich] = await crowd(1, ["Anh", "sa_lu"], ["Dich", "lam_uoc"]) as [Device, Device];
    const { x, y } = await openGround();
    const { camp } = an.all("welcome")[0]!.player;
    const { terrain } = await terrainNow();
    const rim = [[8, 0], [0, 8], [-8, 0], [0, -8], [9, 9], [-9, 9]].map(([dx, dy]) => [camp.x + dx!, camp.y + dy!] as const).find(([rx, ry]) => terrain.onMainland(rx, ry) && terrain.onMainland(rx + 1, ry))!;
    let [a, d, near] = ["", "", ""];
    await reboot(async () => {
      await clearFog();
      await pitch(idOf(an), x, y);
      await pitch(idOf(an), ...rim);
      const { rows: [{ id }] } = await sql.query("select id from outposts where x = $1 and y = $2", [x, y]);
      a = await putArmy(idOf(an), x, y, 100, { task: { kind: "rest", outpost: id, since: Date.now() }, base: id, wounded: { "sao_vot:1": 30 } });
      await sql.query("update camps set away = away + 30 where player_id = $1", [idOf(an)]);
      d = await putArmy(idOf(dich), x + 3, y, 5_000);
      near = await putArmy(idOf(dich), rim[0] + 1, rim[1], 5_000);
    }, 100);
    const [me, foe] = await Promise.all(["Anh", "Dich"].map(login)) as [Device, Device];
    expect(await foe.command({ t: "march", unitId: near, x: rim[0], y: rim[1] })).toMatch(/an toàn/);
    expect(await foe.command({ t: "march", unitId: d, x, y, raid: a })).toMatch(/phá doanh trại/);
    expect(await foe.command({ t: "march", unitId: d, x, y })).toBeNull();
    await me.until(() => task(me, a) === "duel");
    await me.until(() => outposts(me).length === 1, 30_000);
    expect(outposts(me)[0]).toMatchObject({ x: rim[0], y: rim[1] });
    expect(notes(me).some((t) => /đã bị Tộc Dich đốt/.test(t))).toBe(true);
    await foe.until(() => notes(foe).some((t) => /Đã đốt doanh trại/.test(t)));
    // Người bị thương nằm ở doanh trại vừa mất không đi được.
    expect(notes(me).some((t) => /coi như mất/.test(t))).toBe(true);
    expect(countTroops(me.units.get(a)?.army?.wounded ?? {})).toBe(0);
    expect(countTroops(me.camp.wounded)).toBe(0);
    // Đạo thua trong doanh trại rút về trại chính.
    expect(task(me, a) ?? "return").toBe("return");
  }, 60_000);
});

describe("tướng trên chiến trường", () => {
  it("đi một mình đánh thú được; đánh người ở vùng giữa khi đang trọng thương thì tử trận, tuyển lại từ đầu", async () => {
    const [an, dich] = await crowd(1, ["Anh", "sa_lu"], ["Dich", "lam_uoc"]) as [Device, Device];
    const { x, y } = await openGround();
    expect(ringAt(x, y)).not.toBeNull();
    let [solo, led, far] = ["", "", ""];
    await reboot(async () => {
      await clearFog();
      await own("do_thach_kien", 100);
      await own("kieu_thanh_moc", LEADER_HP.grave - 15);
      await sql.query(`update camps set leaders = jsonb_set(leaders, '{shards,su_thi}', '1000'), buildings = jsonb_set(buildings, '{dai_tuong,level}', '1')`);
      led = await putArmy(idOf(an), x, y, 10, { leaders: { chief: "kieu_thanh_moc" } });
      solo = await putArmy(idOf(an), x, y + 5, 0, { troops: {}, leaders: { chief: "do_thach_kien" } });
      far = await putArmy(idOf(dich), x + 3, y, 5_000);
    }, 20);
    const [me, foe] = await Promise.all(["Anh", "Dich"].map(login)) as [Device, Device];
    expect(await foe.command({ t: "march", unitId: far, x, y, raid: led })).toBeNull();
    await me.until(() => me.all("report").some(({ report }) => report.kind === "duel"), 40_000);
    expect(me.all("report").find(({ report }) => report.kind === "duel")!.report).toMatchObject({ won: false, chief: "kieu_thanh_moc", lost: ["kieu_thanh_moc"] });
    expect(me.camp.leaders.owned.kieu_thanh_moc).toBeUndefined();
    expect(me.camp.leaders.fallen.kieu_thanh_moc).toMatchObject({ level: 30 });
    expect(await me.command({ t: "leaderUnlock", general: "kieu_thanh_moc" })).toBeNull();
    expect(me.camp.leaders.owned.kieu_thanh_moc).toMatchObject({ level: 1 });

    const site = me.all("welcome")[0]!.player.camp;
    expect(await me.command({ t: "dispatch", troops: {}, x: site.x + 4, y: site.y + 4 })).toMatch(/Hãy chọn lính/);
    expect(me.units.get(solo)!.army).toMatchObject({ troops: {}, leaders: { chief: "do_thach_kien" } });
  }, 90_000);

  it("tướng một mình hạ được bầy thú, báo số máu đã mất và nghỉ ở trại thì hồi", async () => {
    const [an] = await crowd(1, ["Anh", "sa_lu"]) as [Device];
    await reboot(async () => { await clearFog(); await own("do_thach_kien", 100);
      // Trại nhỏ thì đất quanh giữ nguyên bầy cấp thấp, là thứ tướng đi một mình hạ được.
      await sql.query("update camps set craft = jsonb_set(craft, '{ranks,quay_quan}', '0')"); }, 60);
    const me = await login("Anh");
    const { camp } = me.all("welcome")[0]!.player;
    const view = { x0: Math.floor(camp.x / 40) - 2, y0: Math.floor(camp.y / 40) - 2, x1: Math.floor(camp.x / 40) + 2, y1: Math.floor(camp.y / 40) + 2 };
    me.send({ t: "view", ...view });
    const beast = () => [...me.sites.values()].filter((s) => s.kind === "beast" && s.level <= 2).sort((p, q) => Math.hypot(p.x - camp.x, p.y - camp.y) - Math.hypot(q.x - camp.x, q.y - camp.y));
    await me.until(() => beast().length > 0);
    let error: string | null = "";
    for (const s of beast().slice(0, 5)) if ((error = await me.command({ t: "dispatch", troops: {}, x: s.x, y: s.y, leaders: { chief: "do_thach_kien" } })) === null) break;
    expect(error).toBeNull();
    // Trại này cỡ lớn nên bầy cấp 1, 2 nằm xa, đường đi dài.
    await me.until(() => me.all("report").some(({ report }) => report.kind === "battle"), 90_000);
    const { report } = me.all("report").find(({ report: r }) => r.kind === "battle")!;
    expect(report).toMatchObject({ won: true, sent: {}, solo: { hp: 100 } });
    const hp = () => me.camp.leaders.owned.do_thach_kien!.hp as Meter;
    expect(hp().value).toBeLessThan(100);
    await me.until(() => ![...me.units.values()].some((u) => u.kind === "army") && hp().rate === LEADER_HP.homePerHour, 90_000);
  }, 180_000);
});
