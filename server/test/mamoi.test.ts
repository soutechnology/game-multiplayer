import { beforeEach, describe, expect, it } from "vitest";
import { INVITE_GONE, INVITE_NEEDED, INVITE_WRONG, NAME_TAKEN } from "@game/shared";
import { codeAt, stepAt } from "../src/totp.ts";
import { app, boot, Device, newAdmin, post, register, sql } from "./device.ts";

// Các bài khác tắt cổng mã mời, ở đây bật lại.
beforeEach(async () => {
  await app.close();
  await boot(1, { inviteGate: true, gateSweepMs: 200 });
  await sql.query("truncate admins, invite_codes cascade");
  await sql.query("update invite_gate set required = true");
});

async function adminCall() {
  const { name, password, secret } = await newAdmin();
  const login = await app.admin.inject({ method: "POST", url: "/login", payload: { name, password, code: codeAt(secret, stepAt(Date.now())) } });
  const headers = { authorization: `Bearer ${login.json().token}` };
  return (method: "GET" | "POST", url: string, payload?: object) => app.admin.inject({ method, url, headers, ...(payload && { payload }) });
}
const login = (name: string, invite?: string) => post("/api/login", { name, password: "mat-khau-dai", ...(invite && { invite }) });
const join = (name: string, invite?: string) => post("/api/register", { terms: "vn-1", privacy: true, name, password: "mat-khau-dai", ...(invite && { invite }) });

describe("mã mời chơi thử", () => {
  it("không có mã hoặc mã sai thì không ghi danh được, mỗi mã dùng đúng số lượt", async () => {
    const call = await adminCall();
    const [code] = (await call("POST", "/moi", { count: 1, maxUses: 1, note: "bạn thân" })).json().codes;
    expect((await app.inject({ url: "/api/opening" })).json()).toMatchObject({ invite: true });
    expect((await join("KhongMa")).json()).toEqual({ error: INVITE_NEEDED });
    expect((await join("SaiMa", "MOI-SAI")).json()).toEqual({ error: INVITE_WRONG });
    const both = await Promise.all([join("MoiMot", code.toLowerCase()), join("MoiHai", code)]);
    expect(both.map((r) => r.statusCode).sort()).toEqual([200, 409]);
    expect((await call("GET", "/moi")).json()).toMatchObject({ required: true, codes: [{ code, usedBy: [expect.stringMatching(/^Moi/)] }] });
  });

  it("ghi danh không thành thì trả lại lượt, mã bị tắt thì không dùng được", async () => {
    const call = await adminCall();
    const [code] = (await call("POST", "/moi", { count: 1, maxUses: 2, note: "" })).json().codes;
    expect((await join("TrungTen", code)).statusCode).toBe(200);
    expect((await join("trungten", code)).json()).toEqual({ error: NAME_TAKEN });
    expect((await call("GET", "/moi")).json().codes[0].usedBy).toEqual(["TrungTen"]);
    await call("POST", `/moi/${code}`, { active: false });
    expect((await join("DenSau", code)).json()).toEqual({ error: INVITE_WRONG });
  });

  it("tài khoản cũ cũng phải nhập mã, chỉ một lần", async () => {
    const call = await adminCall();
    await call("POST", "/moi/cong-tac", { required: false });
    const token = await register("NguoiCu");
    await call("POST", "/moi/cong-tac", { required: true });
    const old = new Device();
    await new Promise((resolve) => old.socket.once("open", resolve));
    old.send({ t: "hello", token });
    await old.until(() => old.closeCode === 4401);
    expect((await login("NguoiCu")).json()).toEqual({ error: INVITE_NEEDED });
    const [code] = (await call("POST", "/moi", { count: 1, maxUses: 1, note: "" })).json().codes;
    expect((await login("NguoiCu", code)).statusCode).toBe(200);
    expect((await login("NguoiCu")).statusCode).toBe(200);
  });

  it("tắt mã thì người đang chơi bị đẩy ra và không vào lại được, mã khác thì vào lại", async () => {
    const call = await adminCall();
    const [first, second] = (await call("POST", "/moi", { count: 2, maxUses: 1, note: "" })).json().codes;
    const token = (await post("/api/register", { terms: "vn-1", privacy: true, name: "BiThu", password: "mat-khau-dai", faction: "hai_dang", invite: first })).json().token;
    const device = await Device.join(token);
    await call("POST", `/moi/${first}`, { active: false });
    await device.until(() => device.closeCode === 4401);
    expect(device.all("bye")[0]!.text).toBe(INVITE_GONE);
    expect((await login("BiThu")).json()).toEqual({ error: INVITE_NEEDED });
    expect((await login("BiThu", first)).json()).toEqual({ error: INVITE_WRONG });
    expect((await login("BiThu", second)).statusCode).toBe(200);
  });

  it("cổng ngoài chỉ cho mã còn bật đi qua, và không tính lượt", async () => {
    const call = await adminCall();
    const [code] = (await call("POST", "/moi", { count: 1, maxUses: 1, note: "" })).json().codes;
    const knock = (typed: string) => post("/api/gate", { code: typed });
    expect((await knock("MOI-SAI")).json()).toEqual({ error: INVITE_WRONG });
    expect((await knock(code.toLowerCase())).statusCode).toBe(200);
    expect((await call("GET", "/moi")).json().codes[0].usedBy).toEqual([]);
    await call("POST", `/moi/${code}`, { active: false });
    expect((await knock(code)).statusCode).toBe(409);
  });

  it("chỉ quản trị viên xem, tạo và bật tắt được", async () => {
    for (const url of ["/moi", "/moi/cong-tac"]) expect((await app.admin.inject({ method: "POST", url, payload: {} })).statusCode).toBe(401);
    expect((await app.admin.inject({ url: "/moi" })).statusCode).toBe(401);
  });
});
