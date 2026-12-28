import { afterAll, describe, expect, it } from "vitest";
import { createApp } from "../src/app.ts";
import { app, boot, databaseUrl, newAdmin, sql } from "./device.ts";
import { codeAt, stepAt } from "../src/totp.ts";

const KEY = "khoa-cong-quan-tri-dung-de-kiem-thu-123456";
const PASSWORD = "mat-khau-rat-dai-1";
const login = (payload: object, headers: Record<string, string> = {}) => app.admin.inject({ method: "POST", url: "/login", payload, headers });
/** Yêu cầu đi từ internet: Caddy gắn thêm dấu này. */
const outside = (key?: string) => ({ "x-quan-tri-ngoai": "1", ...(key && { "x-khoa-quan-tri": key }) });
async function restart(more: Parameters<typeof boot>[1]) {
  await app.close();
  await boot(1, more);
}

describe("cổng quản trị mở ra ngoài", () => {
  it("chưa đặt khóa thì mọi yêu cầu từ internet bị từ chối, trên máy vẫn gọi được", async () => {
    await restart({});
    expect((await app.admin.inject({ url: "/health", headers: outside() })).statusCode).toBe(403);
    expect((await app.admin.inject({ url: "/health", headers: outside(KEY) })).statusCode).toBe(403);
    expect((await app.admin.inject({ url: "/health" })).statusCode).toBe(200);
  });

  it("đặt khóa rồi thì phải kèm đúng khóa", async () => {
    await restart({ adminApiKey: KEY });
    for (const headers of [outside(), outside("sai"), {}]) expect((await app.admin.inject({ url: "/login", headers })).statusCode).toBe(403);
    expect((await app.admin.inject({ url: "/login", headers: outside(KEY) })).statusCode).toBe(200);
    expect((await app.admin.inject({ url: "/players", headers: outside(KEY) })).statusCode).toBe(401);
  });
});

describe("đăng nhập bằng một mật khẩu đặt sẵn", () => {
  afterAll(async () => { await sql.query("truncate admins cascade"); });

  it("đúng mật khẩu thì vào được, sai thì không, và tài khoản kiểu cũ thôi dùng", async () => {
    await sql.query("truncate admins cascade");
    await restart({ adminPassword: PASSWORD });
    const old = await newAdmin();
    expect((await app.admin.inject({ url: "/login" })).json()).toEqual({ passwordOnly: true });
    expect((await login({ password: "sai-mat-khau-roi" })).statusCode).toBe(401);
    expect((await login({ name: old.name, password: old.password, code: codeAt(old.secret, stepAt(Date.now())) })).statusCode).toBe(401);
    const { token } = (await login({ password: PASSWORD })).json();
    const me = await app.admin.inject({ url: "/me", headers: { authorization: `Bearer ${token}` } });
    expect(me.json()).toEqual({ name: "chu-may-chu" });
  });

  it("bật lại máy chủ vẫn giữ phiên, đổi mật khẩu thì phiên cũ mất", async () => {
    await restart({ adminPassword: PASSWORD });
    const headers = { authorization: `Bearer ${(await login({ password: PASSWORD })).json().token}` };
    await restart({ adminPassword: PASSWORD });
    expect((await app.admin.inject({ url: "/me", headers })).statusCode).toBe(200);
    await restart({ adminPassword: "mat-khau-moi-rat-dai" });
    expect((await app.admin.inject({ url: "/me", headers })).statusCode).toBe(401);
    expect((await login({ password: PASSWORD })).statusCode).toBe(401);
  });

  it("bỏ mật khẩu đặt sẵn thì nó hết tác dụng, kể cả khi gõ kèm tên", async () => {
    await restart({ adminPassword: PASSWORD });
    const headers = { authorization: `Bearer ${(await login({ password: PASSWORD })).json().token}` };
    await restart({});
    expect((await app.admin.inject({ url: "/me", headers })).statusCode).toBe(401);
    expect((await app.admin.inject({ url: "/login" })).json()).toEqual({ passwordOnly: false });
    expect((await login({ password: PASSWORD })).statusCode).toBe(401);
    expect((await login({ name: "chu-may-chu", password: PASSWORD, code: "000000" })).statusCode).toBe(401);
  });

  it("mật khẩu hay khóa quá ngắn thì máy chủ không bật", async () => {
    await expect(createApp({ databaseUrl, adminPassword: "ngan" })).rejects.toThrow("ADMIN_PASSWORD");
    await expect(createApp({ databaseUrl, adminApiKey: "ngan" })).rejects.toThrow("ADMIN_API_KEY");
  });
});
