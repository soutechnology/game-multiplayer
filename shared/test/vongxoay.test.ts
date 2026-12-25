import { describe, expect, it } from "vitest";
import { FOG_CELL, nearestFog } from "../src/index.ts";
import {
  DEED, FACTIONS, HOME_SCHEDULE, NEIGHBORS, REGIONS, SETTINGS, SPIRAL_REGIONS, SPRING, aidBlocked, aidPrice, bandBlocked, demobOffer, eventOf, foodCut, gaugeHit, herdAt, housing, isShort, localEvent,
  newCamp, plague, ratesPerHour, regionAt, regionCenter, settle, sickCount, toneOf, turnDay, upgradePrice, welcomeBand,
  type CampState, type DayInput, type Region,
} from "../src/index.ts";

const HOUR = 3_600_000;
const DAY = 24 * HOUR;
/** Thứ Hai 4/1/2027, 09:00 giờ Việt Nam. */
const OPEN = Date.UTC(2027, 0, 4, 2);
const rules = SETTINGS.vong_xoay.parse(undefined);
const quiet: DayInput = { overpick: 0, sickNeighbors: 0, herd: false, home: false, day: 30, red: 0 };
const week = (n: number) => eventOf(n, OPEN, 1, SPRING, HOME_SCHEDULE)!;

describe("bản đồ các vùng", () => {
  it("vùng kề đi hai chiều, và mọi vùng trừ Rốn Nước đều có hai thước", () => {
    expect(SPIRAL_REGIONS).toHaveLength(REGIONS.length - 1);
    for (const r of SPIRAL_REGIONS) {
      expect(NEIGHBORS[r].length).toBeGreaterThanOrEqual(2);
      for (const n of NEIGHBORS[r]) expect(NEIGHBORS[n], `${n} kề ${r}`).toContain(r);
    }
  });

  it("tâm của mỗi vùng nằm đúng trong vùng đó", () => {
    for (const r of SPIRAL_REGIONS) expect(regionAt(...regionCenter(r))).toBe(r);
  });

  it("vùng kề nhau trong bảng thì chạm nhau thật trên bản đồ", () => {
    const touching = new Set<string>();
    for (let y = -640; y <= 640; y += 4) for (let x = -640; x <= 640; x += 4) {
      const here = regionAt(x, y);
      for (const [dx, dy] of [[4, 0], [0, 4]] as const) touching.add([here, regionAt(x + dx, y + dy)].sort().join());
    }
    for (const r of SPIRAL_REGIONS) for (const n of NEIGHBORS[r]) expect(touching.has([r, n].sort().join()), `${r} và ${n}`).toBe(true);
  });
});

describe("lịch theo phe", () => {
  it("tuần 2 chỉ ba phe bị, mỗi phe một loại", () => {
    const e = week(2);
    expect(localEvent(e, "moc_khe")).toMatchObject({ kind: "giong_set", levels: { nha: 1 } });
    expect(localEvent(e, "thach_ban")).toMatchObject({ kind: "ret_muon", levels: { nha: 1 } });
    expect(localEvent(e, "vinh_hai_dang").levels.nha).toBe(0);
  });

  it("năm phe chịu số đợt và tổng cấp bằng nhau", () => {
    const sums = FACTIONS.map((f) => [HOME_SCHEDULE[f].length, HOME_SCHEDULE[f].reduce((n, r) => n + r.cap, 0)]);
    expect(new Set(sums.map(String)).size).toBe(1);
  });

  it("vùng giữa giữ đủ số đợt, một nửa muộn hơn một tuần khi tuần sau còn trống", () => {
    const weeks = (r: Region) => Array.from({ length: 10 }, (_, i) => i + 1).filter((w) => localEvent(week(w), r).levels.nha > 0);
    expect(weeks("co_thu")).toEqual([3, 5, 7, 10]);
    expect(weeks("bua_roi")).toEqual([4, 6, 8, 10]);
    expect(weeks("rung_san_ho")).toHaveLength(weeks("guong_sot").length);
    expect(weeks("ron_nuoc")).toEqual([9, 10]);
  });

  it("tuần tập và đợt gọi thử thì mọi vùng như nhau", () => {
    expect(week(1).kind).toBe("dien_tap");
    const call = { ...week(1), kind: "ret_muon" as const, levels: { nha: 2, bien_vien: 2, day_can: 2, ron_nuoc: 2 } };
    expect(localEvent(call, "gio_kho")).toEqual(call);
  });
});

describe("hai thước của vùng", () => {
  it("màu theo mốc 60 và 30, và vùng thiếu thì hái được ít hơn", () => {
    expect([60, 59, 30, 29].map(toneOf)).toEqual(["xanh", "vang", "vang", "do"]);
    expect([60, 59, 29].map(foodCut)).toEqual([0, 0.15, 0.3]);
  });

  it("cả vùng cùng phòng thì chỉ chịu 40%", () => {
    expect(gaugeHit("mua_dam", 2, 0, 1, rules)).toEqual({ luong: 50, khoe: 95 });
    expect(gaugeHit("mua_dam", 2, 1, 1, rules).luong).toBeCloseTo(20);
    expect(gaugeHit("giong_set", 1, 0.5, 1, rules).luong).toBeCloseTo(40 * 0.6 * 0.7);
  });

  it("mỗi ngày tự hồi, hái quá tay thì hồi chậm, vùng đói thì sinh bệnh", () => {
    expect(turnDay({ luong: 70, khoe: 80 }, quiet, rules)).toEqual({ luong: 73, khoe: 84 });
    expect(turnDay({ luong: 70, khoe: 80 }, { ...quiet, overpick: 1 }, rules).luong).toBe(69);
    expect(turnDay({ luong: 20, khoe: 80 }, quiet, rules)).toEqual({ luong: 25, khoe: 78 });
    expect(turnDay({ luong: 70, khoe: 80 }, { ...quiet, herd: true }, rules).luong).toBe(79);
    expect(turnDay({ luong: 99, khoe: 99 }, quiet, rules)).toEqual({ luong: 100, khoe: 100 });
  });

  it("vùng no không lây, vùng thiếu lây tối đa từ hai vùng bên", () => {
    expect(turnDay({ luong: 60, khoe: 80 }, { ...quiet, sickNeighbors: 3 }, rules).khoe).toBe(84);
    expect(turnDay({ luong: 59, khoe: 80 }, { ...quiet, sickNeighbors: 3 }, rules).khoe).toBe(78);
  });

  it("vùng nhà: hai tuần đầu không xuống đỏ, đỏ quá ba ngày thì bật lại vàng", () => {
    expect(turnDay({ luong: 10, khoe: 5 }, { ...quiet, home: true, day: 14 }, rules)).toEqual({ luong: 30, khoe: 30 });
    expect(turnDay({ luong: 10, khoe: 5 }, { ...quiet, home: true, red: 2 }, rules).khoe).toBe(3);
    expect(turnDay({ luong: 10, khoe: 5 }, { ...quiet, home: true, red: 4 }, rules)).toEqual({ luong: 35, khoe: 35 });
    expect(turnDay({ luong: 10, khoe: 5 }, { ...quiet, red: 4 }, rules).khoe).toBe(3);
  });

  it("đàn Nai Rêu của mỗi phe đổi vùng lúc 20 giờ thứ Hai", () => {
    const monday = OPEN + 7 * DAY + 11 * HOUR;
    const [before, after] = [monday - 1, monday].map((at) => herdAt("lam_uoc", at, OPEN, 1));
    expect(before).not.toBe(after);
    expect(new Set(FACTIONS.map((f) => herdAt(f, monday, OPEN, 1))).size).toBe(5);
  });
});

function camp(): CampState {
  const c = newCamp(OPEN);
  for (const b of ["ruong", "kho", "trai_bo"] as const) c.buildings[b].level = 1;
  c.craft.ranks.hai_luom = 6;
  c.people = 500;
  c.troops = { "vach_da:1": 2_000, "vach_da:2": 400 };
  c.resources = { luong: 3_000, go: 90_000, da: 0, quang: 0 };
  return c;
}

describe("ăn no hay ăn dè", () => {
  it("ăn dè thì thức ăn bền gấp đôi, xây và luyện chậm hơn", () => {
    const [full, thrift] = [camp(), camp()];
    thrift.nature.meal = "de";
    expect(ratesPerHour(thrift).eaten).toBeCloseTo(ratesPerHour(full).eaten / 2);
    expect(upgradePrice(thrift, "ruong", "hai_luom").seconds).toBeGreaterThan(upgradePrice(full, "ruong", "hai_luom").seconds * 1.2);
  });

  it("còn dưới một ngày thức ăn mới bị hỏi, hết thiếu thì tự về ăn no", () => {
    const c = camp();
    expect(isShort(c)).toBe(true);
    c.nature.meal = "de";
    c.resources.luong = 1e6;
    settle(c, OPEN + 1_000, true);
    expect(isShort(c)).toBe(false);
    expect(c.nature.meal).toBeNull();
  });

  it("vắng mặt mà sắp hết thức ăn thì trại tự ăn dè, tính một lần hay nhiều lần như nhau", () => {
    const [once, often] = [camp(), camp()];
    once.resources.luong = often.resources.luong = 1.5 * 24 * (ratesPerHour(once).eaten - ratesPerHour(once).income.luong);
    settle(once, OPEN + 20 * HOUR, false);
    for (let at = OPEN + 11 * 60_000; at < OPEN + 20 * HOUR; at += 11 * 60_000) settle(often, at, false);
    settle(often, OPEN + 20 * HOUR, false);
    expect(once.nature.meal).toBe("de");
    expect(often.nature.meal).toBe("de");
    expect(often.resources.luong).toBeCloseTo(once.resources.luong, -1);
    const here = camp();
    settle(here, OPEN + 5 * HOUR, true);
    expect(here.nature.meal).toBeNull();
  });

  it("cho lính về làm dân: gợi ý một phần năm, bậc thấp trước", () => {
    expect(demobOffer(camp())).toEqual({ "vach_da:1": 480 });
  });
});

describe("dịch trong trại", () => {
  it("mỗi ngày 3% lính ốm, chỉ một lần mỗi ngày", () => {
    const c = camp();
    expect(plague(c, 10, 0.03, 1)).toBe(72);
    expect(plague(c, 10, 0.03, 1)).toBe(0);
    expect(sickCount(c)).toBe(72);
    expect(c.nature.sick[0]!.name).toBe("dich");
  });
});

describe("giúp vùng và đoàn chạy đói", () => {
  const region = { luong: 50, khoe: 90, left: { luong: 3, thuoc: 3 } };
  it("chở lương tốn một chuyến, đưa thuốc nửa chuyến, mỗi thứ hai lần một ngày", () => {
    const c = camp();
    c.resources = { luong: 1e6, go: 1e6, da: 0, quang: 0 };
    const [food, cure] = [aidPrice(c, "luong"), aidPrice(c, "thuoc")];
    expect(food).toEqual({ luong: expect.any(Number) });
    expect(cure.luong! + cure.go!).toBeCloseTo(food.luong! / 2, -1);
    expect(aidBlocked(c, "luong", region, 5)).toBeNull();
    c.nature.aid = { day: 5, luong: 2, thuoc: 0, doan: 0 };
    expect(aidBlocked(c, "luong", region, 5)).toContain("2 chuyến");
    expect(aidBlocked(c, "luong", region, 6)).toBeNull();
  });

  it("vùng đang xanh hoặc đã đủ thì không nhận thêm, thiếu tài nguyên thì nói rõ", () => {
    const c = camp();
    expect(aidBlocked(c, "thuoc", region, 5)).toContain("lành");
    expect(aidBlocked(c, "luong", { ...region, left: { luong: 0, thuoc: 3 } }, 5)).toContain("đủ");
    c.resources.luong = 0;
    expect(aidBlocked(c, "luong", region, 5)).toContain("thức ăn");
  });

  it("đón đoàn thì thêm dân tới 5% chỗ ở, đoàn mang bệnh làm 2% lính ốm", () => {
    const c = camp();
    c.troops = { "vach_da:1": 100 };
    c.people = 100;
    c.resources.luong = 1e6;
    expect(bandBlocked(c, "don", 5)).toBeNull();
    const got = welcomeBand(c, true, 1);
    expect(got.people).toBe(Math.floor(housing(c) * 0.05));
    expect(got.sick).toBe(2);
    expect(c.people).toBe(100 + got.people);
    c.nature.aid = { day: 5, luong: 0, thuoc: 0, doan: 2 };
    expect(bandBlocked(c, "don", 5)).toContain("hai đoàn");
  });

  it("trại hết chỗ ở thì không đón được, nhưng vẫn cho ăn rồi tiễn được", () => {
    const c = camp();
    c.resources.luong = 1e6;
    c.people = housing(c);
    expect(bandBlocked(c, "don", 5)).toContain("chỗ ở");
    expect(bandBlocked(c, "tien", 5)).toBeNull();
  });

  it("việc mới có điểm nghề", () => {
    expect([DEED.cho_luong, DEED.dua_thuoc, DEED.giup_doan].map((d) => [d.craft, d.points])).toEqual([["quay_quan", 10], ["quay_quan", 10], ["quay_quan", 10]]);
    expect(DEED.phong_chung).toMatchObject({ craft: "che_tac", points: 10 });
    expect(DEED.dep_cuop).toMatchObject({ craft: "san_danh", points: 10 });
    expect(DEED.bao_tin).toMatchObject({ craft: "do_duong", points: 10 });
  });

});

describe("đi tới chỗ mây", () => {
  it("tìm mây gần chỗ đứng nhất", () => {
    const known = (cx: number, cy: number) => Math.abs(cx) <= 2 && cy >= -3 && cy <= 9;
    const spot = nearestFog([5, 5], 700, known)!;
    expect(known(Math.floor(spot[0] / FOG_CELL), Math.floor(spot[1] / FOG_CELL))).toBe(false);
    expect(Math.hypot(spot[0] - 5, spot[1] - 5)).toBeLessThanOrEqual(3 * FOG_CELL);
  });
  it("mở hết mây rồi thì thôi", () => expect(nearestFog([0, 0], 700, () => true)).toBeNull());
  it("không đi ra ngoài bản đồ", () => {
    const [x, y] = nearestFog([0, -695], 700, (_, cy) => cy > -70)!;
    expect(Math.hypot(x, y)).toBeLessThan(700);
  });
});
