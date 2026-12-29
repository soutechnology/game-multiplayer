import { describe, expect, it } from "vitest";
import {
  LEADER_HP, OUTPOST, SOLO, VIGOR, addTroops, beastSide, campRow, countTroops, fight, fullMeter, healTime, hurtLeaders, isGrave, isSolo, leadAfter, leadSide, leaderBusy, leaderHp, meterAt, newCamp,
  outpostCost, inReach, outpostRefund, squadSpeed, steer, tendWounded, unlockLeader, tireArmy, vigorPower, vigorRate, vigorRecovery, breatherFor, vigorState, ratesPerHour, settle, starvedFrom, type Army, type CampState, type General,
} from "../src/index.ts";

const T0 = 1_700_000_000_000;
const HOUR = 3_600_000;
const withLeaders = (hp: number, ...generals: General[]): CampState => {
  const camp = newCamp(T0);
  camp.leaders.shards.su_thi = 1_000;
  for (const g of generals) {
    camp.leaders.owned[g] = { level: 20, exp: 0, skills: [1, 1, 1, 1], ground: null, heldUntil: 0, hp: { value: hp, at: T0, rate: 0 } };
  }
  return camp;
};
const resting = (over: Partial<Army> = {}): Army => ({ troops: { "vach_da:1": 10 }, wounded: {}, task: { kind: "rest", outpost: "o", since: T0 }, load: null, food: 0, vigor: fullMeter(T0), ...over });

describe("sức quân và máu tướng", () => {
  it("tự chạy theo giờ, đổi tốc độ giữa chừng không mất phần đã tính, không vượt 0 và 100", () => {
    const out = steer(fullMeter(T0), -10, T0, 1);
    expect(meterAt(out, T0 + 3 * HOUR, 1)).toBe(70);
    expect(meterAt(out, T0 + 3 * HOUR, 2)).toBe(40);
    const back = steer(out, 25, T0 + 3 * HOUR, 1);
    expect(meterAt(back, T0 + 4 * HOUR, 1)).toBe(95);
    expect(meterAt(back, T0 + 9 * HOUR, 1)).toBe(100);
    // Doanh trại chưa dựng xong thì chưa hồi.
    expect(meterAt(steer(out, 25, T0 + 3 * HOUR, 1, T0 + 5 * HOUR), T0 + 5 * HOUR, 1)).toBe(70);
  });

  it("đi mỗi ô mất 1, đánh mỗi giây mất 1, đứng yên mỗi giây hồi 1, trong trại hồi gấp đôi", () => {
    // Máy chủ chạy nhanh hay chậm thì các con số theo giây thật vẫn vậy.
    for (const pace of [1, 100]) {
      const after = (doing: Parameters<typeof vigorRate>[0], seconds: number) => meterAt(steer({ value: 50, at: T0, rate: 0 }, vigorRate(doing, pace), T0, pace), T0 + seconds * 1_000, pace);
      // Đi 1,4 ô mỗi giây trong 10 giây là 14 ô.
      expect(after({ march: 1.4 }, 10)).toBeCloseTo(36);
      expect(after({ fighting: true }, 10)).toBeCloseTo(40);
      expect(after({}, 10)).toBeCloseTo(60);
      expect(after({ resting: true }, 10)).toBeCloseTo(70);
    }
  });

  it("nét Bạn của thú làm quân hồi thể lực nhanh hơn 15%, còn đi và đánh vẫn tốn như cũ", () => {
    const recover = vigorRecovery({ craft: { quirks: ["ban_thu"] } } as unknown as CampState);
    expect(vigorRate({ recover })).toBeCloseTo(vigorRate({}) * 1.15);
    expect(vigorRate({ resting: true, recover })).toBeCloseTo(vigorRate({ resting: true }) * 1.15);
    expect(vigorRate({ fighting: true, recover })).toBe(vigorRate({ fighting: true }));
    expect(vigorRate({ march: 2, recover })).toBe(vigorRate({ march: 2 }));
    expect(breatherFor(100, recover).ms).toBeCloseTo(breatherFor(100).ms / 1.15);
  });

  it("trận xong thì thể lực dừng ở mức lúc hết trận, dù máy chủ xử lý muộn", () => {
    const task = { kind: "fight", site: "s", beast: "cua_dat", level: 1, since: T0, until: T0 + 7_000, battle: null } as Army["task"];
    const army = resting({ task, vigor: { value: 100, at: T0, rate: vigorRate({ fighting: true }) } });
    tireArmy(army, T0 + 60_000, 1);
    expect(meterAt(army.vigor, T0 + 60_000, 1)).toBeCloseTo(93);
  });

  it("chỉ cứu được người gục ở gần trại hoặc doanh trại của mình", () => {
    const home = { x: 0, y: 0 };
    expect(inReach(OUTPOST.reach, 0, [home])).toBe(true);
    expect(inReach(OUTPOST.reach + 1, 0, [home])).toBe(false);
    expect(inReach(OUTPOST.reach + 1, 0, [home, { x: 100, y: 0 }])).toBe(true);
  });

  it("quân càng mỏi đánh càng yếu", () => {
    expect([80, 40, 10].map(vigorState)).toEqual(["fresh", "tired", "spent"]);
    expect([80, 40, 10].map(vigorPower)).toEqual([1, VIGOR.tiredPower, VIGOR.spentPower]);
  });

  it("tướng còn khỏe thì không bao giờ chết ngay trong một trận, dù thua sạch", () => {
    const camp = withLeaders(LEADER_HP.grave + 1, "kieu_thanh_moc");
    const lead = { chief: "kieu_thanh_moc" as const };
    expect(hurtLeaders(camp, lead, { won: false, share: 1, war: true, solo: false }, T0, 1)).toEqual({ dead: [], grave: ["kieu_thanh_moc"] });
    expect(isGrave(leaderHp(camp, "kieu_thanh_moc", T0, 1))).toBe(true);
    expect(leaderBusy(camp, "kieu_thanh_moc", [], T0, 1)).toMatch(/trọng thương/);
  });

  it("đã trọng thương mà đánh tiếp ở vùng giữa thì tử trận: mất cấp, tuyển lại từ đầu", () => {
    const camp = withLeaders(20, "kieu_thanh_moc", "cat_tham");
    const lead = { chief: "kieu_thanh_moc" as const, deputy: "cat_tham" as const };
    const { dead } = hurtLeaders(camp, lead, { won: false, share: 0.2, war: true, solo: false }, T0, 1);
    // Phó tướng chỉ chịu một nửa nên còn sống và lên thay.
    expect(dead).toEqual(["kieu_thanh_moc"]);
    expect(leadAfter(lead, dead)).toEqual({ chief: "cat_tham" });
    expect(camp.leaders.owned.kieu_thanh_moc).toBeUndefined();
    expect(camp.leaders.fallen.kieu_thanh_moc).toEqual({ level: 20, at: T0 });
    expect(leaderBusy(camp, "kieu_thanh_moc", [], T0, 1)).toMatch(/tử trận/);
    const before = camp.leaders.shards.su_thi;
    unlockLeader(camp, "kieu_thanh_moc");
    expect(camp.leaders.owned.kieu_thanh_moc!.level).toBe(1);
    expect(camp.leaders.shards.su_thi).toBeLessThan(before);
    expect(camp.leaders.fallen.kieu_thanh_moc).toBeUndefined();
  });

  it("vùng rìa an toàn: thua mấy trận cũng không chết", () => {
    const camp = withLeaders(20, "kieu_thanh_moc");
    for (let i = 0; i < 5; i++) hurtLeaders(camp, { chief: "kieu_thanh_moc" }, { won: false, share: 1, war: false, solo: i % 2 === 0 }, T0, 1);
    expect(leaderHp(camp, "kieu_thanh_moc", T0, 1)).toBeGreaterThan(0);
  });
});

describe("tướng đi một mình", () => {
  it("tự đánh được thú, càng yếu máu càng đánh yếu, và mất máu đúng bằng phần tụt trong trận", () => {
    const camp = withLeaders(100, "do_thach_kien");
    const lead = { chief: "do_thach_kien" as const };
    expect(isSolo({ troops: {}, leaders: lead })).toBe(true);
    const battle = fight({ troops: {}, lead: leadSide(camp, lead, T0, 1) }, beastSide("cua_dat", 1), undefined);
    expect(battle).toMatchObject({ won: true, fallen: {} });
    expect(battle.loss).toBeGreaterThan(0);
    hurtLeaders(camp, lead, { won: true, share: battle.loss, war: false, solo: true }, T0, 1);
    expect(leaderHp(camp, "do_thach_kien", T0, 1)).toBeCloseTo(100 * (1 - battle.loss));
    const weak = withLeaders(30, "do_thach_kien");
    expect(fight({ troops: {}, lead: leadSide(weak, lead, T0, 1) }, beastSide("cua_dat", 1), undefined).loss).toBeGreaterThan(battle.loss);
  });

  it("đi nhanh hơn khi dẫn quân, và quân có tướng nhanh hơn quân không tướng", () => {
    const lead = { chief: "do_thach_kien" as const };
    const troops = { "vach_da:1": 10 };
    expect(squadSpeed(troops, lead)).toBeGreaterThan(squadSpeed(troops, undefined));
    expect(squadSpeed({}, lead)).toBeGreaterThan(squadSpeed(troops, lead));
    expect(SOLO.speed).toBeGreaterThan(1);
  });
});

describe("doanh trại", () => {
  it("chữa người bị thương dần dần, tính một lần hay nhiều lần đều như nhau", () => {
    const camp = newCamp(T0);
    const hurt = 40;
    const make = () => resting({ wounded: { "vach_da:1": hurt } });
    const total = healTime(hurt, camp, 1);
    const [once, often] = [make(), make()];
    tendWounded(once, camp, T0 + total / 2, 1);
    for (let i = 1; i <= 50; i++) tendWounded(often, camp, T0 + (total / 2) * (i / 50), 1);
    expect(countTroops(once.wounded)).toBeCloseTo(hurt / 2, -0.5);
    expect(Math.abs(countTroops(often.wounded) - countTroops(once.wounded))).toBeLessThanOrEqual(1);
    tendWounded(often, camp, T0 + total + 1_000, 1);
    expect([often.wounded, countTroops(often.troops)]).toEqual([{}, 10 + hurt]);
    // Đang dựng dở thì chưa chữa.
    const building = resting({ wounded: { "vach_da:1": 5 }, task: { kind: "rest", outpost: "o", since: T0 + HOUR } });
    tendWounded(building, camp, T0 + HOUR / 2, 1);
    expect(countTroops(building.wounded)).toBe(5);
  });

  it("nhổ trại thì lấy lại một nửa", () => {
    const camp = newCamp(T0);
    expect(campRow(camp).capacity).toBeGreaterThan(0);
    expect(outpostCost(camp).go!).toBeGreaterThan(0);
    expect(outpostRefund(camp).go).toBe(Math.floor(outpostCost(camp).go! / 2));
    const troops = {};
    addTroops(troops, { "vach_da:1": 1 });
    expect(countTroops(troops)).toBe(1);
  });
});

describe("thức ăn của quân ngoài trại", () => {
  it("lính đi ngoài ăn từ kho như lính ở nhà, kho cạn thì ghi lại lúc bắt đầu đói", () => {
    const camp = newCamp(T0);
    const eaten = ratesPerHour(camp).eaten;
    const count = countTroops(camp.troops);
    addTroops(camp.troops, camp.troops, -1);
    camp.away += count;
    expect(ratesPerHour(camp).eaten).toBeCloseTo(eaten);
    camp.resources.luong = 0;
    camp.lore.yard = {};
    camp.away = 100_000;
    expect(starvedFrom(camp)).toBe(T0);
    settle(camp, T0 + HOUR, true);
    expect(camp.lore.starvedAt).toBe(T0);
    camp.away = 0;
    camp.resources.luong = 1_000_000;
    settle(camp, T0 + 2 * HOUR, true);
    expect(camp.lore.starvedAt).toBeUndefined();
  });
});
