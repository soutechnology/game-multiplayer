import { readFile } from "node:fs/promises";
import { randomUUID } from "node:crypto";
import { beforeEach, describe, expect, it } from "vitest";
import { solve, type ChatLine, type SignupPuzzle } from "@game/shared";
import { SIGNUP, SignupGuard, networkOf } from "../src/signup.ts";
import { codeAt, stepAt } from "../src/totp.ts";
import { Device, app, boot, crowd, newAdmin, post, reboot, register, restart, sql } from "./device.ts";

it("chuyển tên trong dữ liệu cũ sang biệt danh mà giữ tên đăng nhập và nội dung không liên quan", async () => {
  const migration = await readFile(new URL("../migrations/0033_biet_danh.sql", import.meta.url), "utf8");
  await sql.query("begin");
  try {
    await sql.query(`
      create temp table accounts (id uuid default gen_random_uuid(), name text);
      insert into accounts(name) values ('TenCu99'), ('Tên Cũ');
      create temp table ruins as select name from accounts;
      create temp table reports (body jsonb);
      insert into reports values ('{"kind":"note","text":"TenCu99 đã giúp Tên Cũ."}'),
        ('{"kind":"duel","foe":{"name":"TenCu99"}}'), ('{"kind":"recon","armies":[{"name":"Tên Cũ"},{"name":"TenCu99"}]}');
      create temp table units as select jsonb_build_object('task', body) as army from reports where body->>'kind' = 'duel';
      create temp table alliance_news (body jsonb);
      insert into alliance_news values ('{"kind":"alarm","victim":"TenCu99","attacker":"[LUA] Tên Cũ"}');
      create temp table season_boards as select 'nguoi' as board, jsonb_agg(to_jsonb(accounts)) as rows from accounts;
    `);
    await sql.query(migration);
    const { rows: accounts } = await sql.query("select name, nickname from accounts");
    const [a, b] = ["TenCu99", "Tên Cũ"].map((name) => accounts.find((u) => u.name === name).nickname);
    expect(a).not.toBe(b);
    const { rows } = await sql.query("select body from reports");
    expect(rows.map((r) => r.body)).toEqual(expect.arrayContaining([
      { kind: "note", text: `${a} đã giúp ${b}.` },
      { kind: "duel", foe: { name: a } }, { kind: "recon", armies: [{ name: b }, { name: a }] },
    ]));
    expect((await sql.query("select body from alliance_news")).rows[0].body).toEqual({ kind: "alarm", victim: a, attacker: `[LUA] ${b}` });
    for (const table of ["ruins", "units", "season_boards"]) {
      const serialized = JSON.stringify((await sql.query(`select * from ${table}`)).rows);
      expect(serialized).toContain(a);
      expect(serialized).not.toMatch(/TenCu99|Tên Cũ/);
    }
  } finally {
    await sql.query("rollback");
  }
});

const OLD = "mat-khau-dai";
const NEW = "mat-khau-moi-hon";
const send = (path: string, token: string, payload: object) => app.inject({ method: "POST", url: path, payload, headers: { authorization: `Bearer ${token}` } });
const login = (name: string, password: string) => post("/api/login", { name, password });
const recoveryCode = async (token: string): Promise<string> => (await send("/api/recovery", token, { password: OLD })).json().code;

const call = (method: "GET" | "POST", url: string, token: string, payload?: object) =>
  app.admin.inject({ method, url, ...(payload && { payload }), headers: { authorization: `Bearer ${token}` } });
async function signIn(): Promise<string> {
  const { name, password, secret } = await newAdmin();
  return (await app.admin.inject({ method: "POST", url: "/login", payload: { name, password, code: codeAt(secret, stepAt(Date.now())) } })).json().token;
}
const idOf = async (name: string): Promise<string> => (await sql.query("select id from accounts where name = $1", [name])).rows[0].id;
const said = (d: Device): ChatLine[] => d.all("chat").flatMap((m) => m.lines);

beforeEach(async () => { await sql.query("truncate admins cascade"); });

describe("đổi mật khẩu", () => {
  it("cần đúng mật khẩu cũ, giữ máy đang dùng và đăng xuất các máy khác", async () => {
    const here = await register("AnNhien");
    const there = (await login("AnNhien", OLD)).json().token as string;
    const [mine, other] = [await Device.join(here), await Device.join(there)];

    expect((await send("/api/password", here, { old: "sai-mat-khau", password: NEW })).statusCode).toBe(409);
    expect((await send("/api/password", here, { old: OLD, password: "ngan" })).statusCode).toBe(400);
    expect((await send("/api/password", "gia-mao", { old: OLD, password: NEW })).statusCode).toBe(401);
    expect((await login("AnNhien", OLD)).statusCode).toBe(200);

    expect((await send("/api/password", here, { old: OLD, password: NEW })).statusCode).toBe(204);
    await other.until(() => other.closeCode === 4401);
    expect(other.all("bye")[0]!.text).toContain("Mật khẩu vừa được đổi");
    expect(mine.closeCode).toBe(0);
    expect(await mine.command({ t: "heal" })).not.toContain("Máy chủ");
    expect((await login("AnNhien", OLD)).statusCode).toBe(401);
    expect((await login("AnNhien", NEW)).statusCode).toBe(200);
  });
});

describe("mã khôi phục", () => {
  it("lấy lại được tài khoản đúng một lần, và mọi máy cũ bị đăng xuất", async () => {
    const token = await register("QuenTruoc");
    const device = await Device.join(token);
    expect(device.all("welcome")[0]!.recoverable).toBe(false);
    expect((await send("/api/recovery", token, { password: "sai-mat-khau" })).statusCode).toBe(409);
    const code = await recoveryCode(token);
    expect(code).toMatch(/^[0-9A-Z]{16}$/);
    expect(JSON.stringify((await sql.query("select * from accounts")).rows)).not.toContain(code);

    const recover = (over: object = {}) => post("/api/recover", { name: "quentruoc", code, password: NEW, ...over });
    expect((await recover({ code: "0000-0000-0000-0000" })).statusCode).toBe(401);
    expect((await recover({ name: "KhongCoAi" })).statusCode).toBe(401);
    const answers = await Promise.all([recover({ code: code.toLowerCase() }), recover()]);
    expect(answers.map((a) => a.statusCode).sort()).toEqual([200, 401]);
    await device.until(() => device.closeCode === 4401);
    expect((await login("QuenTruoc", OLD)).statusCode).toBe(401);
    const back = await Device.join(answers.find((a) => a.statusCode === 200)!.json().token);
    expect(back.all("welcome")[0]!).toMatchObject({ recoverable: false, player: { name: device.all("welcome")[0]!.player.name } });
    expect((await recover()).statusCode).toBe(401);
  });

  it("lấy mã mới thì mã cũ hết dùng, người chưa lấy mã thì không ai khôi phục được", async () => {
    const token = await register("HaiMa");
    expect((await post("/api/recover", { name: "HaiMa", code: "0".repeat(16), password: NEW })).statusCode).toBe(401);
    const first = await recoveryCode(token);
    const second = await recoveryCode(token);
    expect((await post("/api/recover", { name: "HaiMa", code: first, password: NEW })).statusCode).toBe(401);
    expect((await post("/api/recover", { name: "HaiMa", code: second, password: NEW })).statusCode).toBe(200);
  });
});

describe("tạo tài khoản trước, chọn phe sau", () => {
  const signUp = (name: string) => post("/api/register", { terms: "vn-1", privacy: true, name, password: OLD });
  const start = (token: string, payload: object = { faction: "sa_lu", origin: "thay_la", leader: "sa_nhuoc_lan" }) =>
    app.inject({ method: "POST", url: "/api/start", headers: { authorization: `Bearer ${token}` }, payload });

  it("chưa chọn phe thì chưa có trại, thoát ra đăng nhập lại vẫn về đúng bước chọn phe", async () => {
    const made = await signUp("NguoiChuaChon");
    expect(made.json()).toMatchObject({ choosing: true });
    expect((await sql.query("select count(*)::int as n from players")).rows[0].n).toBe(0);
    expect((await signUp("nguoichuachon")).json().error).toContain("đã có người dùng");
    const device = new Device();
    await new Promise((resolve) => device.socket.once("open", resolve));
    device.send({ t: "hello", token: made.json().token });
    await device.until(() => device.closeCode === 4403);

    await restart(async () => {});
    const again = (await post("/api/login", { name: "NguoiChuaChon", password: OLD })).json();
    expect(again.choosing).toBe(true);
    expect((await app.inject({ method: "POST", url: "/api/factions", headers: { authorization: `Bearer ${again.token}` } })).json()).toEqual({ name: expect.stringMatching(/^Dân /), closed: [] });
    expect((await start(again.token, { faction: "phe_la" })).statusCode).toBe(400);
    const [first, second] = [await start(again.token), await start(again.token, { faction: "lam_uoc" })];
    expect(first.json()).toEqual({ token: again.token });
    expect(second.statusCode).toBe(200);
    const joined = await Device.join(again.token);
    expect(joined.all("welcome")[0]!.player).toMatchObject({ name: expect.stringMatching(/^Dân /), faction: "sa_lu", origin: "thay_la" });
    expect((await post("/api/login", { name: "NguoiChuaChon", password: OLD })).json().choosing).toBeUndefined();
    expect((await start("sai")).statusCode).toBe(401);
  });

  it("phe quá đông thì báo trước và không nhận", async () => {
    for (let i = 0; i < 11; i++) await register(`DongNguoi${i}`);
    const { token } = (await signUp("DenSau")).json();
    expect((await app.inject({ method: "POST", url: "/api/factions", headers: { authorization: `Bearer ${token}` } })).json().closed).toEqual(["hai_dang"]);
    expect((await start(token, { faction: "hai_dang" })).json().error).toContain("đông hơn");
    expect((await start(token)).statusCode).toBe(200);
  }, 60_000);
});

describe("chống đăng ký bằng máy", () => {
  const solved = async (remoteAddress: string) => solve((await app.inject({ method: "POST", url: "/api/signup-puzzle", remoteAddress })).json() as SignupPuzzle);
  const join = (name: string, proof: object | undefined, remoteAddress = "203.0.113.7") =>
    app.inject({ method: "POST", url: "/api/register", payload: { terms: "vn-1", privacy: true, name, password: OLD, faction: "hai_dang", proof }, remoteAddress });

  it("không có lời giải, sửa đề, giải của mạng khác hay dùng lại đều bị từ chối", async () => {
    await app.close();
    await boot(1, { signupGuard: true });
    const proof = await solved("203.0.113.7");
    expect((await join("MayMot", undefined)).statusCode).toBe(409);
    expect((await join("MayHai", { ...proof, bits: 0 })).statusCode).toBe(409);
    expect((await join("MayBa", proof, "203.0.113.8")).statusCode).toBe(409);
    expect((await join("NguoiThat", proof)).statusCode).toBe(200);
    expect((await join("DungLai", proof)).statusCode).toBe(409);
    const next = await solved("203.0.113.7");
    expect((await join("NguoiThat", next)).json().error).toContain("đã có người dùng");
    expect((await join("TenKhac", next)).statusCode).toBe(200);
  });

  it("một mạng tạo nhiều thì bài khó dần rồi phải đợi, mạng khác không bị vạ lây", async () => {
    const guard = new SignupGuard();
    const [ip, now] = ["198.51.100.4", Date.now()];
    const fake = async (at: number) => guard.pass(ip, solve({ ...guard.puzzle(ip, at) }), async () => {}, at);
    const first = guard.puzzle(ip, now).bits;
    for (let i = 0; i < SIGNUP.free; i++) await fake(now);
    expect(guard.puzzle(ip, now).bits).toBe(first);
    for (let i = 0; i < 4; i++) await fake(now);
    expect(guard.puzzle(ip, now).bits).toBe(first + 2);
    expect(guard.puzzle("198.51.100.5", now).bits).toBe(first);
    expect(guard.puzzle(ip, now + 25 * 3_600_000).bits).toBe(first);
    const late = guard.puzzle(ip, now);
    await expect(guard.pass(ip, solve(late), async () => {}, now + 11 * 60_000)).rejects.toThrow("tải lại trang");
  });

  it("đếm IPv6 theo dải của một nhà", () => {
    expect(networkOf("2001:db8:1:2:aaaa::1")).toBe(networkOf("2001:db8:1:2::9"));
    expect(networkOf("2001:db8:1:3::1")).not.toBe(networkOf("2001:db8:1:2::1"));
    expect(networkOf("::ffff:203.0.113.7")).toBe("203.0.113.7");
  });
});

describe("khóa tài khoản", () => {
  it("ngắt ngay, chặn mọi đường vào và nói rõ lý do; mở khóa thì vào lại được", async () => {
    const admin = await signIn();
    const token = await register("PhaGame");
    const code = await recoveryCode(token);
    const device = await Device.join(token);
    const id = await idOf("PhaGame");
    expect((await call("POST", `/players/${id}/acts`, admin, { act: "khoa", days: 3, reason: " " })).statusCode).toBe(400);
    expect((await call("POST", `/players/${id}/acts`, token, { act: "khoa", days: 3, reason: "Dùng máy cày" })).statusCode).toBe(401);
    expect((await call("POST", `/players/${id}/acts`, admin, { act: "khoa", days: 3, reason: "Dùng máy cày" })).statusCode).toBe(200);
    await device.until(() => device.closeCode === 4401);
    expect(device.all("bye")[0]!.text).toContain("Lý do: Dùng máy cày");
    for (const answer of [await login("PhaGame", OLD), await post("/api/recover", { name: "PhaGame", code, password: NEW })]) {
      expect(answer.statusCode).toBe(409);
      expect(answer.json().error).toContain("Dùng máy cày");
    }
    expect((await login("PhaGame", "sai-mat-khau")).statusCode).toBe(401);
    expect((await call("GET", "/players", admin)).json().players[0]).toMatchObject({ locked: true, muted: false });

    await reboot(async () => {});
    expect((await login("PhaGame", OLD)).statusCode).toBe(409);
    await reboot(() => sql.query("update penalties set until = now() - interval '1 second'"));
    expect((await login("PhaGame", OLD)).statusCode).toBe(200);

    await call("POST", `/players/${id}/acts`, admin, { act: "khoa", days: null, reason: "Tái phạm" });
    expect((await login("PhaGame", OLD)).json().error).toContain("không có hạn");
    await call("POST", `/players/${id}/acts`, admin, { act: "mo_khoa", reason: "Đã xin lỗi" });
    expect((await login("PhaGame", OLD)).statusCode).toBe(200);
    expect((await call("GET", `/players/${id}`, admin)).json()).toMatchObject({
      penalties: [], recoverable: true, acts: [{ act: "mo_khoa", admin: "chu-game" }, { act: "khoa", until: null }, { act: "khoa", reason: "Dùng máy cày" }],
    });
  });

  it("quản trị viên cấp mã khôi phục cho người mất hết, mật khẩu cũ vẫn dùng được tới khi mã được dùng", async () => {
    const admin = await signIn();
    await register("MatHet");
    const { code } = (await call("POST", `/players/${await idOf("MatHet")}/acts`, admin, { act: "cap_ma", reason: "Đã đối chiếu liên minh" })).json();
    expect((await login("MatHet", OLD)).statusCode).toBe(200);
    expect((await post("/api/recover", { name: "MatHet", code, password: NEW })).statusCode).toBe(200);
    expect((await login("MatHet", NEW)).statusCode).toBe(200);
  });
});

describe("giới hạn kết nối", () => {
  it("một tài khoản chỉ mở được chừng này máy một lúc, đóng bớt thì vào lại được", async () => {
    const token = await register("NhieuMay");
    const mine = await Promise.all(Array.from({ length: 8 }, () => Device.join(token)));
    const extra = new Device();
    await new Promise((resolve) => extra.socket.once("open", resolve));
    extra.send({ t: "hello", token, device: "web" });
    await extra.until(() => extra.closeCode === 4429);
    mine[0]!.socket.close();
    await mine[0]!.until(() => mine[0]!.closeCode !== 0);
    await expect.poll(async () => {
      const retry = new Device();
      await new Promise((resolve) => retry.socket.once("open", resolve));
      retry.send({ t: "hello", token, device: "web" });
      await retry.until(() => retry.closeCode !== 0 || retry.all("welcome").length > 0);
      return retry.closeCode;
    }).toBe(0);
  });

  it("một địa chỉ không giữ được quá nhiều kết nối chưa chào", async () => {
    const idle = Array.from({ length: 60 }, () => new Device());
    await expect.poll(() => idle.filter((d) => d.closeCode === 4429).length).toBe(10);
  });
});

describe("báo cáo chat", () => {
  it("gộp theo dòng; xử lý thì xóa dòng ở mọi máy và cấm chat, bỏ qua thì để nguyên", async () => {
    const admin = await signIn();
    const [xau, tot, ba] = await crowd(1, ["NoiBay", "hai_dang"], ["TotBung", "sa_lu"], ["NguoiBa", "sa_lu"]) as [Device, Device, Device];
    const speak = async (text: string) => {
      expect(await xau.command({ t: "say", channel: "the_gioi", text })).toBeNull();
      await tot.until(() => said(tot).some((l) => l.text === text));
      await new Promise((r) => setTimeout(r, 1_050));
      return said(tot).find((l) => l.text === text)!.id;
    };
    const [bad, fine] = [await speak("lời rất tục"), await speak("chào cả nhà")];
    for (const d of [tot, ba]) expect(await d.command({ t: "reportLine", line: bad })).toBeNull();
    expect(await tot.command({ t: "reportLine", line: fine })).toBeNull();
    expect((await call("GET", "/inbox", admin)).json()).toEqual({ reports: 2, feedback: 0, signs: 0 });
    const open = (await call("GET", "/reports", admin)).json();
    expect(open.total).toBe(2);
    expect(open.rows.find((r: { line: string }) => r.line === bad)).toMatchObject({ text: "lời rất tục", player: "Tộc NoiBay", channel: "the_gioi", reporters: ["Tộc TotBung", "Tộc NguoiBa"], before: 0, closed: null });

    expect((await call("POST", `/reports/${fine}`, admin, { verdict: "bo_qua" })).statusCode).toBe(200);
    const punish = { verdict: "cam_chat", days: 1, reason: "Nói tục ở kênh thế giới" };
    const answers = await Promise.all([1, 2].map(() => call("POST", `/reports/${bad}`, admin, punish)));
    expect(answers.map((a) => a.statusCode).sort()).toEqual([200, 409]);
    await tot.until(() => tot.all("unsaid").length > 0);
    expect(tot.all("unsaid").map((m) => m.id)).toEqual([bad]);
    await xau.until(() => xau.all("report").length > 0);
    expect(xau.all("report")[0]!.report).toMatchObject({ kind: "note", text: expect.stringContaining("Nói tục ở kênh thế giới") });
    expect(await xau.command({ t: "say", channel: "the_gioi", text: "sao lại cấm" })).toContain("cấm chat");
    expect(await xau.command({ t: "groupCreate", name: "NhomTuc" })).toContain("cấm chat");
    const again = await Device.join((await login("TotBung", OLD)).json().token);
    await again.until(() => again.all("chat").length > 0);
    expect(said(again).map((l) => l.text)).toEqual(["chào cả nhà"]);
    expect((await call("GET", "/reports", admin)).json()).toEqual({ total: 0, rows: [] });
    expect((await call("GET", "/reports?xong=1", admin)).json().total).toBe(2);
    expect((await call("GET", `/players/${await idOf("NoiBay")}`, admin)).json().acts).toHaveLength(1);

    await call("POST", `/players/${await idOf("NoiBay")}/acts`, admin, { act: "cho_chat", reason: "Đã nhắc nhở" });
    expect(await xau.command({ t: "say", channel: "the_gioi", text: "xin lỗi mọi người" })).toBeNull();
  });
});

describe("góp ý và báo lỗi", () => {
  it("gửi lại không trùng, quản trị viên trả lời thì người gửi đọc được trong game", async () => {
    const admin = await signIn();
    const token = await register("HayGopY");
    const device = await Device.join(token);
    const other = await Device.join(await register("KhacNha", "lam_uoc"));
    const report = { t: "feedback", kind: "loi", text: "Bấm vào mỏ đá thì màn hình đen", device: "0.20.0 · 390x844" } as const;
    const id = randomUUID();
    expect(await device.command({ ...report, id })).toBeNull();
    expect(await device.command({ ...report, id })).toBeNull();
    expect(device.all("myFeedback").at(-1)!.items).toMatchObject([{ id, text: report.text, closedAt: null, reply: "" }]);
    const { total, rows } = (await call("GET", "/feedback", admin)).json();
    expect(total).toBe(1);
    expect(rows[0]).toMatchObject({ id, kind: "loi", player: device.all("welcome")[0]!.player.name, device: "0.20.0 · 390x844", closed: null });

    expect((await call("POST", `/feedback/${id}`, admin, { reply: "Đã sửa ở bản mới, cảm ơn bạn!" })).statusCode).toBe(200);
    expect((await call("POST", `/feedback/${id}`, admin, { reply: "" })).statusCode).toBe(409);
    await device.until(() => device.all("report").length > 0);
    expect(device.all("report")[0]!.report).toMatchObject({ kind: "note", showOnMap: false, text: expect.stringContaining("Đã sửa ở bản mới") });
    expect((await call("GET", "/inbox", admin)).json()).toEqual({ reports: 0, feedback: 0, signs: 0 });
    expect((await call("GET", "/feedback?xong=1", admin)).json().rows[0].closed).toMatchObject({ admin: "chu-game" });
    await device.until(() => Boolean(device.all("myFeedback").at(-1)?.items[0]?.reply));
    const items = device.all("myFeedback").at(-1)!.items;
    expect(items).toEqual([{ id, kind: "loi", text: report.text, at: expect.any(Number), closedAt: expect.any(Number), reply: "Đã sửa ở bản mới, cảm ơn bạn!" }]);
    expect(other.all("myFeedback").flatMap((m) => m.items)).toEqual([]);
    const again = await Device.join(token);
    await again.until(() => again.all("myFeedback").length > 0);
    expect(again.all("myFeedback")[0]!.items).toEqual(items);
  });

  it("tăng gấp đôi khi gửi dồn từ hai máy, không phạt lệnh trùng hay chặn nhầm kênh khác", async () => {
    const token = await register("ThuLienTiep");
    const a = await Device.join(token);
    const b = await Device.join(token);
    const send = { t: "feedback", kind: "gop_y", text: "Góp ý gửi nhanh", device: "" } as const;
    const id = randomUUID();
    expect(await a.command({ ...send, id })).toBeNull();
    expect(await b.command(send)).toContain("20 giây");
    expect(await a.command({ ...send, id })).toBeNull();
    expect(await a.command(send)).toContain("40 giây");
    const group = randomUUID();
    expect(await a.command({ t: "groupCreate", id: group, name: "Nhắn riêng" })).toBeNull();
    const chat = { t: "say", channel: group, text: "Một tin" } as const;
    expect(await a.command(chat)).toBeNull();
    expect(await b.command(chat)).toContain("2 giây");
    expect(await a.command(chat)).toContain("4 giây");
    const latest = a.all("sendLimits").at(-1)!;
    await b.until(() => b.all("sendLimits").at(-1)?.chatUntil === latest.chatUntil);
    expect(b.all("sendLimits").at(-1)).toEqual(latest);
    const again = await Device.join(token);
    await again.until(() => again.all("sendLimits").length > 0);
    expect(again.all("sendLimits")[0]).toEqual(latest);
    expect((await sql.query("select count(*)::int as n from feedback")).rows[0].n).toBe(1);
    expect((await sql.query("select count(*)::int as n from chat_lines")).rows[0].n).toBe(1);
  });

  it("mỗi người gửi tối đa 20 mục một ngày", async () => {
    const token = await register("GuiNhieu");
    const player = await idOf("GuiNhieu");
    await restart(() => sql.query(`insert into feedback(id, player_id, kind, text, device, at)
      select gen_random_uuid(), $1, 'gop_y', 'Nội dung góp ý', '', now() - n * interval '1 minute' from generate_series(1,19) n`, [player]));
    const device = await Device.join(token);
    const last = { t: "feedback", kind: "gop_y", text: "Góp ý số 20 của tôi", device: "", id: randomUUID() } as const;
    expect(await device.command(last)).toBeNull();
    expect(await device.command(last)).toBeNull();
    expect(await device.command({ t: "feedback", kind: "gop_y", text: "Góp ý số 21 của tôi", device: "" })).toContain("Hôm nay");
  });
});
