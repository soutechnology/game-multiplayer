import { randomUUID } from "node:crypto";
import { beforeEach, describe, expect, it } from "vitest";
import { COUPON_CHOICES, splitItems } from "@game/shared";
import { codeAt, stepAt } from "../src/totp.ts";
import { app, Device, newAdmin, register, sql } from "./device.ts";

beforeEach(async () => { await sql.query("truncate admins, coupons cascade"); });

async function adminCall() {
  const { name, password, secret } = await newAdmin();
  const login = await app.admin.inject({ method: "POST", url: "/login", payload: { name, password, code: codeAt(secret, stepAt(Date.now())) } });
  const headers = { authorization: `Bearer ${login.json().token}` };
  return (method: "GET" | "POST", url: string, payload?: object) => app.admin.inject({ method, url, headers, ...(payload && { payload }) });
}
const coupon = (over: object = {}) => ({ code: "ChaoBan", items: { luong: 500, phut: 30, "manh:su_thi": 3, "vu_khi:tot": 1, nhua_cay: 4 }, maxUses: 100, expiresAt: Date.now() + 86_400_000, note: "Quà PR", ...over });
const redeem = (device: Device, code: string) => device.command({ t: "coupon", code });

describe("mã quà tặng", () => {
  it("nhận đủ các món, mỗi tài khoản một lần, gõ thường hay thừa dấu cách đều được", async () => {
    const call = await adminCall();
    expect((await call("POST", "/coupons", coupon())).json()).toEqual({ code: "CHAOBAN" });
    const device = await Device.join(await register("NhanQua"));
    const before = structuredClone(device.camp);
    expect(await redeem(device, " chao ban ")).toBeNull();
    await device.until(() => device.all("report").length === 1 && device.camp.speedupMinutes === before.speedupMinutes + 30);
    expect(device.camp.leaders.shards.su_thi).toBe(before.leaders.shards.su_thi + 3);
    expect(device.camp.leaders.gear.bag["vu_khi:tot"]).toBe(1);
    expect(device.camp.lore.materials.nhua_cay).toBe((before.lore.materials.nhua_cay ?? 0) + 4);
    expect(device.camp.resources.luong - before.resources.luong).toBeGreaterThan(490);
    expect(device.all("report")[0]!.report).toMatchObject({ kind: "gift", code: "CHAOBAN", note: "Quà PR" });
    expect(await redeem(device, "CHAOBAN")).toBe("Bạn đã nhận quà của mã này rồi.");
    expect((await call("GET", "/coupons")).json()).toMatchObject([{ code: "CHAOBAN", used: 1, active: true }]);
    expect((await call("GET", "/gifts")).json()).toMatchObject([{ player: expect.any(String), playerId: expect.any(String), code: "CHAOBAN", items: { luong: 500, phut: 30, nhua_cay: 4 }, reason: "Nhập mã quà CHAOBAN" }]);
  });

  it("phát được mọi món của game, số lượng lớn tùy ý, qua mã lẫn quà tay", async () => {
    const call = await adminCall();
    const many = 5_000_000_000;
    const items = Object.fromEntries(COUPON_CHOICES.map((c) => [c.id, many]));
    expect((await call("POST", "/coupons", coupon({ code: "TATCA", items }))).statusCode).toBe(200);
    const device = await Device.join(await register("DaiGia"));
    expect(await redeem(device, "TATCA")).toBeNull();
    await device.until(() => device.camp.gems === many);
    expect(device.camp.flames).toMatchObject({ held: many, renameCards: many });
    expect(device.camp.moveOrders).toBeGreaterThanOrEqual(many);
    expect(device.camp.leaders.gear).toMatchObject({ pieces: many, choice: { quy: many }, bag: { "bua:quy": many } });
    expect(device.camp.speedupMinutes).toBeGreaterThanOrEqual(many);

    const { players } = (await call("GET", "/players")).json();
    const { bag, minutes, rest } = splitItems(items);
    const gift = { id: randomUUID(), bag, minutes, items: rest, note: "", reason: "Thử quà lớn" };
    for (let i = 0; i < 2; i++) expect((await call("POST", `/players/${players[0].id}/gifts`, gift)).statusCode).toBe(200);
    await device.until(() => device.camp.gems === 2 * many);
    expect(device.camp.leaders.shards.huyen_thoai).toBe(2 * many);
    const lines = (await call("GET", "/gifts")).json();
    expect(lines.find((g: { id: string }) => g.id === gift.id)).toMatchObject({ minutes: many, items: { ngoc: many, the_doi_ten: many } });
  });

  it("hết lượt, hết hạn hoặc bị tắt thì không nhận được", async () => {
    const call = await adminCall();
    await call("POST", "/coupons", coupon({ code: "MOTLUOT", maxUses: 1 }));
    await call("POST", "/coupons", coupon({ code: "DATAT" }));
    await call("POST", "/coupons", coupon({ code: "HETHAN" }));
    await sql.query("update coupons set expires_at = now() - interval '1 second' where code = 'HETHAN'");
    expect((await call("POST", "/coupons/DATAT", { active: false })).statusCode).toBe(200);
    const [a, b] = [await Device.join(await register("NguoiMot")), await Device.join(await register("NguoiHai"))];
    const both = await Promise.all([redeem(a, "MOTLUOT"), redeem(b, "MOTLUOT")]);
    expect(both.filter((e) => e === null)).toHaveLength(1);
    expect(both.filter((e) => e === "Mã này đã hết lượt nhận.")).toHaveLength(1);
    for (const code of ["DATAT", "HETHAN"]) expect(await redeem(a, code)).toBe("Mã không đúng hoặc không còn dùng được.");
  });

  it("gõ sai nhiều lần thì phải chờ, kể cả khi sau đó gõ đúng", async () => {
    const call = await adminCall();
    await call("POST", "/coupons", coupon());
    const device = await Device.join(await register("DoMa"));
    for (let i = 0; i < 5; i++) expect(await redeem(device, `SAI-${i}${randomUUID().slice(0, 4)}`)).toBe("Mã không đúng hoặc không còn dùng được.");
    expect(await redeem(device, "CHAOBAN")).toMatch("Đợi ít phút");
  });

  it("chỉ quản trị viên tạo được mã, và danh sách vật phẩm có giới hạn", async () => {
    for (const method of ["GET", "POST"] as const) expect((await app.admin.inject({ method, url: "/coupons" })).statusCode).toBe(401);
    const call = await adminCall();
    for (const bad of [{ items: {} }, { items: { khong_co: 5 } }, { items: { luong: 1_000_000_000_001 } }, { items: { go: 0 } }, { code: "a b" }, { code: "Mã" + "QUÀ" }, { expiresAt: Date.now() - 1 }]) {
      expect((await call("POST", "/coupons", coupon(bad))).statusCode, JSON.stringify(bad)).toBe(400);
    }
    expect((await call("POST", "/coupons", coupon({ code: "" }))).json().code).toMatch(/^QUA-[A-Z2-9]{8}$/);
    await call("POST", "/coupons", coupon());
    expect((await call("POST", "/coupons", coupon())).statusCode).toBe(409);
  });
});
