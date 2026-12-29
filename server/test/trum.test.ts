import { describe, expect, it } from "vitest";
import { BOSS, BOSS_REWARD, BOSS_RULE, bossSlots, gameDay, roamSlots, ROAM, campRow, countTroops, regionAt, type Boss, type Report } from "@game/shared";
import { Device, admin, change, crowd, login, reboot, register, sql } from "./device.ts";

const DAY = 86_400_000;
const bosses = (d: Device) => d.all("bosses").at(-1)?.bosses ?? d.all("welcome")[0]!.bosses;
const boss = (d: Device) => bosses(d).list[0]!;
const results = (d: Device) => d.all("report").map((r) => r.report).filter((r): r is Extract<Report, { kind: "boss" }> => r.kind === "boss");
const set = (key: string, value: unknown) => sql.query("insert into server_settings (key, value, updated_at) values ($1, $2, now()) on conflict (key) do update set value = excluded.value", [key, JSON.stringify(value)]);
/** Gọi thử một trùm. Lịch thường tắt để không lẫn lượt khác. */
const call = async (trum: Boss, mau: number) => {
  await set("trum", { bat: false, gio: [12], mau });
  await set("goi_trum", { luc: Date.now(), trum });
};
const SOLDIERS = "update camps set troops = '{\"vach_da:1\": 20000}', people = 30000, food = 5000000, buildings = jsonb_set(buildings, '{nha_chinh,level}', '3')";
const send = (d: Device, face = 0) => d.command({ t: "dispatch", troops: { "vach_da:1": campRow(d.camp).capacity }, x: 0, y: 0, boss: { id: boss(d).id, face } });
const fighters = (d: Device) => [...d.units.values()].filter((u) => u.army?.task.kind === "boss" && !u.march);

/** Người chơi với một trùm vừa được gọi. */
async function called(trum: Boss, mau: number, pace: number, ...people: [string, string][]): Promise<Device[]> {
  await crowd(pace, ...people);
  await reboot(async () => { await sql.query(SOLDIERS); await call(trum, mau); }, pace);
  const devices = await Promise.all(people.map(([name]) => login(name)));
  await Promise.all(devices.map((d) => d.until(() => bosses(d).list.length > 0)));
  return devices;
}

describe("trận trùm", () => {
  it("hạ Tượng Canh Nứt: chỉ phe đó thấy, giáp vỡ khi đủ mặt, thưởng một lần, quân bị thương nhẹ rồi tự về", async () => {
    const [an, binh, khach] = await called("tuong_canh_nut", 0.5, 60, ["Anh", "sa_lu"], ["Binh", "sa_lu"], ["Khach", "lam_uoc"]) as [Device, Device, Device];
    expect(boss(an).id).toBe(boss(binh).id);
    expect(boss(khach).id).not.toBe(boss(an).id);
    expect(boss(an)).toMatchObject({ boss: "tuong_canh_nut", faction: "sa_lu", trial: true, left: 1 });
    expect(regionAt(...boss(an).spots[0]!)).toBe("gio_kho");
    expect(await khach.command({ t: "dispatch", troops: { "vach_da:1": 100 }, x: 0, y: 0, boss: { id: boss(an).id, face: 0 } })).toBe("Trùm này không còn ở đây nữa.");
    const before = an.camp.leaders.shards;
    // Bình chỉ chở tiếp tế, không đánh.
    expect(await send(an)).toBeNull();
    await an.until(() => fighters(an).length === 1);
    await an.until(() => boss(an).left < 1);
    for (let i = 0; i < BOSS_RULE.trips; i++) {
      await binh.until(() => boss(binh).openAt <= Date.now() && boss(binh).me.trips === i && boss(binh).me.tripAt === null);
      expect(await binh.command({ t: "bossSupply", boss: boss(binh).id })).toBeNull();
    }
    await Promise.all([an, binh].map((d) => d.until(() => results(d).length > 0, 40_000)));
    for (const d of [an, binh]) {
      expect(results(d)[0]).toMatchObject({ boss: "tuong_canh_nut", won: true, share: 1, points: BOSS.tuong_canh_nut.points, paid: false, reward: { minutes: BOSS_REWARD.minutes, shards: BOSS_REWARD.shards } });
      expect(d.camp.leaders.shards).toMatchObject({ su_thi: before.su_thi + 10, huyen_thoai: before.huyen_thoai + 5 });
    }
    expect(results(binh)[0]!.part.trips).toBe(3);
    // Mỗi người một món Giáp, bậc trong báo cáo đúng với món trong kho.
    for (const d of [an, binh]) {
      const { kind, grade } = results(d)[0]!.reward!.gear!;
      expect(kind).toBe("giap");
      expect(d.camp.leaders.gear.bag).toEqual({ [`giap:${grade}`]: 1 });
    }
    const { grade } = results(binh)[0]!.reward!.gear!;
    expect(await binh.command({ t: "gearWear", general: "le_hai_trieu", kind: "giap", grade })).not.toBeNull();
    const [mine] = Object.keys(binh.camp.leaders.owned);
    expect(await binh.command({ t: "gearWear", general: mine, kind: "giap", grade })).toBeNull();
    expect(binh.camp.leaders.gear).toMatchObject({ bag: {}, worn: { [mine!]: { giap: grade } } });
    // Đang dẫn quân ở ngoài thì không đổi được, về trại thì tháo ra tách được.
    expect(await binh.command({ t: "dispatch", troops: { "vach_da:1": 100 }, x: Math.floor(binh.all("welcome")[0]!.player.camp.x) + 2, y: Math.floor(binh.all("welcome")[0]!.player.camp.y) + 2, leaders: { chief: mine } })).toBeNull();
    expect(await binh.command({ t: "gearWear", general: mine, kind: "giap", grade: null })).toContain("đang ở ngoài");
    await an.until(() => [...an.units.values()].every((u) => !u.army), 100_000);
    // Không ai chết: người bị thương vào lều thuốc hoặc về làm dân.
    expect(countTroops(an.camp.troops)).toBeGreaterThanOrEqual(20_000 - campRow(an.camp).capacity * BOSS_RULE.hurtMost);
    expect(bosses(an).list).toEqual([]);
    // Lượt gọi thử không tính điểm cho phe.
    expect(bosses(an).points.sa_lu).toBe(0);
    const { rows } = await sql.query("select key from boss_rewards where key is not null");
    expect(rows).toHaveLength(2);

    // Sổ trận trùm kể lại được từ lúc mở tới lúc trả thưởng.
    const id = results(an).length && (await sql.query("select id from bosses where body->>'faction' = 'sa_lu'")).rows[0].id;
    const { rows: log } = await sql.query("select * from boss_log where boss_id = $1 order by at, seq", [id]);
    const of = (event: string) => log.filter((e) => e.event === event);
    const [me, helper] = [an, binh].map((d) => d.all("welcome")[0]!.player.id);
    expect(log[0].event).toBe("open");
    expect(of("join").map((e) => e.player)).toEqual([me]);
    expect(of("supply").map((e) => e.player)).toEqual([helper, helper, helper]);
    const ticks = of("tick").filter((e) => e.data.squads.length);
    expect(ticks[0].data.squads[0]).toMatchObject({ player: me, unit: of("join")[0].unit, face: 0 });
    expect(ticks.at(-1).data.fight.hp[0]).toBeLessThan(of("open")[0].data.fight.hp[0]);
    expect(of("result")[0].data).toMatchObject({ won: true, people: { [helper!]: { trips: 3 } } });
    expect(of("reward").map((e) => e.player).sort()).toEqual([me, helper].sort());
    expect(of("reward")[0].data).toMatchObject({ reward: { gear: { kind: "giap" } }, draw: { dry: 0, odds: { tot: 0.3, quy: 0.1 }, roll: expect.any(Number) } });
    const [left] = of("leave");
    expect(countTroops(left.data.after.troops) + countTroops(left.data.after.wounded)).toBe(countTroops(left.data.before.troops));
  }, 180_000);

  it("bật lại máy chủ giữa trận thì máu, phần đã góp và quân vẫn còn; hết giờ thì tính theo máu đã đánh", async () => {
    let [an] = await called("song_tuong_bun", 3, 60, ["GiuaChung", "sa_lu"]) as [Device];
    const start = boss(an).spots;
    expect(start).toHaveLength(2);
    expect(await send(an, 1)).toBeNull();
    await an.until(() => boss(an).hp[1]! < 0.97, 30_000);
    expect(boss(an).hp[0]).toBe(1);
    const { id, me } = boss(an);
    await reboot(async () => { await sql.query("delete from server_settings where key = 'goi_trum'"); }, 60);
    an = await login("GiuaChung");
    expect(boss(an)).toMatchObject({ id, spots: start });
    expect(boss(an).hp[1]).toBeLessThan(1);
    expect(boss(an).me.minutes).toBeGreaterThanOrEqual(me.minutes - 1);
    await reboot(() => sql.query("update bosses set body = jsonb_set(body, '{endAt}', to_jsonb($1::bigint))", [Date.now() + 9_000]), 60);
    an = await login("GiuaChung");
    await an.until(() => results(an).length > 0, 30_000);
    const [result] = results(an);
    expect(result!.won).toBe(false);
    expect(result!.share).toBeGreaterThan(0);
    // share đã làm tròn, nên điểm chỉ khớp trong khoảng vài đơn vị.
    expect(Math.abs(result!.points - BOSS.song_tuong_bun.points * result!.share)).toBeLessThanOrEqual(4);
    // Máy chủ báo kết quả cho từng người trước, rồi mới đóng lượt trong cơ sở dữ liệu.
    await expect.poll(async () => (await sql.query("select done from bosses")).rows).toEqual([{ done: true }]);
  });

  it("bầy cò bay đi thì quân đuổi theo và đánh tiếp", async () => {
    const [an] = await called("co_muoi", 5, 60, ["DuoiCo", "sa_lu"]) as [Device];
    const [first] = boss(an).spots;
    // Người chơi chỉ biết chỗ đang đậu. Những chỗ sau nằm trong sổ của máy chủ, không gửi đi.
    const { rows: [{ stops }] } = await sql.query("select body->'stops' as stops from bosses where body->>'faction' = 'sa_lu'");
    expect(boss(an).spots).toEqual([stops[0]]);
    const seen = JSON.stringify([an.all("welcome"), an.all("bosses")]);
    for (const stop of stops.slice(1)) expect(seen).not.toContain(JSON.stringify(stop));
    await expect.poll(async () => (await sql.query("select data->'stops' as stops from boss_log where event = 'open' and data->>'faction' = 'sa_lu'")).rows, { timeout: 10_000 }).toEqual([{ stops }]);
    expect(await send(an)).toBeNull();
    await an.until(() => boss(an).left < 1, 20_000);
    await an.until(() => boss(an).spots[0]![0] !== first![0], 20_000);
    const [there] = boss(an).spots;
    await an.until(() => fighters(an).some((u) => Math.hypot(u.x - there![0], u.y - there![1]) < 12), 20_000);
    const { left } = boss(an);
    await an.until(() => boss(an).left < left);
  });

  it("cua gục thì có lúc cướp hàng, mỗi người một phần có hạn", async () => {
    const [an] = await called("cua_ganh_cho", 0.05, 20, ["CuopCho", "sa_lu"]) as [Device];
    expect(await an.command({ t: "bossGrab", boss: boss(an).id })).toBe("Chỉ cướp hàng được khi cua vừa gục.");
    expect(await send(an)).toBeNull();
    await an.until(() => boss(an).lootUntil !== null, 40_000);
    const { go } = an.camp.resources;
    for (let i = 0; i < BOSS_RULE.grabs; i++) expect(await an.command({ t: "bossGrab", boss: boss(an).id })).toBeNull();
    expect(an.camp.resources.go).toBeGreaterThan(go);
    expect(await an.command({ t: "bossGrab", boss: boss(an).id })).toBe("Bạn đã cướp đủ phần của mình.");
    await an.until(() => results(an).length > 0, 20_000);
    const { rows: log } = await sql.query("select event, data from boss_log where event in ('down', 'grab', 'result') order by at, seq");
    expect(log.map((e) => e.event)).toEqual(["down", ...Array(BOSS_RULE.grabs).fill("grab"), "result"]);
    // Hạ quá nhanh nên chưa đánh đủ 5 phút.
    expect(results(an)[0]).toMatchObject({ won: true });
  });

  it("Người Giữ Đáy: cả thế giới đánh chung, đổi mặt theo nước xoáy, ngừng tay nghe kể thì thắng", async () => {
    const [an, mai] = await called("nguoi_giu_day", 0.3, 20, ["NgheKe", "sa_lu"], ["NguoiRung", "lam_uoc"]) as [Device, Device];
    expect(boss(an).id).toBe(boss(mai).id);
    expect(boss(an).faction).toBeNull();
    expect(await send(an)).toBeNull();
    expect(await send(mai)).toBeNull();
    expect(await an.command({ t: "bossRest", boss: boss(an).id, on: true })).not.toBeNull();
    await an.until(() => boss(an).tide!.phase === "xoay", 40_000);
    const { open } = boss(an).tide!;
    expect(await an.command({ t: "bossFace", boss: boss(an).id, face: open })).toBeNull();
    expect(fighters(an)[0]!.army!.task).toMatchObject({ face: open });
    await an.until(() => boss(an).tide!.phase === "dung", 40_000);
    for (const d of [an, mai]) expect(await d.command({ t: "bossRest", boss: boss(an).id, on: true })).toBeNull();
    await an.until(() => results(an).length > 0, 20_000);
    expect(results(an)[0]).toMatchObject({ won: true, heard: true, points: BOSS.nguoi_giu_day.points });
    await mai.until(() => results(mai).length > 0);
  });

  it("lịch thứ Bảy: tới giờ thì báo trước rồi mở cho phe có người", async () => {
    await crowd(60, ["DungLich", "sa_lu"]);
    // Tìm tốc độ và giờ mở để chừng 8 giây nữa là tới một lượt của tuần thứ hai.
    // Có những khoảnh khắc ngắn không tốc độ nào khớp, lúc đó đợi một chút rồi tìm lại.
    let now = Date.now();
    let plan: { pace: number; hour: number; opened: number } | undefined;
    while (!plan) {
      now = Date.now();
      for (let pace = 50; !plan && pace < 80; pace += 0.001) {
        const opened = now - (8 * DAY) / pace;
        const hour = Array.from({ length: 18 }, (_, i) => i + 6).find((h) => bossSlots(2, opened, pace, [h]).some((s) => s.at - now > 7_500 && s.at - now < 9_000));
        if (hour) plan = { pace, hour, opened };
      }
      if (!plan) await new Promise((resolve) => setTimeout(resolve, 200));
    }
    const { pace, hour, opened } = plan!;
    await reboot(async () => {
      await sql.query(SOLDIERS);
      await set("trum", { bat: true, gio: [hour], mau: 0.05 });
      await sql.query("update lands set opened_at = $1", [new Date(opened)]);
    }, pace);
    const an = await login("DungLich");
    await an.until(() => bosses(an).list.length > 0);
    expect(boss(an)).toMatchObject({ boss: "tuong_canh_nut", trial: false, left: 1 });
    expect(boss(an).openAt).toBeGreaterThan(now);
    expect((await sql.query("select count(*)::int as n from bosses")).rows).toEqual([{ n: 1 }]);
    expect(await send(an)).toBeNull();
    await an.until(() => results(an).length > 0, 30_000);
    // Hạ nhanh, chưa đủ 5 phút, vẫn được thưởng và phe vẫn có điểm.
    const [{ won, points, reward }] = results(an) as [Extract<Report, { kind: "boss" }>];
    expect(won).toBe(true);
    expect(points).toBe(BOSS.tuong_canh_nut.points);
    expect(reward).toMatchObject({ minutes: BOSS_REWARD.minutes });
    // Bảng điểm được gửi ở nhịp sau báo cáo.
    await an.until(() => bosses(an).points.sa_lu === points);
  });

  it("trùm dạo: tới giờ thì tự ra, hạ được thì nhận thưởng nhỏ, không trang bị và không Điểm Triều", async () => {
    await crowd(60, ["DiDao", "sa_lu"]);
    // Máy chủ mới mở được một ngày (tuần 1 chưa có trùm thứ Bảy), tìm tốc độ và giờ để chừng 8 giây nữa là tới lượt.
    let now = Date.now();
    let plan: { pace: number; hour: number; opened: number } | undefined;
    while (!plan) {
      now = Date.now();
      for (let pace = 50; !plan && pace < 80; pace += 0.001) {
        const opened = now - DAY / pace;
        const hour = Array.from({ length: 18 }, (_, i) => i + 6).find((h) => roamSlots(gameDay(now, pace), opened, pace, [h]).some((s) => s.at - now > 7_500 && s.at - now < 9_000));
        if (hour) plan = { pace, hour, opened };
      }
      if (!plan) await new Promise((resolve) => setTimeout(resolve, 200));
    }
    const { pace, hour, opened } = plan;
    await reboot(async () => {
      await sql.query(SOLDIERS);
      await set("trum", { bat: true, gio: [12], gio_dao: [hour], mau: 0.1 });
      await sql.query("update lands set opened_at = $1", [new Date(opened)]);
    }, pace);
    const an = await login("DiDao");
    await an.until(() => bosses(an).list.length > 0);
    expect(boss(an)).toMatchObject({ mini: true, trial: false, left: 1 });
    expect(ROAM.bosses).toContain(boss(an).boss);
    const { shards } = an.camp.leaders;
    expect(await send(an)).toBeNull();
    await an.until(() => results(an).length > 0, 40_000);
    expect(results(an)[0]).toMatchObject({ mini: true, won: true, points: 0, reward: { minutes: ROAM.minutes, shards: ROAM.shards, moveOrders: 0 } });
    expect(results(an)[0]!.reward!.gear).toBeUndefined();
    expect(an.camp.leaders.shards.su_thi).toBe(shards.su_thi + ROAM.shards.su_thi);
    expect(an.camp.leaders.gear.bag).toEqual({});
  }, 60_000);

  it("đã nhận thưởng ở lượt trước thì lượt sau chỉ được báo kết quả", async () => {
    const pace = 60;
    await crowd(pace, ["HaiLuot", "sa_lu"]);
    await reboot(async () => {
      await sql.query(SOLDIERS);
      await set("trum", { bat: false, gio: [12], mau: 0.05 });
      const luc = Date.now();
      await set("goi_trum", { luc, trum: "tuong_canh_nut" });
      const { rows: [old] } = await sql.query("insert into bosses (id, key, opens_at, done, body) values (gen_random_uuid(), $1, now(), true, $2) returning id", [`thu:${luc}`, JSON.stringify({ slot: "cu", faction: "sa_lu", result: { won: false, share: 0.5, heard: false, points: { sa_lu: 1_000 }, at: 1 } })]);
      await sql.query("insert into boss_rewards (player_id, boss_id, key) select id, $1, $2 from players", [old.id, `thu:${luc}`]);
    }, pace);
    const an = await login("HaiLuot");
    await an.until(() => bosses(an).list.length > 0);
    expect(boss(an).me.paid).toBe(true);
    const { speedupMinutes } = an.camp;
    expect(await send(an)).toBeNull();
    await an.until(() => results(an).length > 0, 30_000);
    expect(results(an)[0]).toMatchObject({ won: true, paid: true, reward: null });
    expect(an.camp.speedupMinutes).toBe(speedupMinutes);
  });

  it("quản trị viên gọi thử thì trùm hiện ngay cho người đang chơi, một lần bấm chỉ ra một lượt, số sai bị từ chối", async () => {
    const an = await Device.join(await register("NgheGam", "sa_lu"));
    const post = await admin();
    expect(await post(change("trum", { bat: true, gio: [20, 12], mau: 1 }))).not.toBe(200);
    expect(await post(change("trum", { bat: false, gio: [12], mau: 1 }))).toBe(200);
    expect(await post(change("goi_trum", { luc: Date.now(), trum: "co_muoi" }))).toBe(200);
    await an.until(() => bosses(an).list.length === 1);
    expect(boss(an)).toMatchObject({ boss: "co_muoi", trial: true });
    expect((boss(an).openAt - Date.now()) / 60_000).toBeCloseTo(BOSS_RULE.callNotice, 0);
    await reboot(async () => {});
    await new Promise((done) => setTimeout(done, 1_500));
    expect((await sql.query("select 1 from bosses")).rowCount).toBe(1);
  });
});
