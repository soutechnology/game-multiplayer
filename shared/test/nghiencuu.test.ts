import { describe, expect, it } from "vitest";
import {
  MERIT, OATH_MAX, earnMerit, newCamp, oathBlocked, oathCap, oathOf, perk, researchPrice, settle, trainOath, campForce,
} from "../src/index.ts";

const HOUR = 3_600_000;

describe("nghiên cứu của trại", () => {
  it("cần Hang Bí Truyền, học xong thì lên cấp và có tác dụng", () => {
    const camp = newCamp(0, "moc_khe");
    expect(researchPrice(camp, "mai_vu_khi")!.blocked).toMatch(/Hang Bí Truyền/);
    camp.buildings.hoc_vien.level = 1;
    const before = campForce(camp).power;
    camp.jobs.push({ id: "a", kind: "research", tech: "mai_vu_khi", startAt: 0, endAt: HOUR, paid: {} });
    settle(camp, HOUR, true);
    expect(camp.tech).toEqual({ mai_vu_khi: 1 });
    expect(campForce(camp).power).toBeCloseTo(before * 1.01);
    expect(researchPrice(camp, "mai_vu_khi")!.level).toBe(2);
  });
});

describe("kỹ năng liên minh", () => {
  it("công có trần mỗi ngày, luyện theo trần của liên minh, rời ra thì tạm ngưng", () => {
    const camp = newCamp(0, "moc_khe");
    expect(oathBlocked(camp, "dong_long")).toMatch(/liên minh/);
    expect(earnMerit(camp, 500, 1)).toBe(MERIT.dayLimit);
    expect(earnMerit(camp, 10, 1)).toBe(0);
    expect(earnMerit(camp, 10, 2)).toBe(10);
    oathOf(camp).cap = oathCap(1);
    trainOath(camp, "dong_long");
    trainOath(camp, "dong_long");
    expect(oathOf(camp).merit).toBe(MERIT.dayLimit + 10 - 150);
    expect(oathBlocked(camp, "dong_long")).toMatch(/lên cấp/);
    expect(perk(camp, "attack")).toBeCloseTo(0.02);
    oathOf(camp).cap = 0;
    expect(perk(camp, "attack")).toBe(0);
    expect(oathCap(20)).toBe(OATH_MAX);
  });
});
