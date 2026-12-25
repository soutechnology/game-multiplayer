import { describe, expect, it } from "vitest";
import {
  BEASTS, DEFAULT_TUNING, readTuning, tuning, BEAST_LEVELS, GROUND_OF, BRANCH, BRANCHES, BUILDINGS, BUILDING, CHAPTERS, PEOPLE, QUESTS, MAX_LEVEL, beastSeconds, beastSide, canPay, canPlace, countTroops, currentQuest, fight, battleSeconds, foodHoursLeft, healPrice, hit, housing, isStanding, levelRow, mainLevel, newCamp,
  pay, plotSize, questDone, questReward, ratesPerHour, recruitLimit, settle, soldiersTotal, studyPrice, trainPrice, statsOf, upgradeNeeds, upgradePrice,
  type Building, type CampState,
} from "../src/index.ts";

const HOUR = 3_600_000;
const T0 = 1_800_000_000_000;

describe("trại theo thời gian", () => {
  it("tính một lần hay nhiều lần đều ra cùng kết quả", () => {
    const once = newCamp(T0);
    const often = newCamp(T0);
    settle(once, T0 + 6 * HOUR, true);
    for (let m = 7; m <= 360; m += 7) settle(often, T0 + m * 60_000, true);
    settle(often, T0 + 6 * HOUR, true);
    // Dân sinh thêm được cộng theo từng bước, nên cho lệch rất nhỏ.
    expect(often.resources.go / once.resources.go).toBeCloseTo(1, 3);
    expect(often.people).toBeCloseTo(once.people, 0);
  });

  it("lính ăn thức ăn, đông lính thì kho cạn và không bao giờ âm", () => {
    const camp = newCamp(T0);
    camp.troops = { "vach_da:1": 700 };
    camp.people = 800;
    expect(foodHoursLeft(camp)).toBeLessThan(48);
    settle(camp, T0 + 60 * HOUR, true);
    expect(camp.resources.luong).toBeGreaterThanOrEqual(0);
    expect(camp.resources.luong).toBeLessThan(500);
    expect(countTroops(camp.troops)).toBe(700);
  });

  it("hết thức ăn mà lính nhiều hơn dân thì cứ 6 giờ có 5% về làm dân, bậc thấp đi trước, tới khi bằng dân", () => {
    const start = () => {
      const camp = newCamp(T0);
      camp.troops = { "vach_da:1": 30, "vach_da:2": 970 };
      camp.people = 700;
      camp.resources.luong = 100;
      return camp;
    };
    const camp = start();
    const empty = foodHoursLeft(camp);
    expect(settle(camp, T0 + (empty + 5.9) * HOUR, true)).toEqual({});
    expect(settle(camp, T0 + (empty + 6.1) * HOUR, true)).toEqual({ "vach_da:1": 30, "vach_da:2": 20 });
    expect(camp.troops).toEqual({ "vach_da:2": 950 });
    settle(camp, T0 + 200 * HOUR, true);
    expect(countTroops(camp.troops)).toBeGreaterThanOrEqual(Math.floor(camp.people) - 1);
    expect(countTroops(camp.troops)).toBeLessThanOrEqual(Math.ceil(camp.people));

    const often = start();
    for (let m = 7; m < 200 * 60; m += 7) settle(often, T0 + m * 60_000, true);
    settle(often, T0 + 200 * HOUR, true);
    expect(often.troops).toEqual(camp.troops);

    // Có thức ăn trở lại thì thôi, và lần sau đếm lại từ đầu.
    const fed = start();
    settle(fed, T0 + (empty + 5) * HOUR, true);
    fed.resources.luong = 5_000;
    settle(fed, T0 + (empty + 7) * HOUR, true);
    expect(countTroops(fed.troops)).toBe(1_000);
    expect(fed.hungryHours).toBe(0);
  });

  it("vắng mặt trên 24 giờ thì lính ăn một nửa, trên 48 giờ thì bãi ngừng", () => {
    const camp = newCamp(T0);
    camp.troops = { "vach_da:1": 240 };
    camp.buildings.ruong.level = camp.buildings.xuong_go.level = 1;
    const day0 = ratesPerHour(camp, T0);
    const day1 = ratesPerHour(camp, T0 + 25 * HOUR);
    const day2 = ratesPerHour(camp, T0 + 49 * HOUR);
    expect(day0.eaten - day1.eaten).toBeCloseTo((240 * PEOPLE.soldierEatsPerDay) / 24 / 2);
    expect(day1.income).toEqual(day0.income);
    expect(day0.income.go - day2.income.go).toBeCloseTo(150);
  });

  it("việc xong lúc vắng mặt được tính đúng giờ, lính mới lấy từ dân", () => {
    const camp = newCamp(T0);
    const people = camp.people;
    camp.buildings.ruong.level = 1;
    camp.jobs.push({ id: "a", kind: "build", building: "ruong", startAt: T0, endAt: T0 + HOUR, paid: {} });
    camp.jobs.push({ id: "b", kind: "train", barracks: "trai_bo", branch: "vach_da", tier: 1, count: 40, startAt: T0, endAt: T0 + 2 * HOUR, paid: {} });
    settle(camp, T0 + 3 * HOUR, false);
    expect(camp.buildings.ruong.level).toBe(2);
    expect(camp.troops["vach_da:1"]).toBe(90);
    expect(camp.people + soldiersTotal(camp)).toBeCloseTo(people + 50, 5);
    expect(camp.jobs).toEqual([]);
  });

  it("không luyện được nhiều lính hơn dân", () => {
    const camp = newCamp(T0);
    const n = recruitLimit(camp);
    camp.people -= n;
    camp.troops["vach_da:1"]! += n;
    expect(soldiersTotal(camp)).toBeLessThanOrEqual(camp.people);
    expect(recruitLimit(camp)).toBe(0);
  });
});

describe("số khớp bản thiết kế", () => {
  it("chi phí, thời gian và nghiên cứu", () => {
    const camp = newCamp(T0);
    expect(upgradePrice(camp, "nha_chinh", "hai_luom")).toEqual({ cost: { luong: 280, go: 280, da: 0 }, seconds: 10 });
    camp.buildings.tuong.level = 14;
    const wall = upgradePrice(camp, "tuong", "hai_luom");
    expect(wall.cost).toEqual({ luong: 124_000, go: 124_000, da: 64_000 });
    expect(wall.seconds / 3600).toBeCloseTo(2);
    expect(trainPrice(3, 1000)).toEqual({ cost: { luong: 150_000, go: 150_000, quang: 10_000 }, seconds: 8_000 });
    expect(studyPrice(camp, "bac_linh")).toMatchObject({ cost: { luong: 3_400, da: 1_700 }, seconds: 300, academy: 5 });
    expect(housing(10)).toBe(30_000);
    expect(healPrice(camp, { "vach_da:1": 100 }, "hai_luom").cost.luong).toBe(500);
  });

  it("chỗ gợi ý của các nhà không đè lên nhau", () => {
    const camp = newCamp(T0);
    for (const b of BUILDINGS) camp.buildings[b].level = 1;
    expect(plotSize(1)).toBe(20);
    for (const b of BUILDINGS) expect(canPlace(camp, b, camp.buildings[b].x, camp.buildings[b].y), BUILDING[b].name).toBe(true);
    expect(canPlace(camp, "ruong", 8, 7)).toBe(false);
    expect(canPlace(camp, "ruong", 18, 7)).toBe(false);
  });

  it("trại mới chỉ có Lều Thủ Lĩnh, nhà khác chưa cho gì và chưa chiếm chỗ", () => {
    const camp = newCamp(T0);
    expect(BUILDINGS.filter((b) => isStanding(camp, b))).toEqual(["nha_chinh"]);
    const { income } = ratesPerHour(camp);
    expect(income.luong).toBe(income.go);
    expect(canPlace(camp, "ruong", 1, 5)).toBe(true);
    expect(canPlace(camp, "ruong", 8, 7)).toBe(false);
    expect(upgradeNeeds(camp, "ruong")).toEqual([]);
    expect(upgradeNeeds(camp, "xuong_go")).toEqual([{ building: "ruong", level: 1 }]);
    expect(upgradeNeeds(camp, "trai_bo")).toEqual([{ building: "ruong", level: 1 }, { building: "nha_chinh", level: 2 }]);
  });

  it("nâng được từ cấp 1 tới cấp 25 theo đúng điều kiện, không bị khóa vòng", () => {
    const camp = newCamp(T0);
    const raise = (b: (typeof BUILDINGS)[number], to: number): void => {
      while (camp.buildings[b].level < to) {
        for (const need of upgradeNeeds(camp, b)) raise(need.building, need.level);
        camp.buildings[b].level++;
      }
    };
    raise("nha_chinh", MAX_LEVEL);
    expect(mainLevel(camp)).toBe(25);
    expect(levelRow(25).armies).toBe(5);
  });
});

describe("trận đánh", () => {
  it("mỗi binh chủng khắc ba và bị ba khắc", () => {
    for (const b of BRANCHES) {
      expect(BRANCH[b].beats).toHaveLength(3);
      expect(BRANCHES.filter((x) => BRANCH[x].beats.includes(b))).toHaveLength(3);
    }
  });

  it("bên khắc chế thắng khi ngang quân, và không ai mất quá nửa đạo nhiều hơn một nhịp", () => {
    for (const b of BRANCHES) for (const v of BRANCH[b].beats) {
      const r = fight({ troops: { [`${b}:1`]: 1000 } }, { troops: { [`${v}:1`]: 1000 } }, undefined);
      expect(r.left, `${b} đánh ${v}`).toBeGreaterThan(r.enemyLeft);
      expect(r.left).toBeGreaterThan(400);
    }
  });

  it("đội quân lúc đầu thắng bầy thú cấp 1 nhưng thua bầy cấp 3", () => {
    for (const beast of BEASTS) for (const ground of [...new Set(Object.values(GROUND_OF))]) {
      const start = { troops: { "vach_da:1": 50 } };
      expect(fight(start, beastSide(beast, 1), ground).won, `${beast} trên ${ground}`).toBe(true);
      expect(fight(start, beastSide(beast, 3), ground).won, `${beast} trên ${ground}`).toBe(false);
    }
  });

  it("ra đúng các số mẫu của bản thiết kế chiến tranh", () => {
    const run = (key: string, count: number, foe: Parameters<typeof fight>[1]) => {
      const r = fight({ troops: { [key]: count } }, foe, undefined);
      return [r.won, r.beats, Math.floor((r.left / count) * 100)];
    };
    expect(run("vach_da:1", 50, beastSide("oc_bun", 1))).toEqual([true, 8, 94]);
    expect(run("cung_bup:1", 50, beastSide("thu_gio", 1))).toEqual([true, 2, 92]);
    expect(run("cung_bup:5", 1000, { troops: { "vach_da:1": 1000 } })).toEqual([true, 3, 90]);
  });

  it("giáp cản đòn, xuyên giáp và vũ khí tốt đánh đau hơn", () => {
    const [gun, wall] = [BRANCH.quang_lua, BRANCH.vach_da];
    const thick = { ...wall, armor: 80 };
    expect(hit(gun, thick)).toBeLessThan(hit(gun, wall));
    expect(hit({ ...gun, pierce: 40 }, thick)).toBeGreaterThan(hit(gun, thick));
    expect(hit({ ...gun, pierce: 500 }, thick)).toBe(gun.attack);
    expect(hit(statsOf(gun, 4), thick)).toBeGreaterThan(hit(gun, thick) * 1.95);
  });

  it("đói thì đánh yếu đi", () => {
    const run = (hungry: boolean) => fight({ troops: { "sao_vot:1": 100 }, hungry }, { troops: { "sao_vot:1": 100 } }, undefined).enemyLeft;
    expect(run(true)).toBeGreaterThan(run(false));
  });
});

describe("thời lượng đánh thú", () => {
  it("bầy cấp 1 xong trong 3 giây, bầy lớn nhất không quá 15 giây", () => {
    expect(beastSeconds(1)).toBeCloseTo(3);
    expect(beastSeconds(BEAST_LEVELS.length)).toBeLessThanOrEqual(15);
    expect(battleSeconds("beast", 10, 1)).toBeCloseTo(3);
  });

  it("quân mạnh hạ cùng một bầy nhanh hơn quân yếu", () => {
    const seconds = (tier: number) => battleSeconds("beast", fight({ troops: { [`vach_da:${tier}`]: 1500 } }, beastSide("cua_dat", 10), undefined).beats, 10);
    expect(seconds(3)).toBeLessThan(seconds(1));
  });
});

describe("nhiệm vụ tân thủ", () => {
  it("mã không trùng, đi đúng thứ tự và việc đã làm trước vẫn được tính", () => {
    expect(new Set(QUESTS.map((q) => q.id)).size).toBe(QUESTS.length);
    const camp: CampState = newCamp(T0);
    expect(currentQuest(camp)!.id).toBe(CHAPTERS[0]!.quests[0]!.id);
    expect(QUESTS.some((q) => questDone(camp, q))).toBe(false);
    camp.buildings.nha_chinh.level = 3;
    expect(QUESTS.filter((q) => questDone(camp, q)).map((q) => q.id)).toEqual(["nha_chinh_2", "nha_chinh_3"]);
  });

  it("làm lần lượt tới Lều cấp 6 thì quà luôn đủ, không cần đi lấy thêm", () => {
    const camp = newCamp(T0);
    const raise = (b: Building, to: number): void => {
      while (camp.buildings[b].level < to) {
        for (const need of upgradeNeeds(camp, b)) raise(need.building, need.level);
        const { cost } = upgradePrice(camp, b, "hai_luom");
        expect(canPay(camp, cost), `${BUILDING[b].name} lên cấp ${camp.buildings[b].level + 1}, còn ${JSON.stringify(camp.resources)}`).toBe(true);
        pay(camp, cost);
        camp.buildings[b].level++;
      }
    };
    for (const quest of QUESTS) {
      if (quest.goal.kind === "building") raise(quest.goal.building, quest.goal.level);
      // Luyện 20 lính theo nhiệm vụ cũng tốn thức ăn và gỗ.
      if (quest.id === "trained_20") pay(camp, trainPrice(1, 20).cost);
      pay(camp, questReward(camp, quest.id).bag, 1);
      if (quest.id === "nha_chinh_6") break;
    }
    expect(mainLevel(camp)).toBe(6);
  });
});

describe("chỉnh chỉ số trận", () => {
  it("số mặc định cho đúng thời gian trận như trước", () => {
    expect(battleSeconds("field", 4)).toBe(12);
    expect(battleSeconds("siege", 10)).toBe(50);
    expect(battleSeconds("beast", 1, 1)).toBeCloseTo(1.5);
    expect(battleSeconds("beast", 10, 15)).toBeCloseTo(14.2);
  });

  it("đánh thử bản nháp không đụng tới bản đang dùng", () => {
    const draft = structuredClone(DEFAULT_TUNING);
    draft.branch.cung_bup.hp = 5_000;
    draft.time.field = { beat: 3, min: 20, max: 25 };
    const sides = [{ troops: { "vach_da:1": 500 } }, { troops: { "cung_bup:1": 500 } }] as const;
    expect(fight(...sides, undefined).won).toBe(true);
    expect(fight(...sides, undefined, draft).won).toBe(false);
    expect(battleSeconds("field", 1, undefined, draft)).toBe(20);
    expect(battleSeconds("field", 10, undefined, draft)).toBe(25);
    expect(tuning()).toBe(DEFAULT_TUNING);
  });

  it("bản đã lưu thiếu loại quân mới thì lấy số mặc định cho loại đó", () => {
    const { keo_luy: _, ...branch } = DEFAULT_TUNING.branch;
    expect(readTuning({ ...DEFAULT_TUNING, branch })).toEqual(DEFAULT_TUNING);
  });
});
