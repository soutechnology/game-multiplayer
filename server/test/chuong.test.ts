import { describe, expect, it } from "vitest";
import { connect } from "../src/db.ts";
import { noteEvent } from "../src/notices.ts";
import { codeAt, stepAt } from "../src/totp.ts";
import { app, databaseUrl, newAdmin } from "./device.ts";

async function signIn() {
  const { name, password, secret } = await newAdmin();
  const login = (pass: string) => app.admin.inject({ method: "POST", url: "/login", payload: { name, password: pass, code: codeAt(secret, stepAt(Date.now())) } });
  return { name, password, login };
}

describe("chuông báo của trang quản trị", () => {
  it("ghi đăng nhập đúng và sai, không bao giờ giữ mật khẩu, mở chuông rồi thì hết số đỏ", async () => {
    const { name, password, login } = await signIn();
    expect((await login("sai-mat-khau")).statusCode).toBe(401);
    expect((await login("sai-mat-khau")).statusCode).toBe(401);
    const { token } = (await login(password)).json();
    const headers = { authorization: `Bearer ${token}` };
    const read = async () => (await app.admin.inject({ url: "/notices", headers })).json();

    const before = await read();
    const titles = before.rows.map((r: { title: string }) => r.title);
    expect(titles).toContain("Đăng nhập quản trị sai (2 lần)");
    expect(titles).toContain(`${name} đăng nhập trang quản trị`);
    expect(titles).toContain("Máy chủ game vừa bật");
    expect(before.rows.every((r: { to: string }) => r.to.startsWith("/"))).toBe(true);
    expect(JSON.stringify(before)).not.toContain("sai-mat-khau");
    expect(JSON.stringify(before)).not.toContain(password);

    expect((await app.admin.inject({ method: "POST", url: "/notices/seen", headers })).statusCode).toBe(200);
    expect((await read()).unread).toBe(0);
    expect((await app.admin.inject({ url: "/notices" })).statusCode).toBe(401);
  });

  it("chuyện lặp lại sau hơn một giờ thì thành dòng mới, quá một ngày thì xóa", async () => {
    const db = connect(databaseUrl);
    try {
      const rows = () => db.selectFrom("admin_events").select("times").where("title", "=", "Thử").orderBy("id").execute();
      const now = Date.now();
      await noteEvent(db, "he_thong", 2, "Thử", "", now - 100 * 86_400_000);
      await noteEvent(db, "he_thong", 2, "Thử", "", now - 2 * 3_600_000);
      await noteEvent(db, "he_thong", 2, "Thử", "", now);
      await noteEvent(db, "he_thong", 2, "Thử", "", now + 60_000);
      expect(await rows()).toEqual([{ times: 1 }, { times: 2 }]);
    } finally {
      await db.destroy();
    }
  });
});
