import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { connect } from "../src/db.ts";
import { NoSeat } from "../src/errors.ts";
import { countPlayers, openServer } from "../src/opening.ts";
import { codeAt, stepAt } from "../src/totp.ts";
import { World } from "../src/world.ts";
import { branchesIn, worldOfToken } from "../src/worlds.ts";
import { Device, app, boot, databaseUrl, login, newAdmin, post, register, sql } from "./device.ts";

/** Chỉ thế giới 1 chạy trong tiến trình này, nên chỉ nó bị coi là hết chỗ. */
const fillFirst = () => vi.spyOn(World.prototype as never as { requireSeat: () => void }, "requireSeat").mockImplementation(() => { throw new NoSeat("hết chỗ"); });
const signUp = (name: string, faction = "hai_dang") => post("/api/register", { terms: "vn-1", privacy: true, name, password: "mat-khau-dai", faction });
const bearer = (token: string) => ({ authorization: `Bearer ${token}` });

/** Bỏ các thế giới mở thêm, kể cả của lượt chạy trước bị ngắt giữa chừng. */
async function dropBranches(): Promise<void> {
  await app.close();
  const db = connect(databaseUrl);
  for (const world of await branchesIn(db)) await sql.query(`drop schema the_gioi_${world} cascade`);
  await db.destroy();
}
beforeEach(async () => {
  await dropBranches();
  await boot(1, { maxWorlds: 2 });
});
afterEach(async () => {
  vi.restoreAllMocks();
  await dropBranches();
});

it("thế giới đầy thì tự mở thế giới mới, ai ở đâu về đúng chỗ đó", async () => {
  // Bỏ hai dòng cấu hình mà device.ts đặt sẵn, để chỉ còn những dòng bài này tự ghi.
  await sql.query("delete from server_settings");
  await sql.query("insert into server_settings (key, value, updated_at) values ('ngay_quan_vung', '{\"ngay\": 5}', now()), ('goi_trum', 'null', now())");
  const first = await register("NguoiCu");
  fillFirst();
  // Nhiều người cùng gặp lúc hết chỗ thì cũng chỉ mở một thế giới.
  const answers = await Promise.all(["MoiMot", "MoiHai", "MoiBa"].map((name) => signUp(name)));
  expect(answers.map((a) => a.statusCode), answers[0]!.body).toEqual([200, 200, 200]);
  const token = answers[0]!.json().token as string;
  expect(answers.map((a) => worldOfToken(a.json().token))).toEqual([2, 2, 2]);
  expect((await sql.query("select count(*)::int as n from the_gioi_2.players")).rows[0].n).toBe(3);
  expect((await sql.query("select count(*)::int as n from players")).rows[0].n).toBe(1);
  // Bản đồ khác, ngày 1 tính từ lúc mở, cấu hình chép theo.
  const lands = (await sql.query("select seed from lands union all select seed from the_gioi_2.lands")).rows;
  expect(lands[0].seed).not.toBe(lands[1].seed);
  expect((await sql.query("select key from the_gioi_2.server_settings")).rows).toEqual([{ key: "ngay_quan_vung" }]);

  // Vào chơi và ra lệnh ở cả hai thế giới.
  const [old, young] = [await Device.join(first), await Device.join(token)];
  expect(old.all("welcome")[0]!.player.name).toMatch(/^Dân /);
  expect(young.all("welcome")[0]!.player.name).toMatch(/^Dân /);
  for (const device of [old, young]) expect(await device.command({ t: "explore", unitId: device.unit("scout").id })).toBeNull();

  // Đăng nhập, đổi mật khẩu, mã khôi phục và đăng xuất đều tự tới thế giới 2.
  expect((await login("moimot")).all("welcome")).toHaveLength(1);
  const code = await app.inject({ method: "POST", url: "/api/recovery", headers: bearer(token), payload: { password: "mat-khau-dai" } });
  expect(code.statusCode, code.body).toBe(200);
  expect((await post("/api/login", { name: "MoiHai", password: "sai-mat-khau" })).statusCode).toBe(401);
  const recovered = await post("/api/recover", { name: "MoiMot", code: code.json().code, password: "mat-khau-khac" });
  expect(recovered.statusCode, recovered.body).toBe(200);
  await young.until(() => young.closeCode === 4401);
  const fresh = recovered.json().token as string;
  expect((await app.inject({ method: "POST", url: "/api/logout", headers: bearer(fresh) })).statusCode).toBe(204);
  expect((await app.inject({ method: "POST", url: "/api/recovery", headers: bearer(fresh), payload: { password: "mat-khau-khac" } })).statusCode).toBe(401);

  // Tên chỉ dùng được một lần trong mọi thế giới.
  for (const name of ["nguoicu", "MOIHAI"]) expect((await signUp(name)).json().error).toContain("đã có người dùng");
});

it("bật lại thì mọi thế giới cùng chạy lại, và một thế giới sập thì tự bật lên", async () => {
  fillFirst();
  const token = (await signUp("OHai")).json().token as string;
  vi.restoreAllMocks();
  await app.close();
  await boot(1, { maxWorlds: 2 });
  // Thế giới 1 còn chỗ trở lại thì người mới vẫn vào thế giới đang mở gần nhất.
  expect(worldOfToken((await signUp("ToiSau")).json().token)).toBe(2);
  const before = await Device.join(token);
  expect(before.all("welcome")[0]!.player.name).toMatch(/^Dân /);

  await sql.query("select pg_terminate_backend(pid) from pg_locks where locktype = 'advisory' and objid = 7260002 and database = (select oid from pg_database where datname = current_database())");
  await before.until(() => before.closeCode !== 0);
  await expect.poll(async () => (await login("OHai").catch(() => null))?.all("welcome").length, { timeout: 30_000, interval: 1_000 }).toBe(1);
});

it("quản trị viên xem và xử lý từng thế giới bằng một tài khoản", async () => {
  await register("OMot");
  fillFirst();
  await signUp("OHai");
  const { name, password, secret } = await newAdmin();
  const { token } = (await app.admin.inject({ method: "POST", url: "/login", payload: { name, password, code: codeAt(secret, stepAt(Date.now())) } })).json();
  const ask = (url: string, world?: number, payload?: object) => app.admin.inject({ method: payload ? "POST" : "GET", url, headers: { ...bearer(token), ...(world && { "x-the-gioi": String(world) }) }, ...(payload && { payload }) });
  expect((await ask("/the-gioi", 2)).json()).toEqual([1, 2].map((world) => ({ world, up: true, day: 1, total: 1, online: 0, waiting: 0 })));
  expect((await ask("/players")).json().players[0].name).toMatch(/^Dân /);
  const there = (await ask("/players", 2)).json().players[0];
  expect(there.name).toMatch(/^Dân /);
  const locked = await ask(`/players/${there.id}/acts`, 2, { act: "khoa", days: 1, reason: "thử" });
  expect(locked.statusCode, locked.body).toBe(200);
  expect((await post("/api/login", { name: "OHai", password: "mat-khau-dai" })).statusCode).toBe(409);
  expect((await ask("/settings", 2, { key: "ngay_quan_vung", base: 0, value: { ngay: 3 }, note: "" })).statusCode).toBe(200);
  expect((await sql.query("select admin_name from the_gioi_2.setting_changes")).rows).toEqual([{ admin_name: name }]);
  expect((await sql.query("select 1 from setting_changes")).rowCount).toBe(0);
  expect((await ask("/players", 3)).statusCode).toBe(409);
  // Thông báo hệ thống đăng một lần là tới cả hai thế giới, dù đang xem thế giới nào.
  const id = "0b0c6c2e-3f2a-4a55-9c0e-6c2b0f8a1d11";
  expect((await ask("/thong-bao", 2, { id, text: "Bảo trì" })).json()).toEqual({ missed: [] });
  for (const schema of ["public", "the_gioi_2"]) expect((await sql.query(`select text from ${schema}.chat_lines where id = $1`, [id])).rows).toEqual([{ text: "Bảo trì" }]);
  expect((await sql.query("select count(*)::int as n from admin_events where title like '%gửi thông báo%'")).rows[0].n).toBe(1);
  expect((await ask(`/thong-bao/${id}/go`, undefined, {})).json()).toEqual({ missed: [] });
  expect((await sql.query("select 1 from the_gioi_2.chat_lines where id = $1", [id])).rowCount).toBe(0);
  expect((await app.admin.inject({ url: "/players", headers: { "x-the-gioi": "2" } })).statusCode).toBe(401);
});

it("không được mở thêm thế giới thì báo hết chỗ, và mở máy chủ lại từ đầu thì bỏ các thế giới mở thêm", async () => {
  fillFirst();
  await signUp("OHai");
  await app.close();
  const db = connect(databaseUrl);
  expect(await countPlayers(db)).toBe(1);
  await openServer(db, Date.now(), true);
  expect(await branchesIn(db)).toEqual([]);
  expect(await countPlayers(db)).toBe(0);
  await db.destroy();
  await boot(1, { maxWorlds: 1 });
  expect((await signUp("OHai")).json().error).toBe("hết chỗ");
});

it("tạo tài khoản ở thế giới 1 rồi mới chọn phe mà thế giới 1 đã đầy thì dọn sang thế giới 2, mật khẩu giữ nguyên", async () => {
  const { token } = (await post("/api/register", { terms: "vn-1", privacy: true, name: "ChonSau", password: "mat-khau-dai" })).json();
  expect(worldOfToken(token)).toBe(1);
  // Tài khoản đặt tên có dấu từ trước khi siết quy tắc vẫn dọn sang được.
  await sql.query("update accounts set name = 'Chọn Sau'");
  fillFirst();
  const started = await app.inject({ method: "POST", url: "/api/start", headers: bearer(token), payload: { faction: "sa_lu", origin: "thay_la", leader: "sa_nhuoc_lan" } });
  expect(started.statusCode, started.body).toBe(200);
  expect(worldOfToken(started.json().token)).toBe(2);
  expect((await sql.query("select count(*)::int as n from accounts")).rows[0].n).toBe(0);
  expect((await Device.join(started.json().token)).all("welcome")[0]!.player).toMatchObject({ name: expect.stringMatching(/^Dân /), faction: "sa_lu" });
  const back = await post("/api/login", { name: "Chọn Sau", password: "mat-khau-dai" });
  expect(worldOfToken(back.json().token)).toBe(2);
  expect(back.json().choosing).toBeUndefined();
});

it("quản trị viên mở thêm thế giới, người chơi chọn được thế giới cũ hay mới", async () => {
  const { name, password, secret } = await newAdmin();
  const { token } = (await app.admin.inject({ method: "POST", url: "/login", payload: { name, password, code: codeAt(secret, stepAt(Date.now())) } })).json();
  const opened = await app.admin.inject({ method: "POST", url: "/the-gioi", headers: bearer(token), payload: {} });
  expect(opened.json()).toEqual({ world: 2 });
  await expect.poll(async () => (await app.inject({ url: "/api/servers" })).json().servers, { timeout: 30_000, interval: 1_000 })
    .toEqual([1, 2].map((world) => ({ world, day: 1, up: true, closed: [] })));
  const enter = async (who: string, world?: number) => {
    const account = (await post("/api/register", { terms: "vn-1", privacy: true, name: who, password: "mat-khau-dai" })).json().token as string;
    const started = await app.inject({ method: "POST", url: "/api/start", headers: bearer(account), payload: { faction: "sa_lu", ...(world && { world }) } });
    return started.statusCode === 200 ? worldOfToken(started.json().token) : started.json().error;
  };
  expect(await enter("VeCu", 1)).toBe(1);
  expect(await enter("VeMoi", 2)).toBe(2);
  expect(await enter("KhongChon")).toBe(2);
  expect(await enter("LacDuong", 9)).toContain("không còn");
});

it("tua ngày chỉ đổi đúng thế giới được chọn", async () => {
  fillFirst();
  await signUp("OHai");
  const { name, password, secret } = await newAdmin();
  const { token } = (await app.admin.inject({ method: "POST", url: "/login", payload: { name, password, code: codeAt(secret, stepAt(Date.now())) } })).json();
  const days = async () => (await app.admin.inject({ url: "/the-gioi", headers: bearer(token) })).json().map((w: { day: number }) => w.day);
  const skip = (world: number, day: number) => app.admin.inject({ method: "POST", url: "/tua-ngay", headers: { ...bearer(token), "x-the-gioi": String(world) }, payload: { day } });
  expect((await skip(2, 12)).statusCode).toBe(200);
  expect(await days()).toEqual([1, 12]);
  expect((await skip(1, 5)).statusCode).toBe(200);
  expect(await days()).toEqual([5, 12]);
  await sql.query("update lands set opened_at = now() where id = 0");
});
