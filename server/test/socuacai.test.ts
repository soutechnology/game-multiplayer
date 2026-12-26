import { describe, expect, it } from "vitest";
import { WATCH, WHY, changesOf, spikesOf, strayGains, type SuspicionLine } from "@game/shared";
import { steadiness } from "../src/ledger.ts";
import { fullStory } from "../src/ledgerRead.ts";
import { connect } from "../src/db.ts";
import { codeAt, stepAt } from "../src/totp.ts";
import { Device, app, crowd, crooked, databaseUrl, login, newAdmin, reboot, register, restart, sql } from "./device.ts";

const idOf = (device: Device) => device.all("welcome")[0]!.player.id;
const book = async (id: string) => (await sql.query("select why, other_id, command_id, up, down, changes, remains, detail from ledger where player_id = $1 order by id", [id])).rows;

async function admin() {
  const { name, password, secret } = await newAdmin();
  const { token } = (await app.admin.inject({ method: "POST", url: "/login", payload: { name, password, code: codeAt(secret, stepAt(Date.now())) } })).json();
  return async (url: string, payload?: object) => (await app.admin.inject({ method: payload ? "POST" : "GET", url, ...(payload && { payload }), headers: { authorization: `Bearer ${token}` } })).json();
}
const signs = async (ask: Awaited<ReturnType<typeof admin>>): Promise<SuspicionLine[]> => (await ask("/signs")).rows;

describe("sổ của cải", () => {
  it("mỗi lần tiêu, luyện xong đều có một dòng nói rõ vì việc gì và còn lại bao nhiêu", async () => {
    const [an] = await crowd(3_000, ["Anh", "sa_lu"]) as [Device];
    const soldiers = Object.values(an.camp.troops).reduce((a, b) => a + b, 0);
    expect(await an.command({ t: "train", barracks: "trai_bo", branch: "sao_vot", tier: 1, count: 20 })).toBeNull();
    await expect.poll(async () => (await book(idOf(an))).length).toBeGreaterThanOrEqual(2);
    const [paid, done] = await book(idOf(an));
    expect(paid).toMatchObject({ why: "train", other_id: null, detail: { branch: "sao_vot", tier: 1, count: 20 }, remains: { linh: soldiers } });
    expect(paid.command_id).toMatch(/^[0-9a-f-]{36}$/);
    expect(paid.down).toBeGreaterThan(0);
    expect(paid.up).toBe(0);
    expect(done).toMatchObject({ why: "viec_xong", command_id: null, changes: { "linh:sao_vot:1": 20 }, remains: { linh: soldiers + 20 } });
  });

  it("lệnh bị từ chối không để lại dòng nào", async () => {
    const an = await Device.join(await register("Anh"));
    expect(await an.command({ t: "train", barracks: "trai_bo", branch: "sao_vot", tier: 1, count: 20 })).not.toBeNull();
    expect(await book(idOf(an))).toEqual([]);
  });

  it("viện trợ ghi cả hai đầu, và trang quản trị đọc được", async () => {
    const [an, binh] = await crowd(1, ["Anh", "sa_lu"], ["Bình", "sa_lu"]) as [Device, Device];
    expect(await an.command({ t: "allyCreate", name: "Gió Lớn", tag: "GIO", color: 1 })).toBeNull();
    await an.until(() => an.all("alliance").at(-1)?.state != null);
    const ally = an.all("alliance").at(-1)!.state!.id;
    expect(await binh.command({ t: "allyJoin", ally })).toBeNull();
    expect(await an.command({ t: "allyAid", player: idOf(binh), bag: { go: 10_000 } })).toBeNull();
    await restart(() => sql.query("update aid set arrive_at = now()"));
    await expect.poll(async () => (await book(idOf(binh))).some((l) => l.why === "nhan_vien_tro")).toBe(true);
    expect((await book(idOf(an))).at(-1)).toMatchObject({ why: "allyAid", other_id: idOf(binh), changes: { go: -10_000 } });
    expect((await book(idOf(binh))).at(-1)).toMatchObject({ why: "nhan_vien_tro", other_id: idOf(an), changes: { go: 9_500 } });

    const ask = await admin();
    const page = await ask(`/players/${idOf(binh)}/ledger?nhom=cua_cai`);
    expect(page.lines[0]).toMatchObject({ why: "nhan_vien_tro", other: { name: "Anh" }, changes: { go: 9_500 } });
    expect((await ask(`/players/${idOf(binh)}/ledger?nhom=linh`)).lines).toEqual([]);
    expect((await ask(`/players/${idOf(binh)}/ledger?truoc=${page.lines[0].id}`)).lines.every((l: { id: string }) => Number(l.id) < Number(page.lines[0].id))).toBe(true);
    const file = await ask(`/players/${idOf(an)}/dossier`);
    expect(file.partners).toMatchObject([{ name: "Bình", got: 0, sameNetwork: true }]);
    expect(file.partners[0].given).toBeGreaterThan(0);
    expect(file.neighbours).toMatchObject([{ name: "Bình" }]);
    expect(file.days[0]).toMatchObject({ commands: 2, halfHours: 1 });
    const world = await ask("/economy?ngay=7");
    expect(world.rows).toContainEqual(expect.objectContaining({ why: "allyAid", item: "go", up: 0, down: 10_000 }));
    expect(JSON.stringify(await sql.query("select * from player_networks").then((r) => r.rows))).not.toMatch(/127\.0\.0\.1/);

    const db = connect(databaseUrl);
    const story = await fullStory(db, idOf(binh)).finally(() => db.destroy());
    expect(story.so_cua_cai[0]).toMatchObject({ viec: "Nhận viện trợ", ben_kia: "Anh", tang_giam: { Gỗ: 9_500 } });
  });
});

describe("dò gian lận", () => {
  it("sửa thẳng cơ sở dữ liệu thì bị phát hiện ngay lần đổi kế tiếp", async () => {
    crooked.yes = true;
    const [an] = await crowd(1, ["Anh", "sa_lu"]) as [Device];
    expect(await an.command({ t: "train", barracks: "trai_bo", branch: "sao_vot", tier: 1, count: 20 })).toBeNull();
    await restart(() => sql.query("update camps set speedup_minutes = speedup_minutes + 5000, wood = wood + 900000"));
    await login("Anh");
    const ask = await admin();
    const [sign] = await signs(ask);
    expect(sign).toMatchObject({ kind: "so_khong_khop", level: 3, player: "Anh", times: 1 });
    expect(Object.keys((sign!.facts as { lech: object }).lech).sort()).toEqual(["go", "phut"]);
    expect(await ask("/inbox")).toMatchObject({ signs: 1 });
    // Tiêu thêm một lần nữa, dòng mới này bình thường nên không bị tô.
    expect((await ask(`/players/${idOf(an)}/ledger`)).lines.filter((l: { at: number }) => l.at !== sign!.lastAt).every((l: { odd: string[] }) => l.odd.length === 0)).toBe(true);
    expect(await ask(`/signs/${sign!.id}`, { note: "Tự sửa để thử" })).toEqual({ ok: true });
    expect(await ask(`/signs/${sign!.id}`, { note: "" })).toMatchObject({ error: expect.stringMatching(/đã có người xem/) });
    expect(await signs(ask)).toEqual([]);
    expect((await ask("/signs?xong=1")).rows).toMatchObject([{ closedBy: "chu-game", note: "Tự sửa để thử" }]);
  });

  it("một người dồn của cho người khác, chung mạng thì nặng hơn, xem xong thì thôi báo", async () => {
    crooked.yes = true;
    const [an, binh] = await crowd(1, ["Anh", "sa_lu"], ["Bình", "sa_lu"]) as [Device, Device];
    await sql.query("insert into ledger (player_id, at, why, other_id, up, down, changes, remains) select $1, now() - n * interval '1 day', 'nhan_vien_tro', $2, 400000, 0, '{\"go\": 400000}', '{}' from generate_series(1, 5) n", [idOf(binh), idOf(an)]);
    const ask = await admin();
    expect(await ask("/signs/scan", {})).toEqual({ waiting: 1 });
    const [sign] = await signs(ask);
    expect(sign).toMatchObject({ kind: "don_cua", level: 3, player: "Anh", other: { name: "Bình" }, facts: { da_dua: 2_000_000, nhan_lai: 0, so_lan: 5, chung_mang: true } });
    // Cả hai người đều thấy đúng các dòng đưa của là đáng ngờ, xem xong thì trở lại bình thường.
    await sql.query("insert into ledger (player_id, at, why, up, down, changes, remains) values ($1, now(), 'claim', 100, 0, '{\"go\": 100}', '{}')", [idOf(binh)]);
    const lines = async (query = "") => (await ask(`/players/${idOf(binh)}/ledger${query}`)).lines.map((l: { why: string; odd: string[] }) => [l.why, l.odd]);
    expect(await lines()).toEqual([["claim", []], ...Array(5).fill(["nhan_vien_tro", ["don_cua"]])]);
    expect(await lines("?la=1")).toEqual(Array(5).fill(["nhan_vien_tro", ["don_cua"]]));
    expect((await ask(`/players/${idOf(an)}/ledger?la=1`)).lines).toEqual([]);
    await ask(`/signs/${sign!.id}`, { note: "Hai anh em" });
    expect(await lines("?la=1")).toEqual([]);
    expect(await ask("/signs/scan", {})).toEqual({ waiting: 0 });
  });

  it("gửi tin mà game không bao giờ gửi thì bị ghi lại", async () => {
    const token = await register("Tò Mò");
    for (let i = 0; i < WATCH.broken; i++) {
      const device = await Device.join(token);
      device.send({ t: "cho_tao_vang", so: 999 });
      await device.until(() => device.closeCode === 4400);
    }
    const ask = await admin();
    await ask("/signs/scan", {});
    expect(await signs(ask)).toMatchObject([{ kind: "goi_tin_hong", player: "Tò Mò", facts: { so_tin_hong_hom_nay: 3 } }]);
  });

  it("phân biệt được máy bấm và người bấm", () => {
    const from = (gap: (i: number) => number) => { let at = 0; return Array.from({ length: 140 }, (_, i) => (at += gap(i))); };
    expect(steadiness(from(() => 30_000))).toMatchObject({ phan_tram_deu: 100, cach_nhau_giay: 30 });
    expect(steadiness(from((i) => 3_000 + ((i * 7_919) % 40_000)))).toBeNull();
    expect(steadiness(from(() => 30_000).slice(0, 50))).toBeNull();
  });

  it("dòng làm bằng chứng của từng loại dấu hiệu", async () => {
    crooked.yes = true;
    const an = await Device.join(await register("Anh"));
    const at = new Date(Date.now() - 60_000);
    const put = (why: string, up: number, changes: object) => sql.query("insert into ledger (player_id, at, why, up, down, changes, remains) values ($1, $2, $3, $4, 0, $5, '{}')", [idOf(an), at, why, up, JSON.stringify(changes)]);
    const sign = (kind: string, facts: object) => sql.query("insert into suspicions (id, player_id, kind, level, facts, first_at, last_at, times) values (gen_random_uuid(), $1, $2, 3, $3, $4, $4, 1)", [idOf(an), kind, JSON.stringify(facts), at]);
    await put("train", 500, { go: 500 });
    await put("train", 0, { go: -500 });
    await put("danh_thu", 900_000, { go: 900_000 });
    await put("danh_thu", 900, { go: 900 });
    await sign("tang_sai_cho", { viec: "train", tang: { go: 500 } });
    await sign("tang_qua_lon", { viec: "danh_thu", diem: 900_000, so_chuyen: 60, tang: { go: 900_000 } });
    await sign("bam_deu", { so_lenh: 150, cach_nhau_giay: 42, phan_tram_deu: 91 });
    const ask = await admin();
    const odd = async () => (await ask(`/players/${idOf(an)}/ledger`)).lines.map((l: { why: string; odd: string[] }) => [l.why, l.odd]);
    expect(await odd()).toEqual([["danh_thu", []], ["danh_thu", ["tang_qua_lon"]], ["train", []], ["train", ["tang_sai_cho"]]]);
    await sign("giau_nhanh", { diem_hom_nay: 1_000_000, nguoi_o_giua: 100, so_nguoi_so_sanh: 12 });
    expect((await odd())[1][1].sort()).toEqual(["giau_nhanh", "tang_qua_lon"]);
  });

  it("chỉ ra ai được nhiều nhất nhờ một việc trong một ngày", async () => {
    const [an, binh] = [await Device.join(await register("Anh")), await Device.join(await register("Bình"))];
    const day = (id: string, up: object) => sql.query("insert into player_days (player_id, day, up, down, soldiers_up, soldiers_down, commands, refused, broken, half_hours) values ($1, '2026-01-05', $2, '{}', 0, 0, 0, 0, 0, repeat('0', 48))", [id, JSON.stringify(up)]);
    await day(idOf(an), { claim: 500, qua: 9_000 });
    await day(idOf(binh), { claim: 700 });
    const ask = await admin();
    expect(await ask("/economy/gainers?ngay=2026-01-05&viec=claim")).toMatchObject([{ name: "Bình", gained: 700 }, { name: "Anh", gained: 500 }]);
    expect(await ask("/economy/gainers?ngay=2026-01-06&viec=claim")).toEqual([]);
  });

  it("chỉ báo ngày cao vọt khi có đủ ngày để so", () => {
    expect(spikesOf([10, 12, 11, 90])).toEqual([{ at: 3, value: 90, usual: 11 }]);
    expect(spikesOf([10, 12, 11, 30])).toEqual([]);
    expect(spikesOf([10, 0, 90])).toEqual([]);
  });

  it("việc nào không thể làm tăng thứ gì thì tăng là báo", () => {
    expect(strayGains("train", changesOf({ go: 100 }, { go: 900 }))).toEqual({ go: 800 });
    expect(strayGains("claim", changesOf({ go: 100 }, { go: 900, "linh:sao_vot:1": 5 }))).toEqual({ "linh:sao_vot:1": 5 });
    expect(strayGains("qua", changesOf({}, { go: 900, phut: 60 }))).toEqual({});
  });

  it("việc nào trong sổ cũng có tên tiếng Việt", async () => {
    for (const [why, info] of Object.entries(WHY)) expect(info!.name, why).toMatch(/^\p{Lu}/u);
  });
});
