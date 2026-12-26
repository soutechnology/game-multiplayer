import { describe, expect, it } from "vitest";
import {
  BRANCH, BRANCHES, GENERAL, GENERALS, REGIONAL, REGIONALS, REGIONS, REGION, SHARDS, NAVY, SHIP, SHIPS, SHIP_ROLES, SITES, TROOPS, Tile, DEFAULT_TUNING, bondOf, branchesOf, cargoRoom, seenSoldiers, shoreFleet, shoreReach, breachSeconds, expToNext, fight, freshLeader, giveExp, groundAt, groundFactor, leadBonus, leadSide, learnPrice, newCamp, orderPower, raiseSkill, razeCamp, readTuning, regionAt, regionalBlocked, rewardWin, settle, skillBlocked, soldiersTotal, squadProblem, trainPrice, unlockBlocked, unlockCost, unlockLeader, canPay, materialsHeld, pay, regionMaterial, takeMaterials, troopMaterial,
  type General, type LeadSide, type Troops,
} from "../src/index.ts";

const HOUR = 3_600_000;
const T0 = 1_800_000_000_000;
const lead = (id: General, level = 5, beat = 1): LeadSide => ({ chief: { id, skills: [level, 1, 1, 1], ground: null }, beat });
const army = (troops: Troops, by?: LeadSide) => ({ troops, ...(by && { lead: by }) });

describe("quân vùng", () => {
  it("mỗi quân vùng mượn vai của một binh chủng chung: khắc đúng những gì vai đó khắc", () => {
    expect(new Set(TROOPS).size).toBe(BRANCHES.length + REGIONALS.length + SHIPS.length);
    for (const r of REGIONALS) {
      expect(BRANCH[r].role).toBe(REGIONAL[r].role);
      expect(BRANCH[r].beats).toEqual(BRANCH[REGIONAL[r].role].beats);
    }
    // Vách Đá khắc được Leo Tán y như khắc Cung Búp.
    const prey = BRANCH.vach_da.beats[0]!;
    const twin = REGIONALS.find((r) => REGIONAL[r].role === prey);
    const own = fight(army({ "vach_da:1": 1_000 }), army({ [`${prey}:1`]: 1_000 }), undefined);
    if (twin) expect(fight(army({ "vach_da:1": 1_000 }), army({ [`${twin}:1`]: 1_000 }), undefined).beats).toBe(own.beats);
  });

  it("đánh trên đất của mình thì mạnh hơn, ở đất khác thì yếu đi, không rõ đất thì như quân chung", () => {
    for (const r of REGIONALS) {
      const { role, land, spring } = REGIONAL[r];
      if (spring === 0) continue;
      expect(groundFactor(r, land)).toBeCloseTo(groundFactor(role, land) + 0.05);
      const other = land === "cat" ? "rung" : "cat";
      expect(groundFactor(r, other)).toBeCloseTo(groundFactor(role, other) - 0.05);
      expect(groundFactor(r, undefined)).toBeCloseTo(groundFactor(role, undefined));
      expect(fight(army({ [`${r}:1`]: 1_000 }), army({ [`${role}:1`]: 1_000 }), land).left).toBeGreaterThan(fight(army({ [`${role}:1`]: 1_000 }), army({ [`${role}:1`]: 1_000 }), land).left);
    }
  });

  it("Gọi Triều giữ quân tới khi còn 45%, nhưng một nhúm nhỏ thì không đủ tiếng tù và", () => {
    // Số quân thấp nhất mà đạo này còn đánh tiếp sang nhịp sau, thử với nhiều cỡ địch khác nhau.
    const lowest = (goi: number) => Math.min(...Array.from({ length: 60 }, (_, i) =>
      fight(army({ "cung_bup:1": 700 + i * 20 }), army({ "vach_da:1": 1_000 - goi, "goi_trieu:1": goi }), undefined).history.slice(0, -1).map(([, left]) => left)).flat());
    expect(lowest(50)).toBeGreaterThan(500);
    expect(lowest(300)).toBeLessThanOrEqual(500);
    expect(lowest(300)).toBeGreaterThan(450);
  });

  it("mỗi đạo chỉ mang một loại quân vùng, và thuyền không đi chung với quân bộ", () => {
    expect(squadProblem({ "vach_da:1": 5, "leo_tan:1": 5, "leo_tan:2": 5 })).toBeNull();
    expect(squadProblem({ "vui_cat:1": 5, "leo_tan:1": 5 })).toMatch(/một loại quân vùng/);
    expect(squadProblem({ "be_lao:1": 5, "leo_tan:1": 5 })).toMatch(/hai đạo riêng/);
    expect(squadProblem({ "be_lao:1": 5, "be_huc:1": 5, "thuyen_khoet:1": 5 })).toBeNull();
    expect(squadProblem({ "vach_da:1": 1, "sao_vot:1": 1, "loi_bun:1": 1, "bay_ho:1": 1 })).toMatch(/tối đa/);
  });

  it("học được khi trại ở đủ ba ngày trong vùng, hoặc liên minh có cờ ở vùng đó", () => {
    const camp = newCamp(T0, "moc_khe");
    const rules = { now: T0 + 73 * HOUR, pace: 1, opensAt: 0, flags: [] };
    expect(regionalBlocked(camp, "leo_tan", rules)).toMatch(/dựng Bãi Tập Ném/);
    camp.buildings.trai_cung.level = 1;
    camp.buildings.trai_bo.level = 1;
    expect(regionalBlocked(camp, "leo_tan", rules)).toMatch(/Bậc Trại 14/);
    camp.craft.ranks.hai_luom = 14;
    expect(regionalBlocked(camp, "leo_tan", rules)).toBeNull();
    expect(regionalBlocked(camp, "leo_tan", { ...rules, now: T0 + 71 * HOUR })).toMatch(/đủ 3 ngày/);
    expect(regionalBlocked(camp, "leo_tan", { ...rules, now: T0 + 8 * HOUR, pace: 10 })).toBeNull();
    expect(regionalBlocked(camp, "leo_tan", { ...rules, opensAt: rules.now + 1 })).toMatch(/chưa tới ngày/);
    expect(regionalBlocked(camp, "vo_oc", rules)).toMatch(/san hô/);
    expect(regionalBlocked(camp, "vo_oc", { ...rules, flags: ["rung_san_ho"] })).toBeNull();
  });

  it("trại ở vùng nào thì mỗi ngày có 20 vật liệu của vùng đó, dùng để luyện và học", () => {
    const camp = newCamp(T0, "moc_khe");
    settle(camp, T0 + 24 * HOUR, true);
    expect(camp.lore.materials).toEqual({ nhua_cay: expect.closeTo(20, 5) });
    // Hai vùng rừng chung một thứ nhựa cây.
    expect(regionMaterial("suong_lam")).toBe("nhua_cay");
    pay(camp, { nhua_cay: 30, go: 5 }, 1);
    expect(materialsHeld(camp, "leo_tan")).toBe(50);
    expect(canPay(camp, { nhua_cay: 51 })).toBe(false);
    expect(takeMaterials(camp, "leo_tan", 35)).toEqual({ nhua_cay: 35 });
    expect(materialsHeld(camp, "leo_tan")).toBe(15);
    expect(learnPrice(2, 100).seconds).toBeCloseTo(trainPrice(2, 100).seconds * 0.3);
  });

  it("vùng nào ngoài Rốn Nước cũng có vật liệu, và quân vùng nào cũng có vật liệu để luyện", () => {
    expect(REGIONS.filter((r) => !regionMaterial(r))).toEqual(["ron_nuoc"]);
    for (const r of REGIONALS) expect(REGIONS.some((v) => regionMaterial(v) === troopMaterial(r)), r).toBe(true);
    expect(troopMaterial("goi_trieu")).toBe("san_ho_nhon");
  });

  it("mỏ thường mỗi vùng chia đủ một trăm phần, loại nào cũng có", () => {
    for (const r of REGIONS) {
      expect(REGION[r].mix.reduce((a: number, b) => a + b, 0), r).toBe(100);
      expect(Math.min(...REGION[r].mix), r).toBeGreaterThanOrEqual(6);
    }
  });

  it("đang học mà mất trại thì lính trở lại như cũ, không ai mất", () => {
    const camp = newCamp(T0);
    camp.troops = {};
    camp.jobs.push({ id: "x", kind: "learn", barracks: "trai_cung", branch: "leo_tan", tier: 1, count: 40, from: { "cung_bup:1": 40 }, materials: {}, startAt: T0, endAt: T0 + HOUR, paid: {} });
    expect(soldiersTotal(camp)).toBe(40);
    razeCamp(camp, T0, 1);
    expect(camp.troops).toEqual({ "cung_bup:1": 40 });
  });
});

describe("vùng đất", () => {
  it("cả bản đồ chia thành 21 vùng, vùng nào cũng có chỗ", () => {
    const seen = new Set<string>();
    for (let r = 5; r < 680; r += 15) for (let a = 0; a < 720; a++) seen.add(regionAt(Math.cos((a * Math.PI) / 360) * r, Math.sin((a * Math.PI) / 360) * r));
    expect(seen.size).toBe(REGIONS.length);
    expect(REGIONS).toHaveLength(21);
  });

  it("đất trơ ở vùng giữa đánh theo loại đất của vùng, còn rừng và đá vẫn là rừng và đá", () => {
    expect(groundAt(Tile.Drained, 0, -230)).toBe(REGION[regionAt(0, -230)].land);
    expect(groundAt(Tile.Forest, 0, -230)).toBe("rung");
    expect(groundAt(Tile.Basin, 10, 10)).toBe("ron");
    expect(groundAt(Tile.Water, 0, 150)).toBeUndefined();
    expect(groundAt(Tile.Sand, 0, SITES.homeRadius + 40)).toBe("cat");
  });
});

describe("thuyền", () => {
  const only = (troop: string, count = 1_000) => army({ [`${troop}:1`]: count });

  it("mười hai loại chia đều ba vai, vai khắc luôn thắng khi ngang số", () => {
    for (const role of SHIP_ROLES) expect(SHIPS.filter((s) => SHIP[s].role === role)).toHaveLength(4);
    for (const a of SHIPS) for (const b of SHIPS.filter((s) => SHIP[a].beats.includes(SHIP[s].role))) {
      expect(fight(only(a), only(b), undefined).won, `${a} đánh ${b}`).toBe(true);
      expect(fight(only(b), only(a), undefined).won, `${b} đánh ${a}`).toBe(false);
    }
  });

  it("Thợ Lặn bỏ qua giáp ở nhịp đầu, Thuyền Mai chịu đòn nhẹ hơn ở nhịp đầu", () => {
    const drop = (r: ReturnType<typeof fight>, beat: number) => (beat ? r.history[beat - 1]![1] : 1_000) - r.history[beat]![1];
    const divers = fight(only("tho_lan"), only("thuyen_mai"), undefined);
    // Đòn thường còn bị giáp chặn nên nhịp hai yếu hơn hẳn phần quân đã gục.
    expect(drop(divers, 1) / drop(divers, 0)).toBeLessThan((divers.history[0]![0] / 1_000) * 1.05);
    const plain = fight(only("be_huc"), only("thuyen_mai"), undefined);
    expect(drop(plain, 1) / drop(plain, 0)).toBeGreaterThan((plain.history[0]![0] / 1_000));
  });

  it("Bè Móc giữ địch lại trong hai nhịp đầu dù đã vỡ trận", () => {
    const plain = fight(only("be_huc", 6_000), only("thuyen_khoet"), undefined);
    const hooked = fight(army({ "be_huc:1": 5_000, "be_moc:1": 1_000 }), only("thuyen_khoet"), undefined);
    expect(plain.beats).toBe(1);
    expect(hooked.beats).toBe(2);
    expect(hooked.won).toBe(true);
  });

  it("chỉ Bè Lao và Bè Đá ném được vào bờ, Bè Đá ném xa hơn", () => {
    const fleet = { "be_lao:1": 10, "be_da:1": 10, "be_cung:1": 10, "be_huc:1": 10 };
    expect(shoreFleet(fleet, 3)).toEqual({ "be_lao:1": 10, "be_da:1": 10 });
    expect(shoreFleet(fleet, 5)).toEqual({ "be_da:1": 10 });
    expect(shoreReach(fleet)).toBe(NAVY.farReach);
    expect(shoreReach({ "be_cung:1": 10 })).toBeLessThan(0);
  });

  it("thuyền lớn mở dần theo Bậc Trại và tốn vật liệu như quân vùng", () => {
    const camp = newCamp(T0, "moc_khe");
    expect(branchesOf("ben").map((b) => b.marks)).toEqual([14, 14, 14, 18, 18, 18, 24, 24, 24, 30, 30, 30]);
    camp.lore.materials = { xuong_ca: 7 };
    expect(materialsHeld(camp, "be_moc")).toBe(7);
    expect(takeMaterials(camp, "thuyen_mai", 5)).toEqual({ xuong_ca: 5 });
    expect(materialsHeld(camp, "be_lua")).toBe(0);
    for (const s of SHIPS) expect(troopMaterial(s) !== null, s).toBe(SHIP[s].needs !== null);
  });
});

describe("tướng trong trận", () => {
  const same = { "vach_da:1": 1_000, "cung_bup:1": 1_000 };
  const base = fight(army(same), army(same), "dong_co");

  it("lệnh nào đánh theo nhịp cũng có lợi cho bên có tướng, và chỉ từ nhịp ra lệnh", () => {
    const riders = { "cuoi_gio:1": 1_000, "vach_da:1": 1_000 };
    for (const g of GENERALS.filter((g) => GENERAL[g].beats > 0 && g !== "vong_trieu" && g !== "trinh_bach_lang" && g !== "bui_cu_moc")) {
      const plain = fight(army(riders), army(riders), "dong_co");
      const helped = fight(army(riders, lead(g)), army(riders), "dong_co");
      const [mine, theirs] = helped.history[0]!;
      expect(mine - theirs, g).toBeGreaterThan(plain.history[0]![0] - plain.history[0]![1]);
      expect(helped.orders).toEqual([{ side: 0, general: g, beat: 1 }]);
      const late = fight(army(riders, lead(g, 5, 3)), army(riders), "dong_co");
      // Chưa ra lệnh thì chỉ có các kỹ năng luôn bật, như khi lệnh để tới nhịp cuối.
      expect(late.history.slice(0, 2), g).toEqual(fight(army(riders, lead(g, 5, 99)), army(riders), "dong_co").history.slice(0, 2));
    }
  });

  it("hai bên nhìn cùng một trận thì ra cùng một kết quả", () => {
    const a = army(same, lead("kieu_thanh_moc"));
    const b = army({ "lao_day:1": 1_900 }, lead("do_thach_kien", 3, 2));
    const seen = fight(a, b, "rung");
    const other = fight(b, a, "rung");
    expect(other.history).toEqual(seen.history.map(([x, y]) => [y, x]));
  });

  it("Thả Neo giữ địch lại đánh tiếp dù đã vỡ trận", () => {
    const strong = { "cung_bup:2": 3_000 };
    const plain = fight(army(strong), army({ "loi_bun:1": 1_000 }), undefined);
    const anchored = fight(army(strong, lead("trinh_bach_lang")), army({ "loi_bun:1": 1_000 }), undefined);
    expect(plain.beats).toBeLessThan(3);
    expect(anchored.enemyLeft).toBeLessThan(plain.enemyLeft);
    expect(anchored.won).toBe(true);
  });

  it("Đèn Về cứu bớt lính gục, Bầu Lửa phá rào nhanh hơn", () => {
    const count = (t: Troops) => Object.values(t).reduce((a, b) => a + b, 0);
    expect(count(fight(army(same, lead("le_hai_trieu")), army(same), "dong_co").fallen)).toBeLessThan(count(base.fallen));
    expect(breachSeconds({ "vach_da:1": 500 }, 2_000, 1, lead("sa_nhuoc_lan"))).toBeCloseTo(breachSeconds({ "vach_da:1": 500 }, 2_000, 1) / 1.3);
  });

  it("kỹ năng cấp 1 mạnh bằng một nửa cấp 5, và ba kỹ năng còn lại không vượt trần", () => {
    expect(orderPower(lead("kieu_thanh_moc", 1))).toBeCloseTo(0.1);
    expect(orderPower(lead("kieu_thanh_moc", 5))).toBeCloseTo(0.2);
    const full: LeadSide = { chief: { id: "kieu_thanh_moc", skills: [5, 5, 5, 5], ground: "rung" }, deputy: { id: "kieu_thanh_moc", skills: [5, 5, 5, 5] }, beat: 1 };
    expect(leadBonus(full, "cung_bup", "rung")).toBeCloseTo(0.2);
    // Loại khác cùng quân bộ được 4%, phó tướng góp thêm một nửa phần của mình. Thuyền thì không được gì.
    expect(leadBonus(full, "vach_da", "rung")).toBeCloseTo(0.05 + 0.04 + 0.02);
    expect(leadBonus(full, "vach_da", "cat")).toBeCloseTo(0.06);
    expect(leadBonus(full, "be_lao", "cat")).toBe(0);
    const greedy = structuredClone(DEFAULT_TUNING);
    greedy.lead.own = 1;
    expect(leadBonus(full, "cung_bup", "rung", greedy)).toBeCloseTo(greedy.lead.cap);
  });
});

describe("tướng hợp quân", () => {
  it("quân ruột từ nửa đạo thì hợp, khác quân chủng thì lệnh chỉ còn một nửa", () => {
    expect(bondOf("kieu_thanh_moc", { "leo_tan:1": 50, "vach_da:1": 50 })).toBe("ruot");
    expect(bondOf("kieu_thanh_moc", { "cung_bup:1": 49, "vach_da:1": 51 })).toBe("cung");
    expect(bondOf("kieu_thanh_moc", { "be_lao:1": 50 })).toBe("khac");
    expect(bondOf("dang_yen_ba", { "tho_lan:1": 50, "be_huc:1": 50 })).toBe("ruot");
    expect(bondOf("dang_yen_ba", { "vach_da:1": 50 })).toBe("khac");
    // Trình Bạch Lãng giỏi cả Lao Dây trên bộ lẫn thuyền ném. Vọng Triều dẫn đâu cũng được.
    expect(bondOf("trinh_bach_lang", { "lao_day:1": 50 })).toBe("ruot");
    expect(bondOf("trinh_bach_lang", { "be_da:1": 50 })).toBe("ruot");
    expect(bondOf("trinh_bach_lang", { "be_huc:1": 50 })).toBe("cung");
    expect(bondOf("vong_trieu", { "be_huc:1": 50 })).toBe("cung");
    const at = (bond: LeadSide["bond"]) => orderPower({ ...lead("kieu_thanh_moc"), bond });
    expect([at("ruot"), at("cung"), at("khac")].map((n) => Math.round(n * 1_000))).toEqual([250, 200, 100]);
    expect(orderPower({ ...lead("cat_tham"), bond: "ruot" })).toBe(1);
  });

  it("tướng thủy ra lệnh trên nước: bỏ qua giáp, hoặc làm thuyền nhanh của địch yếu đi", () => {
    const fleet = { "thuyen_khoet:1": 1_000, "be_huc:1": 1_000 };
    const plain = fight(army(fleet), army(fleet), undefined).history[0]!;
    expect(fight(army(fleet, lead("dang_yen_ba")), army(fleet), undefined).history[0]![1]).toBeLessThan(plain[1]);
    expect(fight(army(fleet, lead("bui_cu_moc")), army(fleet), undefined).history[0]![0]).toBeGreaterThan(plain[0]);
  });

  it("tài cặp ruột chỉ có khi quân ruột chiếm nửa đạo", () => {
    const foe = army({ "vach_da:1": 1_000 });
    const first = (id: General, troops: Troops) => fight(army(troops, lead(id, 5, 9)), foe, undefined).history[0]!;
    const crabs = { "cuoi_mai:1": 1_000 };
    // Lệnh để tới nhịp 9 nên nhịp đầu chỉ khác nhau ở tài cặp ruột và sở trường.
    const hit = (id: General, troops: Troops) => 1_000 - first(id, troops)[1];
    expect(hit("quach_mai", crabs) / hit("cat_tham", crabs)).toBeGreaterThan(1.09);
    expect(1_000 - first("lam_truc_vi", { "sao_vot:1": 1_000 })[0]).toBeLessThan((1_000 - first("cat_tham", { "sao_vot:1": 1_000 })[0]) * 0.92);
    expect(cargoRoom({ "be_huc:1": 10 }, { chief: "bui_cu_moc", beat: 1 })).toBe(50);
    expect(cargoRoom({ "be_huc:1": 4, "be_lao:1": 6 }, { chief: "bui_cu_moc", beat: 1 })).toBe(22);
    expect(seenSoldiers({ "bay_ho:1": 100 }, { chief: "cat_tham", beat: 1 })).toBe(75);
    expect(seenSoldiers({ "vach_da:1": 100 }, { chief: "cat_tham", beat: 1 })).toBe(100);
  });
});

describe("chiêu mộ và rèn tướng", () => {
  it("thắng thú thì có kinh nghiệm và mảnh, trận đầu ngày được nhiều hơn", () => {
    const camp = newCamp(T0, "moc_khe", "kieu_thanh_moc");
    expect(rewardWin(camp, { chief: "kieu_thanh_moc", beat: 1 }, T0, 1)).toEqual({ su_thi: SHARDS.daily.su_thi, huyen_thoai: SHARDS.daily.huyen_thoai });
    expect(rewardWin(camp, undefined, T0 + 1, 1)).toEqual({ su_thi: 0, huyen_thoai: 0 });
    expect(camp.leaders.owned.kieu_thanh_moc!.exp).toBe(60);
    for (let i = 3; i < 8; i++) rewardWin(camp, undefined, T0 + i, 1);
    expect(rewardWin(camp, undefined, T0 + 8, 1).su_thi).toBe(1);
  });

  it("cấp tướng không vượt Bậc Trại", () => {
    const camp = newCamp(T0, "moc_khe", "ma_phi_van");
    camp.craft.ranks.do_duong = 2;
    giveExp(camp, "ma_phi_van", 1e9);
    const own = camp.leaders.owned.ma_phi_van!;
    expect(own.level).toBe(2);
    expect(own.exp).toBeLessThan(expToNext(2));
  });

  it("cần Đá Khắc Tên và đủ mảnh mới chiêu mộ, đủ cấp tướng mới rèn. Vọng Triều chỉ có qua sự kiện", () => {
    const camp = newCamp(T0, "moc_khe", "kieu_thanh_moc");
    camp.leaders.shards = { su_thi: 1_000, huyen_thoai: 45 };
    expect(unlockBlocked(camp, "cat_tham")).toMatch(/Đá Khắc Tên/);
    camp.buildings.dai_tuong.level = 1;
    expect(unlockBlocked(camp, "vong_trieu")).toMatch(/sự kiện/);
    expect(unlockBlocked(camp, "kieu_thanh_moc")).toMatch(/đã ở/);
    expect(unlockBlocked(camp, "cat_tham")).toBeNull();
    expect([unlockCost("cat_tham"), unlockCost("ma_phi_van")]).toEqual([40, 20]);
    unlockLeader(camp, "cat_tham");
    expect(camp.leaders.shards.huyen_thoai).toBe(5);
    expect(skillBlocked(camp, "cat_tham", 0)).toMatch(/cấp 10/);
    camp.leaders.owned.cat_tham!.level = 10;
    expect(skillBlocked(camp, "cat_tham", 0)).toBeNull();
    raiseSkill(camp, "cat_tham", 0);
    expect(camp.leaders).toMatchObject({ shards: { huyen_thoai: 0 }, owned: { cat_tham: { skills: [2, 1, 1, 1] } } });
    expect(leadSide(camp, { chief: "cat_tham", beat: 4 })).toMatchObject({ chief: { id: "cat_tham", skills: [2, 1, 1, 1] }, beat: 4 });
    expect(freshLeader().skills).toEqual([1, 1, 1, 1]);
  });

  it("bản chỉ số lưu từ trước khi có thuyền và tướng vẫn đọc được, phần thiếu lấy số mặc định", () => {
    const { branch, beast, tier, time } = DEFAULT_TUNING;
    const old = { branch: Object.fromEntries(BRANCHES.map((b) => [b, branch[b]])), beast, tier, time };
    expect(readTuning(old)).toEqual(DEFAULT_TUNING);
  });
});
