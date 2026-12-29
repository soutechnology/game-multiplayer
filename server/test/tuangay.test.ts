import { describe, expect, it } from "vitest";
import { app, boot, newAdmin, sql } from "./device.ts";
import { codeAt, stepAt } from "../src/totp.ts";

const DAY = 86_400_000;

describe("tua ngày máy chủ", () => {
  it("lùi giờ mở, mở vành tới hạn, giữ nguyên sau khi bật lại và không tua lùi", async () => {
    const admin = await newAdmin();
    const signed = await app.admin.inject({ method: "POST", url: "/login", payload: { name: admin.name, password: admin.password, code: codeAt(admin.secret, stepAt(Date.now())) } });
    const headers = { authorization: `Bearer ${signed.json().token}` };
    const skip = (day: number) => app.admin.inject({ method: "POST", url: "/tua-ngay", payload: { day }, headers });
    const age = async () => (await app.admin.inject({ url: "/settings", headers })).json().age as number;
    const before = Math.floor(await age()) + 1;
    const target = before + 30;

    expect((await skip(target)).statusCode).toBe(200);
    expect(Math.floor(await age()) + 1).toBe(target);
    const { rows } = await sql.query("select opened_at from lands where id = 0");
    expect(Date.now() - rows[0].opened_at.getTime()).toBeGreaterThanOrEqual(30 * DAY);
    expect((await skip(target)).statusCode).toBe(409);
    expect((await skip(target - 1)).statusCode).toBe(409);

    await app.close();
    await boot(1);
    expect(Math.floor(await age()) + 1).toBe(target);
    await sql.query("update lands set opened_at = now() where id = 0");
  });
});
