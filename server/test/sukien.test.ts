import { describe, expect, it } from "vitest";
import { SEASONS, SEASON_LAST_START, SETTINGS, applyEvents, claimEvent, newCamp, seasonEvents, tally } from "@game/shared";
import { admin, change, login, register, restart, sql } from "./device.ts";

const event = { id: "thu", ten: "Thử", viec: "tidied", moc: 1, ngay: 1, so_ngay: 2, chuyen: 2, phut: 15, manh: 3, bat: true };
const setting = (list: object[], tran = { chuyen: 6, phut: 40, manh: 3 }) => ({ bat: true, tran, danh_sach: list });
const set = (value: unknown) => sql.query("insert into server_settings (key, value, updated_at) values ('su_kien', $1, now()) on conflict (key) do update set value = excluded.value", [JSON.stringify(value)]);
const FARM = "update camps set buildings = jsonb_set(buildings, '{ruong,level}', '1')";

describe("sự kiện theo mùa", () => {
  it("đếm việc làm trong lúc mở, trả thưởng một lần và không quá trần tuần", async () => {
    await register("Minh");
    await restart(async () => { await sql.query(FARM); await set(setting([event, { ...event, id: "hai", chuyen: 6 }], { chuyen: 6, phut: 20, manh: 3 })); });
    const an = await login("Minh");
    expect(await an.command({ t: "claim_event", event: "thu" })).toBe("Bạn chưa đạt mốc của sự kiện này.");
    expect(await an.command({ t: "tidy" })).toBeNull();
    const before = an.camp;
    expect(await an.command({ t: "claim_event", event: "thu" })).toBeNull();
    expect(an.camp.speedupMinutes).toBe(before.speedupMinutes + 15);
    expect(an.camp.leaders.shards.su_thi).toBe(before.leaders.shards.su_thi + 3);
    expect(an.camp.resources.go).toBeGreaterThan(before.resources.go);
    expect(await an.command({ t: "claim_event", event: "thu" })).toBe("Bạn đã nhận thưởng sự kiện này rồi.");
    // Sự kiện thứ hai chỉ còn phần dưới trần: 4 chuyến, 5 phút, 0 mảnh.
    expect(await an.command({ t: "claim_event", event: "hai" })).toBeNull();
    expect(an.camp.speedupMinutes).toBe(before.speedupMinutes + 20);
    expect(an.camp.leaders.shards.su_thi).toBe(before.leaders.shards.su_thi + 3);
    expect(an.camp.events.used["1"]).toEqual({ chuyen: 6, phut: 20, manh: 3, lenh: 0 });
  });

  it("quản trị viên tạo sự kiện thì người đang chơi thấy ngay, thưởng vượt trần bị từ chối", async () => {
    const chu = await admin();
    await register("Binh");
    const binh = await login("Binh");
    expect(await chu(change("su_kien", setting([{ ...event, chuyen: 7 }])))).toBe(400);
    expect(await chu(change("su_kien", setting([event])))).toBe(200);
    await binh.until(() => binh.all("opening").at(-1)?.events.danh_sach.length === 1);
  });

  it("vào hay rời liên minh không được tính là giúp đồng minh", async () => {
    await register("Chu");
    await register("Cay");
    await restart(async () => { await set(setting([{ ...event, viec: "friends", moc: 3 }])); });
    const chu = await login("Chu");
    const cay = await login("Cay");
    expect(await chu.command({ t: "allyStarter" })).toBeNull();
    for (let i = 0; i < 3; i++) {
      expect(await cay.command({ t: "allyStarter" })).toBeNull();
      expect(await cay.command({ t: "allyLeave" })).toBeNull();
    }
    expect(await cay.command({ t: "claim_event", event: "thu" })).toBe("Bạn chưa đạt mốc của sự kiện này.");
  });

  it("lịch có sẵn của cả bốn mùa lưu được và nằm trong trần mỗi tuần", () => {
    const { tran } = SETTINGS.su_kien.parse(undefined);
    // Trần lưu từ trước chưa có ô lệnh thì vẫn cho một cái mỗi tuần.
    expect(SETTINGS.su_kien.parse(setting([])).tran.lenh).toBe(1);
    for (const season of SEASONS) {
      const danh_sach = seasonEvents(season);
      expect(() => SETTINGS.su_kien.parse(setting(danh_sach, tran))).not.toThrow();
      expect(() => SETTINGS.su_kien.parse(setting(seasonEvents(season, SEASON_LAST_START), tran))).not.toThrow();
      expect(danh_sach).toHaveLength(18);
      for (let week = 1; week <= 10; week++) {
        const mine = danh_sach.filter((e) => Math.ceil(e.ngay / 7) === week);
        for (const k of ["chuyen", "phut", "manh", "lenh"] as const) expect(mine.reduce((n, e) => n + e[k], 0)).toBeLessThanOrEqual(tran[k]);
      }
    }
  });
});

describe("săn kho mỗi ngày", () => {
  const start = Date.UTC(2026, 0, 5, 3);
  const DAY = 86_400_000;
  const fresh = () => {
    applyEvents(SETTINGS.su_kien.parse(undefined), start, 1);
    return newCamp(start);
  };

  it("mỗi ngày ba mốc cùng một việc, đủ mốc thì nhận được cả mảnh trang bị, không đụng trần tuần", () => {
    const camp = fresh();
    tally(camp, "wins", 12, start);
    for (const i of [1, 2, 3]) expect(claimEvent(camp, `san_1_${i}`, start)).toBeNull();
    expect(camp.leaders.gear.pieces).toBe(1);
    expect(camp.speedupMinutes - newCamp(start).speedupMinutes).toBe(30);
    expect(camp.events.used).toEqual({});
    expect(claimEvent(camp, "san_1_3", start)).toContain("đã nhận");
  });

  it("không dồn sang hôm sau: quá một ngày ân hạn thì mất, sổ cũng được dọn", () => {
    const camp = fresh();
    tally(camp, "wins", 3, start);
    expect(claimEvent(camp, "san_1_1", start + 2 * DAY)).not.toBeNull();
    tally(camp, "trained", 30, start + 2 * DAY);
    expect(Object.keys(camp.events.got).filter((k) => k.startsWith("san_1_"))).toEqual([]);
  });
});
