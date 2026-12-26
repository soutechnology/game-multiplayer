import { describe, expect, it } from "vitest";
import {
  BOSSES, BOSS_GEAR, DEFAULT_TUNING, GEAR_KINDS, GRADES, SETTINGS, breakGear, dropGear, fight, gearShare, gradeOf, holdings, hurtLeaders, itemName, leadSide, newCamp, pickGear, readTuning, strayGains, tradeGear, wearGear,
  changesOf, type CampState, type Grade,
} from "../src/index.ts";

const ODDS = { tot: 0.3, quy: 0.1 };
const camp = (): CampState => newCamp(0, "moc_khe", "kieu_thanh_moc");

describe("rớt trang bị", () => {
  it("bậc theo đúng tỉ lệ 60, 30, 10", () => {
    const got: Record<Grade, number> = { thuong: 0, tot: 0, quy: 0 };
    for (let i = 0; i < 1_000; i++) got[gradeOf((i + 0.5) / 1_000, 0, ODDS)]++;
    expect(got).toEqual({ thuong: 600, tot: 300, quy: 100 });
  });

  it("bốn món liền chưa có Quý thì món thứ năm chắc chắn Quý, rồi đếm lại từ đầu", () => {
    const c = camp();
    const got = Array.from({ length: 10 }, () => dropGear(c, "giap", 0.99, ODDS));
    expect(got).toEqual(["thuong", "thuong", "thuong", "thuong", "quy", "thuong", "thuong", "thuong", "thuong", "quy"]);
    expect(c.leaders.gear.bag).toEqual({ "giap:thuong": 8, "giap:quy": 2 });
  });

  it("năm trùm cho đủ ba loại, có hai trùm được tự chọn loại", () => {
    const kinds = BOSSES.map((b) => BOSS_GEAR[b]);
    expect(kinds.filter((k) => k === null)).toHaveLength(2);
    expect(new Set(kinds.filter((k) => k !== null))).toEqual(new Set(GEAR_KINDS));
  });

  it("món tự chọn nằm chờ, chọn một lần rồi vào kho", () => {
    const c = camp();
    dropGear(c, null, 0, ODDS);
    expect(c.leaders.gear.bag).toEqual({});
    expect(pickGear(c, "quy", "bua")).toBeNull();
    expect(c.leaders.gear.bag).toEqual({ "bua:quy": 1 });
    expect(pickGear(c, "quy", "bua")).not.toBeNull();
  });

  it("tỉ lệ trong cấu hình không được vượt quá 100%, cấu hình cũ chưa có tỉ lệ thì dùng mặc định", () => {
    const old = { bat: true, gio: [12], mau: 1 };
    expect(SETTINGS.trum.parse(old).ti_le).toEqual(ODDS);
    expect(SETTINGS.trum.safeParse({ ...old, ti_le: { tot: 0.8, quy: 0.3 } }).success).toBe(false);
  });
});

describe("kho đồ", () => {
  it("đeo, thay và tháo không làm mất hay thêm món nào", () => {
    const c = camp();
    c.leaders.gear.bag = { "vu_khi:tot": 1, "vu_khi:quy": 1 };
    const before = holdings(c, []);
    expect(wearGear(c, "kieu_thanh_moc", "vu_khi", "tot", [], 0)).toBeNull();
    expect(wearGear(c, "kieu_thanh_moc", "vu_khi", "quy", [], 0)).toBeNull();
    expect(c.leaders.gear.worn.kieu_thanh_moc).toEqual({ vu_khi: "quy" });
    expect(c.leaders.gear.bag).toEqual({ "vu_khi:tot": 1 });
    expect(holdings(c, [])).toEqual(before);
    expect(wearGear(c, "kieu_thanh_moc", "vu_khi", null, [], 0)).toBeNull();
    expect(c.leaders.gear.bag).toEqual({ "vu_khi:tot": 1, "vu_khi:quy": 1 });
  });

  it("không đeo được món không có, tướng không có, hoặc tướng đang ở ngoài", () => {
    const c = camp();
    expect(wearGear(c, "kieu_thanh_moc", "giap", "quy", [], 0)).not.toBeNull();
    c.leaders.gear.bag = { "giap:quy": 1 };
    expect(wearGear(c, "quach_mai", "giap", "quy", [], 0)).not.toBeNull();
    expect(wearGear(c, "kieu_thanh_moc", "giap", "quy", ["kieu_thanh_moc"], 0)).not.toBeNull();
    expect(c.leaders.gear).toMatchObject({ bag: { "giap:quy": 1 }, worn: {} });
  });

  it("tách ra 1, 3, 9 mảnh; đổi món Tốt 6 mảnh, món Quý 12 mảnh", () => {
    const c = camp();
    c.leaders.gear.bag = { "giap:thuong": 1, "giap:tot": 1, "giap:quy": 1 };
    for (const [grade, total] of [["thuong", 1], ["tot", 4], ["quy", 13]] as const) {
      expect(breakGear(c, "giap", grade)).toBeNull();
      expect(c.leaders.gear.pieces).toBe(total);
    }
    expect(breakGear(c, "giap", "quy")).not.toBeNull();
    expect(tradeGear(c, "bua", "quy")).toBeNull();
    expect(c.leaders.gear).toMatchObject({ pieces: 1, bag: { "bua:quy": 1 } });
    expect(tradeGear(c, "bua", "tot")).not.toBeNull();
  });

  it("tướng tử trận thì đồ về kho", () => {
    const c = camp();
    c.leaders.gear.bag = { "bua:quy": 1 };
    wearGear(c, "kieu_thanh_moc", "bua", "quy", [], 0);
    c.leaders.owned.kieu_thanh_moc!.hp = { value: 1, at: 0, rate: 0 };
    const { dead } = hurtLeaders(c, { chief: "kieu_thanh_moc", beat: 1 }, { won: false, share: 1, war: true, solo: false }, 0, 1);
    expect(dead).toEqual(["kieu_thanh_moc"]);
    expect(c.leaders.gear).toMatchObject({ bag: { "bua:quy": 1 }, worn: {} });
  });

  it("sổ của cải gọi đúng tên, và chỉ thưởng trùm, chọn, đổi mới được thêm trang bị", () => {
    const c = camp();
    const before = holdings(c, []);
    dropGear(c, "vu_khi", 0, ODDS);
    const changes = changesOf(before, holdings(c, []));
    expect(Object.keys(changes).map(itemName)).toEqual(["Vũ khí Quý"]);
    expect(strayGains("thuong_trum", changes)).toEqual({});
    expect(strayGains("danh_thu", changes)).toEqual(changes);
  });
});

describe("trang bị trong trận", () => {
  const lead = (worn: object, as: "chief" | "deputy" = "chief") => {
    const c = camp();
    c.leaders.owned.do_thach_kien = structuredClone(c.leaders.owned.kieu_thanh_moc!);
    c.leaders.gear.worn = { kieu_thanh_moc: worn };
    return leadSide(c, as === "chief" ? { chief: "kieu_thanh_moc", beat: 10 } : { chief: "do_thach_kien", deputy: "kieu_thanh_moc", beat: 10 })!;
  };
  const troops = { "vach_da:1": 100_000 };
  /** Số quân hai bên còn sau nhịp đầu. */
  const first = (worn: object, as?: "deputy") => fight({ troops, lead: lead(worn, as) }, { troops }, undefined).history[0]!;

  it("vũ khí làm địch gục nhiều hơn 3%, giáp làm quân mình gục ít hơn 3%", () => {
    const [ours, theirs] = first({});
    expect((100_000 - first({ vu_khi: "quy" })[1]) / (100_000 - theirs)).toBeCloseTo(1.03, 2);
    expect(first({ vu_khi: "quy" })[0]).toBe(ours);
    expect((100_000 - first({ giap: "quy" })[0]) / (100_000 - ours)).toBeCloseTo(0.97, 2);
    expect(first({ giap: "quy" })[1]).toBe(theirs);
  });

  it("đồ của phó tướng không có tác dụng", () => {
    expect(first({ vu_khi: "quy", giap: "quy" }, "deputy")).toEqual(first({}, "deputy"));
  });

  it("bùa Quý giúp tướng chính mất máu ít hơn 15%", () => {
    const lost = (worn: object) => {
      const c = camp();
      c.leaders.gear.worn = { kieu_thanh_moc: worn };
      hurtLeaders(c, { chief: "kieu_thanh_moc", beat: 1 }, { won: false, share: 0.5, war: true, solo: false }, 0, 1);
      return 100 - c.leaders.owned.kieu_thanh_moc!.hp.value;
    };
    expect(lost({ bua: "quy" }) / lost({})).toBeCloseTo(0.85);
  });

  it("mức cộng nằm trong bộ chỉ số, bản lưu cũ chưa có thì lấy mặc định", () => {
    const { gear: _, ...old } = DEFAULT_TUNING;
    expect(readTuning(old)).toEqual(DEFAULT_TUNING);
    for (const kind of GEAR_KINDS) expect(GRADES.map((g) => gearShare({ [kind]: g }, kind))).toEqual(kind === "bua" ? [0.05, 0.1, 0.15] : [0.01, 0.02, 0.03]);
  });
});
