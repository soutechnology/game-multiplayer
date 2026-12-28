import { randomUUID } from "node:crypto";
import { beforeEach, describe, expect, it } from "vitest";
import { base32, codeAt, matchStep, stepAt } from "../src/totp.ts";
import { DEFAULT_TUNING, fight, tuning, type ServerMessage } from "@game/shared";
import { app, crowd, Device, newAdmin, reboot, register, sql } from "./device.ts";


const call = (method: "GET" | "POST", url: string, token?: string, payload?: object) =>
  app.admin.inject({ method, url, ...(payload && { payload }), ...(token && { headers: { authorization: `Bearer ${token}` } }) });
async function signIn(): Promise<string> {
  const { name, password, secret } = await newAdmin();
  const response = await call("POST", "/login", undefined, { name, password, code: codeAt(secret, stepAt(Date.now())) });
  expect(response.statusCode, response.body).toBe(200);
  return response.json().token;
}
const gift = (over: object = {}) => ({ id: randomUUID(), bag: { luong: 5_000, da: 200 }, minutes: 60, note: "Cảm ơn bạn!", reason: "Đăng video", ...over });

beforeEach(async () => { await sql.query("truncate admins, gifts cascade"); });

describe("mã 6 số", () => {
  it("khớp bộ số mẫu của RFC 6238", () => {
    const secret = Buffer.from("12345678901234567890");
    expect(codeAt(secret, stepAt(59_000))).toBe("287082");
    expect(codeAt(secret, stepAt(1_111_111_109_000))).toBe("081804");
    expect(codeAt(secret, stepAt(20_000_000_000_000))).toBe("353130");
    expect(base32(secret)).toBe("GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ");
    expect(matchStep(secret, "287082", 59_000 + 30_000)).toBe(1);
    expect(matchStep(secret, "287082", 59_000 + 90_000)).toBeNull();
  });
});

describe("đăng nhập quản trị", () => {
  it("cần đúng cả mật khẩu lẫn mã, và mỗi mã chỉ dùng một lần", async () => {
    const { name, password, secret } = await newAdmin();
    const code = codeAt(secret, stepAt(Date.now()));
    const wrong = code === "000000" ? "000001" : "000000";
    expect((await call("POST", "/login", undefined, { name, password: "sai", code })).statusCode).toBe(401);
    expect((await call("POST", "/login", undefined, { name, password, code: wrong })).statusCode).toBe(401);
    expect((await call("POST", "/login", undefined, { name, password })).statusCode).toBe(401);
    expect((await call("POST", "/login", undefined, { name, password, code })).statusCode).toBe(200);
    expect((await call("POST", "/login", undefined, { name, password, code })).statusCode).toBe(401);
  });

  it("thử quá nhiều lần thì bị chặn", async () => {
    const codes = [];
    for (let i = 0; i < 11; i++) codes.push((await call("POST", "/login", undefined, { name: "x" })).statusCode);
    expect(codes.at(-1)).toBe(429);
  });

  it("người chơi không vào được cổng quản trị, và cổng game không có đường quản trị", async () => {
    const player = await register("Tò Mò");
    for (const token of [undefined, player, "gia-mao"]) {
      for (const url of ["/players", "/gifts", "/me", `/players/${randomUUID()}`]) expect((await call("GET", url, token)).statusCode, url).toBe(401);
      expect((await call("POST", `/players/${randomUUID()}/gifts`, token, gift())).statusCode).toBe(401);
    }
    const admin = await signIn();
    expect((await app.inject({ method: "GET", url: "/players", headers: { authorization: `Bearer ${admin}` } })).statusCode).toBe(404);
  });

  it("đăng xuất hoặc cấp lại mật khẩu thì phiên cũ hết hiệu lực", async () => {
    const first = await signIn();
    expect((await call("GET", "/me", first)).json()).toEqual({ name: "chu-game" });
    const second = await signIn();
    expect((await call("GET", "/me", first)).statusCode).toBe(401);
    expect((await call("POST", "/logout", second)).statusCode).toBe(204);
    expect((await call("GET", "/me", second)).statusCode).toBe(401);
  });
});

describe("tổng quan và danh sách", () => {
  it("lọc được người đang chơi và người đang bị phạt", async () => {
    const admin = await signIn();
    const device = await Device.join(await register("Đang Vào"));
    await register("Đang Vắng");
    const list = async (query: string) => (await call("GET", `/players?${query}`, admin)).json();
    expect(await list("")).toMatchObject({ found: 2, total: 2, online: 1 });
    expect(await list("loc=dang_choi")).toMatchObject({ found: 1, total: 2, players: [{ name: "Đang Vào" }] });
    expect(await list("loc=bi_phat")).toMatchObject({ found: 0, players: [] });
    const { id } = (await list("q=vang")).players[0];
    expect((await call("POST", `/players/${id}/acts`, admin, { act: "cam_chat", days: 1, reason: "Nói tục" })).statusCode).toBe(200);
    expect(await list("loc=bi_phat")).toMatchObject({ found: 1, players: [{ name: "Đang Vắng", muted: true }] });
    expect((await call("GET", "/players?loc=la", admin)).statusCode).toBe(400);
  });

  it("lịch mùa theo đúng cấu hình đang dùng", async () => {
    const admin = await signIn();
    const plan = async () => (await call("GET", "/lich", admin)).json();
    const set = async (key: "ngay_mo_vung" | "trum", value: unknown) => {
      const { live } = (await call("GET", "/settings", admin)).json();
      expect((await call("POST", "/settings", admin, { key, base: live[key].version, value, note: "" })).statusCode).toBe(200);
      return live[key].value;
    };
    const before = await plan();
    expect(before).toMatchObject({ day: 1, week: 1 });
    expect(before.weeks).toHaveLength(10);
    expect(before.weeks[1].boss).toBe("tuong_canh_nut");
    const rings = await set("ngay_mo_vung", { bien_vien: 3, day_can: 29, ron_nuoc: 50 });
    const boss = await set("trum", { bat: false, gio: [20], mau: 1 });
    const after = await plan();
    expect(after.weeks.every((w: { boss: unknown }) => w.boss === null)).toBe(true);
    expect(after.weeks.flatMap((w: { opens: string[] }) => w.opens)).toEqual(["Biên viễn", "Đáy cạn", "Rốn Nước"]);
    expect(after.upcoming.map((u: { name: string }) => u.name)).toContain("Mở Biên viễn");
    expect(after.upcoming.map((u: { at: number }) => u.at)).toEqual(after.upcoming.map((u: { at: number }) => u.at).toSorted((a: number, b: number) => a - b));
    await set("ngay_mo_vung", rings);
    await set("trum", boss);
  });
});

describe("tặng quà", () => {
  it("cộng ngay cho người đang chơi, báo trong game và ghi nhật ký", async () => {
    const admin = await signIn();
    const device = await Device.join(await register("Đặng Quảng Cáo"));
    const { resources, speedupMinutes } = device.camp;
    const list = (await call("GET", "/players?q=dang%20quang", admin)).json();
    expect(list).toMatchObject({ total: 1, online: 1, players: [{ name: "Đặng Quảng Cáo", online: true, marks: 0 }] });
    const { id } = list.players[0];

    expect((await call("POST", `/players/${id}/gifts`, admin, gift())).statusCode).toBe(200);
    await device.until(() => device.all("report").length === 1 && device.camp.speedupMinutes === speedupMinutes + 60);
    expect(device.all("report")[0]!.report).toMatchObject({ kind: "gift", bag: { luong: 5_000, da: 200 }, minutes: 60, note: "Cảm ơn bạn!" });
    expect(JSON.stringify(device.log)).not.toContain("Đăng video");
    expect(device.camp.resources.da - resources.da).toBeCloseTo(200, 0);
    expect(device.camp.resources.luong - resources.luong).toBeGreaterThan(4_990);

    expect((await call("GET", "/gifts", admin)).json()).toMatchObject([{ admin: "chu-game", playerId: id, player: "Đặng Quảng Cáo", minutes: 60, reason: "Đăng video" }]);
    expect((await call("GET", `/players/${id}`, admin)).json()).toMatchObject({ minutes: speedupMinutes + 60, gifts: [{ reason: "Đăng video" }] });
  });

  it("gửi trùng chỉ cộng một lần, kể cả khi gửi cùng lúc; cùng mã mà khác số thì từ chối", async () => {
    const admin = await signIn();
    await register("Bấm Đúp");
    const { id } = (await call("GET", "/players", admin)).json().players[0];
    const before = (await call("GET", `/players/${id}`, admin)).json().minutes;
    const one = gift();
    const answers = await Promise.all([1, 2, 3].map(() => call("POST", `/players/${id}/gifts`, admin, one)));
    expect(answers.map((a) => a.statusCode)).toEqual([200, 200, 200]);
    expect((await call("POST", `/players/${id}/gifts`, admin, { ...one, minutes: 61 })).statusCode).toBe(409);
    const after = (await call("GET", `/players/${id}`, admin)).json();
    expect(after.minutes).toBe(before + 60);
    expect(after.gifts).toHaveLength(1);
  });

  it("người vắng mặt vẫn nhận, và quà còn nguyên sau khi máy chủ khởi động lại", async () => {
    const admin = await signIn();
    const token = await register("Đi Vắng");
    const { id } = (await call("GET", "/players", admin)).json().players[0];
    expect((await call("POST", `/players/${id}/gifts`, admin, gift({ note: "" }))).statusCode).toBe(200);
    await reboot(async () => {});
    const device = await Device.join(token);
    expect(device.all("welcome")[0]!.reports).toMatchObject([{ kind: "gift", minutes: 60, note: expect.stringContaining("Quà từ ban quản trị") }]);
    expect(device.camp.resources.luong).toBeGreaterThan(5_000);
  });

  it("từ chối số âm, số lẻ, số quá lớn, quà rỗng, thiếu lý do và người không có thật", async () => {
    const admin = await signIn();
    await register("Người Thử");
    const { id } = (await call("GET", "/players", admin)).json().players[0];
    for (const bad of [{ bag: { luong: -5 } }, { bag: { luong: 1.5 } }, { bag: { luong: 10_000_001 } }, { bag: { vang: 5 } }, { minutes: -1 }, { bag: {}, minutes: 0 }, { reason: " " }]) {
      expect((await call("POST", `/players/${id}/gifts`, admin, gift(bad))).statusCode, JSON.stringify(bad)).toBe(400);
    }
    expect((await call("POST", `/players/${randomUUID()}/gifts`, admin, gift())).statusCode).toBe(409);
    expect((await call("GET", "/gifts", admin)).json()).toEqual([]);
  });

  it("xóa tài khoản người chơi thì dòng nhật ký vẫn còn", async () => {
    const admin = await signIn();
    await register("Sắp Xóa");
    const { id } = (await call("GET", "/players", admin)).json().players[0];
    await call("POST", `/players/${id}/gifts`, admin, gift());
    await reboot(() => sql.query("delete from accounts where id = $1", [id]));
    expect((await call("GET", "/gifts", admin)).json()).toMatchObject([{ playerId: null, player: "Sắp Xóa" }]);
  });
});

describe("chỉ số trận", () => {
  const stronger = (attack: number) => { const t = structuredClone(DEFAULT_TUNING); t.branch.vach_da.attack = attack; return t; };
  const sent = (device: Device) => device.log.filter((m): m is Extract<ServerMessage, { t: "tuning" }> => m.t === "tuning").map((m) => m.tuning.branch.vach_da.attack);

  it("áp dụng thì trận và người đang chơi dùng số mới ngay, khởi động lại vẫn còn", async () => {
    const admin = await signIn();
    const token = await register("Đang Chơi");
    const device = await Device.join(token);
    expect(device.all("welcome")[0]!.tuning).toEqual(DEFAULT_TUNING);
    const battle = () => fight({ troops: { "vach_da:1": 100 } }, { troops: { "sao_vot:1": 100 } }, undefined);
    const before = battle();

    expect((await call("POST", "/tuning", admin, { base: 0, tuning: stronger(200), note: "Mạnh lên" })).json()).toEqual({ version: 1 });
    await device.until(() => sent(device).length === 1);
    expect(sent(device)).toEqual([200]);
    expect(battle().beats).toBeLessThan(before.beats);

    await reboot(async () => {});
    expect((await Device.join(token)).all("welcome")[0]!.tuning.branch.vach_da.attack).toBe(200);
    expect((await call("GET", "/tuning", admin)).json()).toMatchObject({ live: 1, versions: [{ version: 1, note: "Mạnh lên", admin: "chu-game" }, { version: 0 }] });
  });

  it("hai người cùng sửa thì chỉ một người áp dụng được, và quay lại bản cũ được", async () => {
    const admin = await signIn();
    const answers = await Promise.all([200, 300].map((n) => call("POST", "/tuning", admin, { base: 0, tuning: stronger(n), note: "" })));
    expect(answers.map((a) => a.statusCode).sort()).toEqual([200, 409]);
    expect(tuning().branch.vach_da.attack).toBe(answers[0]!.statusCode === 200 ? 200 : 300);
    expect((await call("POST", "/tuning", admin, { base: 1, tuning: DEFAULT_TUNING, note: "Quay lại" })).statusCode).toBe(200);
    expect(tuning()).toEqual(DEFAULT_TUNING);
  });

  it("từ chối số vô lý và người không có quyền", async () => {
    const admin = await signIn();
    const broken = structuredClone(DEFAULT_TUNING);
    broken.time.field.min = 100;
    const { cung_bup: _, ...missing } = DEFAULT_TUNING.branch;
    for (const bad of [stronger(0), stronger(NaN), broken, { ...DEFAULT_TUNING, branch: missing }]) {
      expect((await call("POST", "/tuning", admin, { base: 0, tuning: bad, note: "" })).statusCode).toBe(400);
    }
    expect((await call("POST", "/tuning", undefined, { base: 0, tuning: stronger(5), note: "" })).statusCode).toBe(401);
    expect(tuning()).toEqual(DEFAULT_TUNING);
  });
});

describe("cấu hình máy chủ", () => {
  const change = (over: object = {}) => ({ key: "bao_ve_nguoi_moi", base: 0, value: { share: 0.5, minDays: 3, maxDays: 7 }, note: "Bớt lại", ...over });
  const protectedDays = async (name: string) => {
    const { rows: [row] } = await sql.query("select (war->>'newbieUntil')::float8 as until from camps join accounts on id = player_id where name = $1", [name]);
    return (row.until - Date.now()) / 86_400_000;
  };

  it("đổi bảo vệ thì người vào sau tính theo số mới, người cũ giữ nguyên, có nhật ký trước và sau", async () => {
    const admin = await signIn();
    await reboot(() => sql.query("update lands set opened_at = now() - interval '40 days'"));
    await register("Vào Trước");
    expect((await call("GET", "/settings", admin)).json()).toMatchObject({ age: expect.closeTo(40, 1), live: { bao_ve_nguoi_moi: { version: 0 } }, changes: [] });
    expect((await call("POST", "/settings", admin, change())).json()).toEqual({ version: 1 });
    await register("Vào Sau");
    expect(await protectedDays("Vào Trước")).toBeCloseTo(20, 1);
    expect(await protectedDays("Vào Sau")).toBeCloseTo(7, 1);

    await reboot(async () => {});
    expect((await call("GET", "/settings", admin)).json()).toMatchObject({
      live: { bao_ve_nguoi_moi: { version: 1, value: { maxDays: 7 } }, ngay_mo_vung: { version: 0 } },
      changes: [{ key: "bao_ve_nguoi_moi", admin: "chu-game", note: "Bớt lại", before: { maxDays: null }, after: { maxDays: 7 } }],
    });
  });

  it("đổi ngày mở vùng có tác dụng ngay", async () => {
    const admin = await signIn();
    const opensIn = async () => (await Device.join(await register(`Người ${randomUUID().slice(0, 6)}`))).all("welcome")[0]!.rings.bien_vien - Date.now();
    expect(await opensIn()).toBeLessThan(0);
    await call("POST", "/settings", admin, change({ key: "ngay_mo_vung", value: { bien_vien: 15, day_can: 29, ron_nuoc: 50 } }));
    expect(await opensIn() / 86_400_000).toBeCloseTo(14, 1);
  });

  it("đổi ngày học quân vùng thì người đang chơi được báo ngay", async () => {
    const admin = await signIn();
    const device = await Device.join(await register("Đang Xem"));
    expect((await call("POST", "/settings", admin, change({ key: "ngay_quan_vung", value: { ngay: 8 } }))).json()).toEqual({ version: 1 });
    await device.until(() => device.all("opening").length === 1);
    expect((device.all("opening")[0]!.regionalsAt - Date.now()) / 86_400_000).toBeCloseTo(7, 1);
    expect((await call("GET", "/settings", admin)).json()).toMatchObject({ live: { ngay_quan_vung: { version: 1, value: { ngay: 8 } } } });
  });

  it("đổi luật viện trợ thì có tác dụng ngay và cả liên minh thấy", async () => {
    const [an, binh] = await crowd(1, ["Anh", "sa_lu"], ["Bình", "sa_lu"]) as [Device, Device];
    const admin = await signIn();
    const state = (d: Device) => d.all("alliance").at(-1)!.state!;
    expect(await an.command({ t: "allyCreate", name: "Người Giữ Lửa", tag: "LUA", color: 0 })).toBeNull();
    await an.command({ t: "allyOpen", open: true });
    expect(await binh.command({ t: "allyJoin", ally: state(an).id })).toBeNull();
    let base = 0;
    const rules = async (trips: number, fee: number, marks: number) =>
      expect((await call("POST", "/settings", admin, change({ key: "vien_tro", base: base++, value: { trips, fee, marks } }))).statusCode).toBe(200);
    const aid = (go: number) => an.command({ t: "allyAid", player: binh.all("welcome")[0]!.player.id, bag: { go } });

    expect(state(an).aidRules).toEqual({ trips: 1, fee: 0.05, marks: 18 });
    await rules(2, 0.2, 20);
    await an.until(() => state(an).aidRules.marks === 20);
    expect(await aid(100)).toMatch(/Cần Bậc Trại 20 để gửi/);
    await rules(2, 0.2, 5);
    expect(await aid(10_000)).toBeNull();
    await binh.until(() => state(binh).incoming.length === 1);
    expect(state(binh).incoming[0]!.bag).toEqual({ go: 8_000 });
    // Trần đã gấp đôi, nên lần thứ hai cùng cỡ vẫn lọt.
    expect(await aid(10_000)).toBeNull();
    await rules(0, 0.2, 5);
    expect(await aid(100)).toMatch(/đang tắt viện trợ/);
  });

  it("hai người cùng đổi thì chỉ một người được, và mỗi mục đếm bản riêng", async () => {
    const admin = await signIn();
    const answers = await Promise.all([7, 9].map((maxDays) => call("POST", "/settings", admin, change({ value: { share: 0.5, minDays: 3, maxDays } }))));
    expect(answers.map((a) => a.statusCode).sort()).toEqual([200, 409]);
    expect((await call("GET", "/settings", admin)).json()).toMatchObject({ live: { bao_ve_nguoi_moi: { value: { maxDays: answers[0]!.statusCode === 200 ? 7 : 9 } } }, changes: { length: 1 } });
    expect((await call("POST", "/settings", admin, change({ key: "ngay_mo_vung", value: { bien_vien: 2, day_can: 3, ron_nuoc: 4 } }))).statusCode).toBe(200);
  });

  it("từ chối số vô lý, thiếu giá trị và người không có quyền", async () => {
    const admin = await signIn();
    for (const bad of [
      { value: { share: 1.5, minDays: 3, maxDays: null } }, { value: { share: 0.5, minDays: 8, maxDays: 7 } }, { value: { share: 0.5, minDays: -1, maxDays: null } },
      { key: "ngay_mo_vung", value: { bien_vien: 30, day_can: 29, ron_nuoc: 50 } }, { key: "ngay_mo_vung", value: { bien_vien: 0, day_can: 1, ron_nuoc: 1 } }, { key: "khac" }, { key: "vien_tro", value: { trips: -1, fee: 0.05, marks: 18 } }, { key: "vien_tro", value: { trips: 1, fee: 1, marks: 18 } }, { key: "vien_tro", value: { trips: 1, fee: 0.05, marks: 101 } }, { value: undefined },
    ]) expect((await call("POST", "/settings", admin, change(bad))).statusCode, JSON.stringify(bad)).toBe(400);
    expect((await call("POST", "/settings", undefined, change())).statusCode).toBe(401);
    expect((await call("GET", "/settings", admin)).json().changes).toEqual([]);
  });
});

describe("thống kê trận", () => {
  it("chỉ so những lượt ngang sức, bỏ lượt cùng loại, tách theo bản chỉ số, và người ngoài không xem được", async () => {
    const admin = await signIn();
    const side = (player: string, troops: object, over: object = {}) => {
      const start = Object.values(troops).reduce((n: number, x) => n + (x as number), 0);
      return { player, faction: "sa_lu", troops, start, left: start / 2, lead: null, hungry: false, power: 1, ...over };
    };
    const put = (tuning: number, won: boolean, attacker: object, defender: object, kind = "field", days = 1) => sql.query(
      "insert into battle_log (id, at, ends_at, kind, tuning, x, y, won, beats, attacker, defender) values (gen_random_uuid(), now() - make_interval(days => $1), now(), $2, $3, 0, 0, $4, 5, $5, $6)",
      [days, kind, tuning, won, JSON.stringify(attacker), JSON.stringify(defender)]);
    const da = (over?: object) => side("a", { "vach_da:1": 100 }, over);
    const cung = (over?: object) => side("b", { "cung_bup:1": 100 }, { faction: "lam_uoc", ...over });
    await put(0, true, da(), cung());
    await put(1, false, da({ left: 0 }), cung());
    // 130 lính bậc 1 ngang 100 lính bậc 2, và sức đánh giảm một nửa thì như bớt gần ba phần mười số lính.
    await put(1, true, side("c", { "vach_da:1": 130 }), side("b", { "cung_bup:2": 100 }));
    await put(1, true, side("c", { "vach_da:1": 140 }), cung({ power: 0.5 }));
    // Không tính vào tỉ lệ thắng: đông gấp ba, cùng loại, tướng đi một mình.
    await put(1, true, side("a", { "vach_da:1": 300 }), cung());
    await put(1, true, da(), side("c", { "vach_da:1": 100 }));
    await put(1, true, side("a", {}, { start: 50, solo: true, lead: { chief: { id: "ma_phi_van" }, beat: 1 } }), cung());
    // Đạo trộn đều ba loại thì không có quân chính.
    await put(1, true, side("a", { "vach_da:1": 34, "sao_vot:1": 33, "loi_bun:1": 33 }), cung());
    await put(1, true, da(), { beast: "oc_bun", level: 1, bandit: false, troops: { "vach_da:1": 100 }, start: 100, left: 0 }, "beast");
    await put(1, true, da(), cung(), "field", 5);

    const stats = async (query: string) => (await call("GET", `/battle-stats?${query}`, admin)).json();
    const recent = await stats("ngay=3");
    expect(recent.total).toBe(8);
    expect(recent.versions).toEqual([{ version: 1, fights: 7 }, { version: 0, fights: 1 }]);
    const row = (list: { tuning: number | null; group: string; key: string }[], key: string, tuning: number | null = null) => list.find((r) => r.key === key && r.tuning === tuning);
    expect(row(recent.rows, "vach_da")).toMatchObject({ group: "quan", fights: 7, even: 3, players: 2, won: 2 });
    expect(row(recent.rows, "vach_da", 0)).toMatchObject({ fights: 1, even: 1, won: 1, lost: 0.5 });
    expect(row(recent.rows, "vach_da", 1)).toMatchObject({ even: 2, won: 1, lost: 0.75 });
    expect(row(recent.rows, "cung_bup")).toMatchObject({ fights: 7, even: 4, won: 1 });
    expect(row(recent.rows, "sao_vot")).toBeUndefined();
    expect(row(recent.rows, "ma_phi_van")).toMatchObject({ group: "tuong", fights: 1, even: 0 });
    expect(row(recent.rows, "lam_uoc")).toMatchObject({ group: "phe" });
    expect((await stats("")).total).toBe(9);
    const beasts = await stats("tran=thu&ngay=3");
    expect(beasts.total).toBe(1);
    expect(beasts.rows.map((r: { key: string }) => r.key)).not.toContain("oc_bun");
    expect((await call("GET", "/battle-stats?ngay=999", admin)).statusCode).toBe(400);
    expect((await call("GET", "/battle-stats", await register("Tò Mò"))).statusCode).toBe(401);
  });

  it("gợi ý số mới từ trận thật của bản đang dùng, vừa đổi số thì chờ có trận mới", async () => {
    const admin = await signIn();
    const strong = structuredClone(DEFAULT_TUNING);
    strong.branch.cung_bup.attack *= 1.35;
    const tune = (id: number, body: object) => sql.query("insert into tunings (id, admin_name, note, body, at) values ($1, 'thử', '', $2, now())", [id, JSON.stringify(body)]);
    const ask = async (query: string) => call("GET", `/battle-suggest?${query}`, admin);
    await tune(1, strong);
    expect((await ask("theo=quan&ma=cung_bup")).json()).toEqual({ version: 1, even: 0, state: "it" });

    const foes = ["vach_da", "loi_bun", "sao_vot", "cuoi_gio", "quang_lua"] as const;
    for (let i = 0; i < 200; i++) {
      const [ours, theirs] = [{ [`cung_bup:${1 + (i % 2)}`]: 100 + (i % 7) * 4 }, { [`${foes[i % 5]!}:${1 + (i % 2)}`]: 100 + (i % 11) * 2 }];
      const { won } = fight({ troops: ours }, { troops: theirs }, undefined, strong);
      const side = (player: string, faction: string, troops: Record<string, number>) => JSON.stringify({ player, faction, troops, start: 100, left: 50, lead: null, hungry: false, power: 1, first: 0, hold: 0 });
      await sql.query(
        "insert into battle_log (id, at, ends_at, kind, tuning, x, y, won, beats, attacker, defender) values (gen_random_uuid(), now(), now(), 'field', 1, 0, 0, $1, 5, $2, $3)",
        [won, side(`a${i % 6}`, "sa_lu", ours), side(`b${i % 6}`, "lam_uoc", theirs)]);
    }
    const advice = (await ask("theo=quan&ma=cung_bup")).json();
    expect(advice).toMatchObject({ version: 1, state: "goi_y" });
    expect(advice.path).toMatch(/^branch\.cung_bup\.(attack|hp)$/);
    expect(advice.to).toBeLessThan(advice.from);
    expect(advice.to).toBeGreaterThanOrEqual(advice.from * 0.85 - 0.1);
    expect(Math.abs(advice.after - 0.5)).toBeLessThan(Math.abs(advice.before - 0.5));
    // Hỏi gợi ý không đổi số của game.
    expect((await call("GET", "/tuning", admin)).json().live).toBe(1);

    await tune(2, DEFAULT_TUNING);
    expect((await ask("theo=quan&ma=cung_bup")).json()).toEqual({ version: 2, even: 0, state: "it" });
    for (const bad of ["theo=phe&ma=sa_lu", "theo=quan&ma=khong_co", "theo=tuong&ma=cung_bup"]) expect((await ask(bad)).statusCode, bad).toBe(400);
    expect((await call("GET", "/battle-suggest?theo=quan&ma=cung_bup", await register("Hóng Chuyện"))).statusCode).toBe(401);
  });
});
