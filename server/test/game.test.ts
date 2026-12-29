import { randomUUID } from "node:crypto";
import { describe, expect, it, vi } from "vitest";
import { ExploredMap, marchAt } from "@game/shared";
import { createApp } from "../src/app.ts";
import { app, boot, databaseUrl, Device, post, beyondStart, reboot, register, sql, terrainNow } from "./device.ts";

describe("tài khoản", () => {
  it("chỉ ghi danh sau khi xác nhận điều khoản hiện hành và xử lý dữ liệu", async () => {
    const user = { name: "DieuKhoan", password: "mat-khau-dai" };
    for (const data of [{}, { terms: "cu", privacy: true }, { terms: "vn-1", privacy: false }]) {
      expect((await post("/api/register", { ...user, ...data })).statusCode).toBe(400);
    }
    expect((await post("/api/register", { ...user, terms: "vn-1", privacy: true })).statusCode).toBe(200);
    const { rows } = await sql.query("select terms_version, terms_accepted_at from accounts where name = $1", [user.name]);
    expect(rows[0]).toMatchObject({ terms_version: "vn-1", terms_accepted_at: expect.any(Date) });
  });
  it("tên mới chỉ nhận chữ không dấu và số, tên có dấu đã tạo từ trước vẫn đăng nhập được", async () => {
    for (const name of ["Mộc Khê", "moc khe", "moc_khe", "moc.khe", "mộckhê"]) {
      expect((await post("/api/register", { terms: "vn-1", privacy: true, name, password: "mat-khau-dai", faction: "sa_lu" })).statusCode, name).toBe(400);
    }
    await register("TenCu1");
    await sql.query("update accounts set name = 'Tên Cũ' where name = 'TenCu1'");
    expect((await post("/api/login", { name: "tên cũ", password: "mat-khau-dai" })).statusCode).toBe(200);
  });

  it("đăng nhập được, không phân biệt hoa thường, sai mật khẩu thì từ chối", async () => {
    await register("MocKhe");
    expect((await post("/api/login", { name: "mockhe", password: "mat-khau-dai" })).statusCode).toBe(200);
    expect((await post("/api/login", { name: "MocKhe", password: "sai-mat-khau" })).statusCode).toBe(401);
    expect((await post("/api/login", { name: "KhongCo", password: "mat-khau-dai" })).statusCode).toBe(401);
    expect((await post("/api/register", { terms: "vn-1", privacy: true, name: "MOCKHE", password: "mat-khau-dai", faction: "sa_lu" })).statusCode).toBe(409);
  });

  it("chặn token giả, tin sai dạng và trang lạ", async () => {
    const fake = new Device();
    await new Promise((resolve) => fake.socket.once("open", resolve));
    fake.send({ t: "hello", token: "gia-mao" });
    await fake.until(() => fake.closeCode === 4401);

    const device = await Device.join(await register("NguoiThu"));
    device.send({ t: "march", unitId: "khong-phai-uuid" });
    await device.until(() => device.closeCode === 4400);

    const foreign = await app.inject({ method: "POST", url: "/api/login", headers: { origin: "https://trang-la.example" }, payload: {} });
    expect(foreign.statusCode).toBe(403);
  });
});

describe("đồng bộ web và điện thoại", () => {
  it("hai thiết bị cùng tài khoản thấy cùng một chuyến đi", async () => {
    const token = await register("HaiTrieu");
    const web = await Device.join(token);
    const phone = await Device.join(token);
    await web.until(() => web.all("devices").at(-1)?.count === 2);

    const scout = web.unit("scout");
    expect(await web.command({ t: "march", unitId: scout.id, x: Math.floor(scout.x) + 20, y: Math.floor(scout.y) })).toBeNull();
    await phone.until(() => phone.unit("scout").march !== null);
    expect(phone.unit("scout")).toEqual(web.unit("scout"));

    // Điện thoại đổi lệnh giữa chừng, web thấy theo.
    expect(await phone.command({ t: "stop", unitId: scout.id })).toBeNull();
    await web.until(() => web.unit("scout").march === null);
    expect(web.unit("scout")).toEqual(phone.unit("scout"));
    expect(web.unit("scout").x).toBeLessThan(scout.x + 20);
  });

  it("gửi trùng lệnh chỉ tính một lần", async () => {
    const device = await Device.join(await register("MangYeu"));
    const scout = device.unit("scout");
    const id = randomUUID();
    const order = { t: "march" as const, id, unitId: scout.id, x: Math.floor(scout.x) + 15, y: Math.floor(scout.y) };
    expect(await device.command(order)).toBeNull();
    const first = device.unit("scout").march;
    expect(await device.command(order)).toBeNull();
    expect(device.unit("scout").march).toEqual(first);
    expect(device.all("unit")).toHaveLength(1);
  });

  it("hai lệnh cùng lúc từ hai máy: cả hai máy kết thúc ở cùng trạng thái", async () => {
    const token = await register("HaiTay");
    const [web, phone] = [await Device.join(token), await Device.join(token)];
    const { id: unitId, x, y } = web.unit("scout");
    await Promise.all([
      web.command({ t: "march", unitId, x: Math.floor(x) + 20, y: Math.floor(y) }),
      phone.command({ t: "march", unitId, x: Math.floor(x) - 20, y: Math.floor(y) }),
    ]);
    await web.until(() => web.all("unit").length === 2);
    await phone.until(() => phone.all("unit").length === 2);
    expect(phone.unit("scout")).toEqual(web.unit("scout"));
  });

  it("không điều khiển được quân của người khác", async () => {
    const a = await Device.join(await register("NguoiA"));
    const b = await Device.join(await register("NguoiB"));
    const scout = a.unit("scout");
    expect(await b.command({ t: "march", unitId: scout.id, x: 0, y: 0 })).toMatch(/Không tìm thấy/);
  });
});

describe("tắt máy chủ giữa chừng", () => {
  it("bật lần đầu được cả khi đồng hồ máy chủ chậm hơn cơ sở dữ liệu", async () => {
    vi.useFakeTimers({ toFake: ["Date"], now: Date.now() - 5_000 });
    try {
      await reboot(() => sql.query("truncate accounts, lands, sites cascade"));
    } finally {
      vi.useRealTimers();
    }
    expect((await post("/api/register", { terms: "vn-1", privacy: true, name: "Nguoidautien", password: "mat-khau-dai", faction: "sa_lu" })).statusCode).toBe(200);
  });

  it("bật lại thì chuyến đi tiếp tục và phần đã khám phá còn nguyên", async () => {
    const token = await register("BenBi");
    const before = await Device.join(token);
    const scout = before.unit("scout");
    await before.command({ t: "march", unitId: scout.id, x: Math.floor(scout.x) + 6, y: Math.floor(scout.y) });
    const march = before.unit("scout").march!;
    before.socket.terminate();
    await app.close();

    await new Promise((resolve) => setTimeout(resolve, Math.max(0, march.arriveAt - Date.now() + 200)));
    await boot();
    const after = await Device.join(token);
    // Mỗi người có hai trinh sát và thứ tự gửi về không cố định, nên tìm theo mã.
    const back = () => after.units.get(scout.id)!;
    await after.until(() => back().march === null);
    expect(back().x).toBeCloseTo(march.path.at(-1)![0]);

    const stored = new ExploredMap();
    for (const row of (await sql.query("select bx, by, bits from explored")).rows) stored.load({ ...row, bits: new Uint8Array(row.bits) });
    for (let t = march.departAt; t <= march.arriveAt; t += 200) {
      const { x, y } = marchAt(march, t);
      expect(stored.hasTile(Math.floor(x), Math.floor(y))).toBe(true);
    }
  });

  it("trinh sát ở xa hơn một chuyến đi vẫn gọi về trại được", async () => {
    const token = await register("LacXa");
    const before = await Device.join(token);
    const { camp } = before.all("welcome")[0]!.player;
    const { id } = before.unit("scout");
    before.socket.terminate();
    // Đẩy trinh sát về phía giữa bản đồ, xa trại hơn 600 ô.
    const share = 1 - 700 / Math.hypot(camp.x, camp.y);
    await reboot(() => sql.query("update units set x = $1, y = $2 where id = $3", [camp.x * share, camp.y * share, id]));
    const after = await Device.join(token);
    const scout = () => after.units.get(id)!;
    expect(Math.hypot(scout().x - camp.x, scout().y - camp.y)).toBeGreaterThan(600);
    expect(await after.command({ t: "march", unitId: id, x: camp.x + 30, y: camp.y })).toMatch(/quá xa/);
    expect(await after.command({ t: "march", unitId: id, x: camp.x, y: camp.y + 2 })).toBeNull();
    await after.until(() => scout().march !== null);
  });

  it("không cho hai máy chủ chạy chung một thế giới", async () => {
    await expect(createApp({ databaseUrl })).rejects.toThrow(/máy chủ khác/);
  });
});

describe("mây xám", () => {
  const wholeMap = { t: "view", x0: -30, y0: -30, x1: 30, y1: 30 };

  it("chỉ gửi địa hình đã khám phá, và gửi thêm khi trinh sát đi", async () => {
    const token = await register("ToMo");
    let device = await Device.join(token);
    device.send(wholeMap);
    await device.until(() => device.all("cells").length > 0);
    const { camp } = device.all("welcome")[0]!.player;
    const cells = () => device.all("cells").flatMap((m) => m.cells);
    const near = cells();
    expect(near.length).toBeGreaterThan(20);
    const beyond = beyondStart((await terrainNow()).terrain, camp, "hai_dang");
    for (const [cx, cy] of near) expect(beyond(cx * 10 + 5, cy * 10 + 5)).toBeLessThan(0);
    // Đặt trinh sát sát mép mây để không phải chờ nó đi hết phần đã mở sẵn.
    const { id } = device.unit("scout");
    await reboot(() => sql.query("update units set x = $1, y = $2 where id = $3", [camp.x + 0.5, camp.y + 58.5, id]));
    device = await Device.join(token);
    device.send(wholeMap);
    await device.until(() => cells().length >= near.length);
    await device.command({ t: "march", unitId: id, x: camp.x, y: camp.y + 80 });
    await device.until(() => cells().length > near.length + 2);
    const keys = cells().map(([cx, cy]) => `${cx},${cy}`);
    expect(new Set(keys).size).toBe(keys.length);
  });

  it("đội quân không đi vào mây, trinh sát thì được", async () => {
    const device = await Device.join(await register("ThanTrong"));
    const { camp } = device.all("welcome")[0]!.player;
    const target = { x: camp.x, y: camp.y + 100 };
    expect(await device.command({ t: "dispatch", troops: { "vach_da:1": 10 }, ...target })).toMatch(/mây che/);
    expect(await device.command({ t: "march", unitId: device.unit("scout").id, ...target })).toBeNull();
  });

  it("chỉ thấy người khác khi ở trong tầm nhìn, và không nhận được điểm đến của họ", async () => {
    const watcher = await Device.join(await register("NguoiGac"));
    const { camp } = watcher.all("welcome")[0]!.player;
    const walkerToken = await register("KhachLa", "sa_lu");
    let walker = await Device.join(walkerToken);
    const scoutId = walker.unit("scout").id;
    await new Promise((resolve) => setTimeout(resolve, 600));
    expect(watcher.all("others")).toEqual([]);

    // Đặt trinh sát lạ ngay ngoài tầm nhìn của trại, rồi cho đi ngang qua.
    walker.socket.terminate();
    watcher.socket.terminate();
    await app.close();
    await sql.query("update units set x = $1, y = $2 where id = $3", [camp.x + 32.5, camp.y + 0.5, scoutId]);
    await boot();
    walker = await Device.join(walkerToken);
    const login = await post("/api/login", { name: "NguoiGac", password: "mat-khau-dai" });
    const guard = await Device.join(login.json().token);
    await new Promise((resolve) => setTimeout(resolve, 600));
    expect(guard.all("others")).toEqual([]);

    await walker.command({ t: "march", unitId: scoutId, x: camp.x - 60, y: camp.y });
    await guard.until(() => guard.all("others").some((m) => m.show.some((e) => e.id === scoutId)));
    const seen = guard.all("others").flatMap((m) => m.show).find((e) => e.id === scoutId)!;
    expect(seen).toMatchObject({ name: walker.all("welcome")[0]!.player.name, kind: "scout" });
    expect(JSON.stringify(guard.log)).not.toContain("KhachLa");
    expect(seen.until - seen.at).toBeLessThanOrEqual(3_000);
    // Tìm cả cặp toạ độ đích. Tìm một con số trong chuỗi thì trại đứng ở x = 65 là trùng với một phần của số khác.
    const goal = [camp.x - 59.5, camp.y + 0.5];
    const holdsGoal = (value: unknown): boolean => {
      if (value === null || typeof value !== "object") return false;
      const inside = Object.values(value);
      return goal.every((n) => inside.includes(n)) || inside.some(holdsGoal);
    };
    expect(holdsGoal(walker.log), "chủ đội thấy được đích của mình").toBe(true);
    expect(holdsGoal(guard.log)).toBe(false);
    expect(Object.keys(seen)).not.toContain("march");

    await walker.command({ t: "march", unitId: scoutId, x: camp.x + 60, y: camp.y });
    await guard.until(() => guard.all("others").some((m) => m.hide.includes(scoutId)));
  });
});
