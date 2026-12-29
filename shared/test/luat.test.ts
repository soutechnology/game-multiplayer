import { describe, expect, it } from "vitest";
import {
  BEASTS, DEFAULT_TUNING, readTuning, tuning, BEAST_LEVELS, GROUND_OF, BRANCH, BRANCHES, BUILDINGS, BUILDING, CHAPTERS, HOMESTEAD, homesteadReady, nextStep, openQuest, PEOPLE, QUESTS, beastSeconds, beastSide, canPay, canPlace, countTroops, currentQuest, openChapters, fight, battleSeconds, foodHoursLeft, healPrice, hit, housing, isStanding, levelRow, newCamp, atMaxSize, marksOf, markPrice, upgradeBlocked,
  pay, plotSize, questDone, questReward, ratesPerHour, recruitLimit, settle, soldiersTotal, studyPrice, trainPrice, statsOf, upgradePrice,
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
    // Bãi cỡ nhỏ làm được một nửa.
    expect(day0.income.go - day2.income.go).toBeCloseTo(75);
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
    expect(upgradePrice(camp, "tuong", "hai_luom")).toEqual({ cost: { luong: 50, go: 150 }, seconds: 10 });
    camp.buildings.tuong.level = 2;
    const wall = upgradePrice(camp, "tuong", "hai_luom");
    expect(wall.cost.go).toBe(Math.round(levelRow(13).food * BUILDING.tuong.cost));
    expect(wall.seconds).toBe(Math.round(levelRow(13).seconds * BUILDING.tuong.cost));
    expect(trainPrice(3, 1000)).toEqual({ cost: { luong: 88_000, go: 88_000, quang: 8_000 }, seconds: 4_000 });
    expect(studyPrice(camp)!.blocked).toMatch(/Vòng Kể Chuyện/);
    camp.buildings.hoc_vien.level = 1;
    expect(studyPrice(camp)).toMatchObject({ cost: { luong: 3_400, da: 1_700 }, blocked: "Cần Bậc Trại 10." });
    camp.craft.ranks = { hai_luom: 8, san_danh: 5, che_tac: 0, do_duong: 5, quay_quan: 0 };
    expect(studyPrice(camp)!.blocked).toBeNull();
    expect(housing(camp)).toBe(30_000);
    camp.craft.ranks = { hai_luom: 0, san_danh: 0, che_tac: 0, do_duong: 0, quay_quan: 0 };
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
  });

  it("nhà nào cũng lên được cỡ lớn nhất, bằng nghề liên quan hoặc bằng Bậc Trại", () => {
    const camp = newCamp(T0);
    camp.buildings.ruong.level = 1;
    expect(upgradeBlocked(camp, "ruong")).toBe("Cần Hái lượm cấp 3 hoặc Bậc Trại 15.");
    camp.craft.ranks.hai_luom = 3;
    expect(upgradeBlocked(camp, "ruong")).toBeNull();
    camp.buildings.ruong.level = 2;
    expect(upgradeBlocked(camp, "ruong")).toBe("Cần Hái lượm cấp 7 hoặc Bậc Trại 36.");
    Object.assign(camp.craft.ranks, { hai_luom: 0, do_duong: 18, quay_quan: 18 });
    for (const b of BUILDINGS) while (!atMaxSize(camp, b)) {
      expect(upgradeBlocked(camp, b), BUILDING[b].name).toBeNull();
      camp.buildings[b].level++;
    }
    expect(BUILDINGS.filter((b) => camp.buildings[b].level === 1)).toEqual(BUILDINGS.filter((b) => BUILDING[b].single));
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
    expect(run("cung_bup:5", 1000, { troops: { "vach_da:1": 1000 } })).toEqual([true, 2, 95]);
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
  it("trận nào cũng diễn ít nhất 6 giây để kịp xem, bầy lớn nhất không quá 12 giây", () => {
    expect(battleSeconds("beast", 1, 1)).toBe(6);
    expect(battleSeconds("field", 1)).toBe(6);
    expect(beastSeconds(BEAST_LEVELS.length)).toBeLessThanOrEqual(12);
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
    camp.craft.ranks.do_duong = 4;
    expect(QUESTS.filter((q) => questDone(camp, q)).map((q) => q.id)).toEqual(["marks_1", "marks_2", "marks_4"]);
  });

  it("trại mới chỉ dựng được ba nhà đầu, và nhiệm vụ không bao giờ chỉ tới nhà còn khoá", () => {
    const camp = newCamp(T0);
    expect(BUILDINGS.filter((b) => !isStanding(camp, b) && upgradeBlocked(camp, b) === null)).toEqual(["ruong", "xuong_go", "trai_bo"]);
    let reached = 0;
    for (const { goal, title } of QUESTS) {
      if (goal.kind === "marks") reached = goal.count;
      if (goal.kind === "building") expect(BUILDING[goal.building].marks ?? 0, title).toBeLessThanOrEqual(reached);
    }
  });

  it("làm lần lượt tới Bậc Trại 6 thì quà luôn đủ, không cần đi lấy thêm", () => {
    const camp = newCamp(T0);
    const spend = (cost: Partial<CampState["resources"]>, what: string) => {
      expect(canPay(camp, cost), `${what}, còn ${JSON.stringify(camp.resources)}`).toBe(true);
      pay(camp, cost);
    };
    for (const { id, goal, title } of QUESTS) {
      if (goal.kind === "building") {
        spend(upgradePrice(camp, goal.building, "hai_luom").cost, title);
        camp.buildings[goal.building].level++;
      }
      while (goal.kind === "marks" && marksOf(camp) < goal.count) {
        spend(markPrice(marksOf(camp), 1).cost, title);
        camp.craft.ranks.hai_luom++;
      }
      // Luyện 20 lính theo nhiệm vụ cũng tốn thức ăn và gỗ.
      if (id === "trained_20") spend(trainPrice(1, 20).cost, title);
      pay(camp, questReward(camp, id).bag, 1);
      if (id === "marks_6") break;
    }
    expect(marksOf(camp)).toBe(6);
  });
});

describe("nhiệm vụ làm thêm", () => {
  const SIDE = ["healed_1", "friends_1", "both_devices"];
  it("không cần thương binh để mở chương 3, chữa sau vẫn nhận được đúng quà", () => {
    const camp = newCamp(T0);
    camp.claimed = CHAPTERS.slice(0, 2).flatMap((c) => c.quests.filter((q) => !q.side).map((q) => q.id));
    expect(openChapters(camp)).toBe(3);
    expect(currentQuest(camp)).toBe(CHAPTERS[2]!.quests[0]);
    const heal = openQuest(camp, "healed_1")!;
    expect(questDone(camp, heal)).toBe(false);
    camp.stats.healed = 1;
    expect(questDone(camp, heal)).toBe(true);
    expect(questReward(camp, heal.id).minutes).toBeGreaterThan(0);
    camp.claimed.push(heal.id);
    expect(currentQuest(camp)).toBe(CHAPTERS[2]!.quests[0]);
  });

  it("chơi một mình trên một thiết bị vẫn đi hết các chương", () => {
    const camp = newCamp(T0);
    camp.claimed = QUESTS.filter((q) => !SIDE.includes(q.id)).slice(0, -1).map((q) => q.id);
    expect(openChapters(camp)).toBe(CHAPTERS.length);
    expect(currentQuest(camp)!.id).toBe(QUESTS.at(-1)!.id);
  });

  it("vẫn nhận được thưởng, và chỉ được nhắc khi đã hết việc chính", () => {
    const camp = newCamp(T0);
    expect(QUESTS.filter((q) => q.side).map((q) => q.id)).toEqual(SIDE);
    camp.claimed = QUESTS.filter((q) => !SIDE.includes(q.id)).map((q) => q.id);
    expect(currentQuest(camp)).toBeUndefined();
    camp.stats.friends = 1;
    expect(currentQuest(camp)!.id).toBe("friends_1");
    expect(questReward(camp, "both_devices").minutes).toBeGreaterThan(0);
  });
});

describe("Khai hoang", () => {
  it("mã không đụng nhiệm vụ chương, mốc tăng dần, mở ngay và nhận theo cỡ trại", () => {
    const all = HOMESTEAD.flatMap((l) => l.quests);
    expect(new Set([...all, ...QUESTS].map((q) => q.id)).size).toBe(all.length + QUESTS.length);
    for (const { quests } of HOMESTEAD) {
      const counts = quests.map((q) => ("count" in q.goal ? q.goal.count : 0));
      expect(counts).toEqual([...counts].sort((a, b) => a - b));
    }
    const camp = newCamp(T0);
    expect(homesteadReady(camp)).toBe(false);
    camp.stats.trained = 100;
    expect(homesteadReady(camp)).toBe(true);
    expect(openQuest(camp, "kh_trained_100")).toBeDefined();
    const small = questReward(camp, "kh_trained_100").bag.go!;
    camp.craft.ranks.hai_luom = 10;
    expect(questReward(camp, "kh_trained_100").bag.go!).toBeGreaterThan(small);
    camp.claimed.push("kh_trained_100");
    expect(nextStep(camp, HOMESTEAD[1]!)!.id).toBe("kh_trained_300");
  });
});

describe("chỉnh chỉ số trận", () => {
  it("số mặc định: trận đủ lâu để xem, đánh thành giữ nguyên", () => {
    expect(battleSeconds("field", 4)).toBe(6);
    expect(battleSeconds("siege", 10)).toBe(25);
    expect(battleSeconds("beast", 1, 1)).toBe(6);
    expect(battleSeconds("beast", 10, 15)).toBeCloseTo(7.5);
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

describe("hàng rào trại", () => {
  it("chạy vòng ngoài nên không chiếm ô nào trong khu đất", () => {
    const camp = newCamp(T0);
    camp.buildings.tuong.level = 1;
    const { x, y } = camp.buildings.tuong;
    expect(canPlace(camp, "ruong", x, y)).toBe(true);
  });
});
