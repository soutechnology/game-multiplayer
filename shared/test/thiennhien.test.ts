import { describe, expect, it } from "vitest";
import {
  NATURE, SETTINGS, SPRING, countTroops, closeEvent, curePrice, eventOf, exempt, forecast, gatherBonus, guardBlocked, guardPrice, moveLocked, newCamp, prepareCamp, ratesPerHour, repairBlocked, safeStock, settle, sickCount,
  soldiersTotal, startCure, startRepair, strikeCamp, sufferedThisWeek, wardCapacity,
  type CampState, type NatureEvent, type SeasonRow,
} from "../src/index.ts";

const HOUR = 3_600_000;
const DAY = 24 * HOUR;
/** Thứ Hai 4/1/2027, 09:00 giờ Việt Nam. */
const OPEN = Date.UTC(2027, 0, 4, 2);
const caps = SETTINGS.thien_tai.parse(undefined);
const vietnam = (at: number) => new Date(at + 7 * HOUR).toISOString().slice(0, 16);
const week = (n: number) => eventOf(n, OPEN, 1, SPRING)!;

function rich(now: number): CampState {
  const camp = newCamp(now);
  for (const b of ["tuong", "ruong", "xuong_go", "mo_da", "mo_quang", "trai_bo", "benh_xa", "kho", "hoc_vien"] as const) camp.buildings[b].level = 3;
  camp.craft.ranks.hai_luom = 18;
  camp.craft.ranks.quay_quan = 4;
  camp.resources = { luong: 5e6, go: 5e6, da: 5e6, quang: 5e6 };
  camp.people = 40_000;
  camp.troops = { "vach_da:1": 10_000, "cung_bup:2": 3 };
  return camp;
}
const hit = (camp: CampState, event: NatureEvent, change: Partial<typeof caps> = {}) => strikeCamp(camp, event, "nha", { ...caps, ...change }, 1, (r) => safeStock(camp, r));

describe("lịch thiên tai", () => {
  it("ập tới 6 giờ sáng thứ Tư, báo từ 8 giờ tối thứ Ba", () => {
    const e = week(2);
    expect([e.sirenAt, e.lockAt, e.strikeAt, e.endAt].map(vietnam)).toEqual(["2027-01-12T20:00", "2027-01-13T04:00", "2027-01-13T06:00", "2027-01-13T18:00"]);
    expect(e).toMatchObject({ week: 2, kind: "giong_set", storm: false, levels: { nha: 1, bien_vien: 0 } });
  });

  it("chơi thử nhanh gấp 60 thì mọi mốc gần lại đúng 60 lần", () => {
    const e = eventOf(3, OPEN, 60, SPRING)!;
    expect((e.strikeAt - e.sirenAt) / HOUR).toBeCloseTo(NATURE.sirenHours / 60, 4);
    expect((eventOf(4, OPEN, 60, SPRING)!.strikeAt - e.strikeAt) / DAY).toBeCloseTo(7 / 60, 4);
  });

  it("hết mùa thì quay lại từ tuần 2, và tuần yên không có đợt nào", () => {
    expect(forecast(OPEN, OPEN, 1, SPRING, 12).map((e) => e.week)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 2, 3]);
    const quiet: SeasonRow[] = SPRING.map((r) => ({ ...r, loai: null, bao_bien: false }));
    expect(forecast(OPEN, OPEN, 1, quiet)).toEqual([]);
  });

  it("mở máy chủ sau thứ Tư thì tuần đầu bỏ qua", () => {
    const friday = OPEN + 4 * DAY;
    expect(forecast(friday, friday, 1, SPRING)[0]!.week).toBe(2);
  });
});

describe("thiên tai ập tới trại", () => {
  it("có phòng thì nhẹ hơn hẳn, kể cả tính tiền phòng", () => {
    const event = week(6);
    const [bare, ready] = [rich(event.strikeAt), rich(event.strikeAt)];
    const before = ready.resources.go;
    prepareCamp(ready, event, "nha", 1);
    expect(ready.resources.go).toBeLessThan(before);
    const [a, b] = [hit(bare, event), hit(ready, event)];
    expect([a.prepared, b.prepared]).toEqual([false, true]);
    expect([a.buildings.length, b.buildings.length]).toEqual([3, 1]);
    expect(a.sick).toBe(1000);
    expect(b.sick).toBe(200);
    expect(ready.nature.trips).toBeLessThan(bare.nature.trips / 3);
    expect(repairBlocked(bare)).toBeNull();
  });

  it("không tụt cấp nhà, không đụng phần Hố Trữ giữ", () => {
    const event = week(6);
    const camp = rich(event.strikeAt);
    const levels = JSON.stringify(camp.buildings);
    for (const r of ["luong", "go"] as const) camp.resources[r] = safeStock(camp, r);
    const blow = hit(camp, event);
    expect(blow.goods).toEqual({});
    expect(JSON.stringify(camp.buildings)).toBe(levels);
  });

  it("trần tuần chặn cả hàng mất lẫn tiền sửa, sang tuần thì tính lại", () => {
    const camp = rich(week(10).strikeAt);
    const worst = { ...week(10), levels: { nha: 3, bien_vien: 3, day_can: 3, ron_nuoc: 3 } };
    const blow = hit(camp, worst);
    expect(blow.capped).toBe(true);
    expect(camp.nature.trips).toBeLessThanOrEqual(caps.tran_chuyen + 0.01);
    const again = hit(camp, { ...worst, strikeAt: worst.strikeAt + HOUR });
    expect(again.goods).toEqual({});
    expect(again.buildings).toEqual([]);
    expect(sufferedThisWeek(camp, camp.at, 1).trips).toBeGreaterThan(14.9);
    expect(sufferedThisWeek(camp, camp.at + 7 * DAY, 1)).toEqual({ trips: 0, dead: 0 });
  });

  it("mức độ 0 thì không ai mất gì", () => {
    const camp = rich(week(6).strikeAt);
    const before = structuredClone(camp.resources);
    expect(hit(camp, week(6), { muc: 0 })).toMatchObject({ goods: {}, buildings: [], sick: 0 });
    expect(camp.resources).toEqual(before);
  });

  it("nhà hư làm một nửa cho tới khi sửa xong, hoặc tự lành sau một ngày", () => {
    const camp = rich(week(6).strikeAt);
    camp.nature.damaged = ["ruong", "kho", "benh_xa"];
    const whole = structuredClone(camp);
    whole.nature.damaged = [];
    expect(ratesPerHour(camp).income.luong).toBeLessThan(ratesPerHour(whole).income.luong);
    expect(safeStock(camp, "da")).toBe(safeStock(whole, "da") / 2);
    expect(wardCapacity(camp)).toBe(Math.floor(wardCapacity(whole) / 2));
    const fixed = structuredClone(camp);
    Object.assign(fixed.nature, { repair: { go: 100 }, repairHours: 2, healsAt: camp.at + DAY });
    Object.assign(camp.nature, { repair: { go: 100 }, healsAt: camp.at + DAY });
    startRepair(fixed, fixed.at, 1);
    settle(fixed, fixed.at + 2 * HOUR, true);
    expect(fixed.nature.damaged).toEqual([]);
    settle(camp, camp.at + 23 * HOUR, true);
    expect(camp.nature.damaged).toHaveLength(3);
    settle(camp, camp.at + HOUR, true);
    expect(camp.nature.damaged).toEqual([]);
  });

  it("tính một lần hay nhiều lần đều ra như nhau", () => {
    const camp = rich(week(6).strikeAt);
    hit(camp, week(6));
    const often = structuredClone(camp);
    const until = camp.at + 30 * HOUR;
    settle(camp, until, true);
    for (let at = often.at; at < until; at += 17 * 60_000) settle(often, at, true);
    settle(often, until, true);
    expect(often.troops).toEqual(camp.troops);
    expect(often.nature).toEqual(camp.nature);
    expect(often.resources.go).toBeCloseTo(camp.resources.go, 3);
  });
});

describe("bệnh", () => {
  it("lính ốm vẫn ăn và vẫn tính vào quân. Không chữa thì hai phần mười chết, nhưng không quá trần", () => {
    const camp = rich(week(6).strikeAt);
    const all = soldiersTotal(camp);
    hit(camp, week(6));
    expect(soldiersTotal(camp)).toBe(all);
    settle(camp, camp.at + 8 * HOUR, true);
    expect(sickCount(camp)).toBe(0);
    expect(all - soldiersTotal(camp)).toBe(200);
    camp.nature.sick = [{ name: "phoi_lanh", troops: { "vach_da:1": 9_000 }, until: camp.at + HOUR, cured: false }];
    settle(camp, camp.at + HOUR, true);
    expect(camp.nature.dead).toBeLessThanOrEqual(Math.ceil((all + 9_000) * 0.05));
  });

  it("chữa thì ai cũng sống và khỏi sớm", () => {
    const camp = rich(week(6).strikeAt);
    const all = soldiersTotal(camp);
    hit(camp, week(6));
    expect(curePrice(camp).luong).toBeGreaterThan(0);
    startCure(camp, camp.at, 1);
    settle(camp, camp.at + HOUR, true);
    expect(sickCount(camp)).toBe(0);
    expect(soldiersTotal(camp)).toBe(all);
  });

  it("Rét Muộn qua đi thì Phổi Lạnh lan ra, nhẹ hơn ở trại đã phòng", () => {
    const event = week(4);
    const sick = [false, true].map((ready) => {
      const camp = rich(event.strikeAt);
      if (ready) prepareCamp(camp, event, "nha", 1);
      hit(camp, event);
      return closeEvent(camp, event, "nha", caps, 1);
    });
    expect(sick.map((s) => s.illness)).toEqual(["phoi_lanh", "phoi_lanh"]);
    expect(sick[1]!.sick).toBeLessThan(sick[0]!.sick / 3);
  });
});

describe("báo trước, miễn trừ và cơ hội", () => {
  it("ai bị cũng có cứu trợ và cơ hội thu thập thêm trong một ngày", () => {
    const camp = rich(week(6).strikeAt);
    hit(camp, week(6));
    const plain = gatherBonus(camp, "hai_luom", null, "go");
    const after = closeEvent(camp, week(6), "nha", caps, 1);
    expect(after).toMatchObject({ minutes: 15, boon: "go" });
    expect(countTroops(after.relief as Record<string, number>)).toBeGreaterThan(0);
    expect(gatherBonus(camp, "hai_luom", null, "go") - plain).toBeCloseTo(0.25);
    settle(camp, camp.at + 25 * HOUR, true);
    expect(gatherBonus(camp, "hai_luom", null, "go")).toBeCloseTo(plain);
  });

  it("người mới được miễn chín ngày, trại vừa bị hủy được miễn bảy ngày, gọi thử thì ai cũng dính", () => {
    const event = week(6);
    const fresh = newCamp(event.strikeAt - 5 * DAY);
    expect(exempt(fresh, event, 9, 1)).toMatch(/9 ngày đầu/);
    expect(exempt(fresh, { ...event, week: 0 }, 9, 1)).toBeNull();
    const old = newCamp(event.strikeAt - 20 * DAY);
    expect(exempt(old, event, 9, 1)).toBeNull();
    old.war.razedAt = event.strikeAt - 6 * DAY;
    expect(exempt(old, event, 9, 1)).toMatch(/vừa bị hủy/);
  });

  it("chỉ phòng được khi trại ở vùng bị, và chỉ một lần cho mỗi đợt", () => {
    const now = week(3).sirenAt;
    const camp = rich(OPEN - 30 * DAY);
    expect(guardBlocked(camp, week(3), "nha", 9, now, 1)).toMatch(/không tới vùng nhà/);
    expect(guardBlocked(camp, week(3), "bien_vien", 9, now, 1)).toBeNull();
    prepareCamp(camp, week(3), "bien_vien", 1);
    expect(guardBlocked(camp, week(3), "bien_vien", 9, now, 1)).toMatch(/đã phòng xong/);
    expect(guardBlocked(camp, week(4), "nha", 9, now, 1)).toMatch(/đầu tuần/);
    expect(guardPrice(camp, week(1), "nha", 1)).toEqual({});
  });

  it("khóa dời trại từ 4 giờ sáng tới lúc qua, chỉ ở vùng bị", () => {
    const e = week(3);
    expect(moveLocked(e, ["nha", "bien_vien"], e.lockAt - 1)).toBe(false);
    expect(moveLocked(e, ["nha", "bien_vien"], e.lockAt)).toBe(true);
    expect(moveLocked(e, ["nha"], e.lockAt)).toBe(false);
    expect(moveLocked(e, ["bien_vien"], e.endAt)).toBe(false);
  });
});
