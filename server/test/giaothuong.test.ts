import { randomUUID } from "node:crypto";
import { describe, expect, it } from "vitest";
import { RANKS, rankWeek, weekStart, type RankBoard, type RankRow, type TradeState, type TradeView } from "@game/shared";
import { app, Device, reboot, register, sql } from "./device.ts";

const RICH = "update accounts set nickname = 'Tộc ' || name; update camps set food = 5000000, wood = 5000000, stone = 5000000, flint = 100000, people = 0, craft = jsonb_set(craft, '{ranks,quay_quan}', '18')";
const state = (d: Device): TradeState => d.all("trade").at(-1)!.state;
const idOf = (d: Device) => d.all("welcome")[0]!.player.id;
const notes = (d: Device): string[] => [...d.all("welcome").flatMap((m) => m.reports), ...d.all("report").map((m) => m.report)].flatMap((r) => (r.kind === "note" ? [r.text] : []));

async function crowd(pace: number, ...names: string[]): Promise<Device[]> {
  const tokens: string[] = [];
  for (const [i, name] of names.entries()) tokens.push(await register(name, i % 2 ? "lam_uoc" : "sa_lu"));
  await reboot(() => sql.query(RICH), pace);
  return Promise.all(tokens.map((t) => Device.join(t)));
}
async function login(name: string): Promise<Device> {
  const response = await app.inject({ method: "POST", url: "/api/login", payload: { name, password: "mat-khau-dai" }, remoteAddress: `10.2.${Math.floor(Math.random() * 255)}.${Math.floor(Math.random() * 255)}` });
  return Device.join(response.json().token);
}
async function market(d: Device): Promise<TradeView[]> {
  const before = d.all("market").length;
  d.send({ t: "market" });
  await d.until(() => d.all("market").length > before);
  return d.all("market").at(-1)!.list;
}
async function ranks(d: Device, board: RankBoard, faction: string | null = null): Promise<{ rows: RankRow[]; mine: RankRow | null }> {
  const before = d.all("ranks").length;
  d.send({ t: "ranks", board, faction });
  await d.until(() => d.all("ranks").length > before);
  return d.all("ranks").at(-1)!;
}
/** An rao một hiệp định và Bình ký. */
async function sign(an: Device, binh: Device, days: number): Promise<string> {
  expect(await an.command({ t: "tradeOffer", give: { go: 3_000 }, want: { da: 2_000 }, days })).toBeNull();
  const { id } = (await market(binh))[0]!;
  expect(await binh.command({ t: "tradeAccept", trade: id })).toBeNull();
  await an.until(() => state(an).pacts.length === 1);
  return id;
}

describe("đổi hàng một lần", () => {
  it("rao ở chợ thì giữ hàng ngay, khác phe nhận được, hai bên có hàng ngay và mất phí 20%", async () => {
    const [an, binh, chi] = await crowd(1, "Anh", "Binh", "Chi") as [Device, Device, Device];
    const offer = { t: "tradeOffer" as const, id: randomUUID(), give: { go: 3_000 }, want: { da: 2_000 }, days: 1 };
    const before = an.camp.resources.go;
    expect(await an.command(offer)).toBeNull();
    expect(await an.command(offer)).toBeNull();
    expect(state(an).offers).toHaveLength(1);
    expect(an.camp.resources.go).toBeLessThan(before - 2_900);
    expect(await market(an)).toHaveLength(0);
    const [seen] = await market(binh);
    expect(seen).toMatchObject({ from: { name: "Tộc Anh", marked: false }, to: null, give: { go: 3_000 }, deposit: {} });

    expect(await an.command({ t: "tradeAccept", trade: seen!.id })).toMatch(/chính bạn/);
    const accept = { t: "tradeAccept" as const, id: randomUUID(), trade: seen!.id };
    expect(await binh.command(accept)).toBeNull();
    expect(await binh.command(accept)).toBeNull();
    expect(await chi.command({ t: "tradeAccept", trade: seen!.id })).toMatch(/không còn/);
    await an.until(() => notes(an).some((n) => /Tộc Binh đã nhận tin rao/.test(n)));
    expect(state(an)).toMatchObject({ offers: [], pacts: [] });
    // Đổi tay ngay: không có đoàn hàng nào lên đường.
    expect((await sql.query("select 1 from convoys")).rowCount).toBe(0);
    await expect.poll(() => Math.round(an.camp.resources.da)).toBe(5_000_000 + 1_600);
    expect(Math.round(binh.camp.resources.go)).toBe(5_000_000 + 2_400);
    expect(Math.round(binh.camp.resources.da)).toBe(5_000_000 - 2_000);
    // Sổ ghi đúng người ở đầu bên kia, không báo được thêm của vô lý.
    const ledger = await sql.query("select count(*)::int as n from ledger where why = 'tradeAccept' and other_id is not null and up > 0");
    expect(ledger.rows[0].n).toBe(2);
    expect((await sql.query("select 1 from suspicions")).rowCount).toBe(0);
  });

  it("phí chợ lấy theo cài đặt của máy chủ", async () => {
    const [an, binh] = await crowd(1, "Anh", "Binh") as [Device, Device];
    await reboot(() => sql.query(`insert into server_settings (key, value, updated_at) values ('cho', '{"phi": 0.1}', now())`));
    const [an2, binh2] = await Promise.all(["Anh", "Binh"].map(login)) as [Device, Device];
    expect(state(an2).fee).toBe(0.1);
    expect(await an2.command({ t: "tradeOffer", give: { go: 3_000 }, want: { da: 2_000 }, days: 1 })).toBeNull();
    expect(await binh2.command({ t: "tradeAccept", trade: (await market(binh2))[0]!.id })).toBeNull();
    await expect.poll(() => Math.round(binh2.camp.resources.go)).toBe(5_000_000 + 2_700);
  });

  it("đoàn hàng đi dở từ bản cũ và lời gửi riêng cũ được giải quyết ngay khi mở máy chủ", async () => {
    const [an] = await crowd(1, "Anh", "Binh") as [Device, Device];
    const start = an.camp.resources.go;
    expect(await an.command({ t: "tradeOffer", give: { go: 3_000 }, want: { da: 2_000 }, days: 1 })).toBeNull();
    await reboot(async () => {
      const id = async (name: string) => (await sql.query("select id from accounts where name = $1", [name])).rows[0].id as string;
      await sql.query("update trades set to_id = $1", [await id("Binh")]);
      await sql.query("insert into convoys (id, from_id, to_id, bag, arrive_at, march) values ($1, $2, $3, $4, $5, null)",
        [randomUUID(), await id("Anh"), await id("Binh"), JSON.stringify({ go: 1_000 }), new Date(Date.now() + 3_600_000)]);
    });
    const [an2, binh2] = await Promise.all(["Anh", "Binh"].map(login)) as [Device, Device];
    await an2.until(() => notes(an2).some((n) => /lời gửi riêng đã được rút/.test(n)));
    await binh2.until(() => notes(binh2).some((n) => /đổi với Tộc Anh đã tới/.test(n)));
    expect(an2.camp.resources.go).toBeGreaterThanOrEqual(start);
    await expect.poll(() => Math.round(binh2.camp.resources.go)).toBe(5_001_000);
    expect((await sql.query("select 1 from convoys")).rowCount).toBe(0);
    expect((await sql.query("select 1 from trades")).rowCount).toBe(0);
  });

  it("số lượng tùy ý trong số đang có; trại còn nhỏ thì chưa đổi được; người đã chặn mình không thấy tin", async () => {
    const [an, binh] = await crowd(1, "Anh", "Binh") as [Device, Device];
    const base = { t: "tradeOffer" as const, give: { go: 3_000 }, want: { da: 2_000 }, days: 1 };
    expect(await an.command({ ...base, give: { go: 6_000_000 } })).toMatch(/không đủ hàng/);
    // Lệch giá bao nhiêu cũng được, và không còn mức trần trong ngày.
    expect(await an.command({ ...base, give: { go: 2_000_000 }, want: { da: 1 } })).toBeNull();
    expect(await binh.command({ t: "tradeAccept", trade: (await market(binh))[0]!.id })).toBeNull();
    await expect.poll(() => Math.round(binh.camp.resources.go)).toBe(5_000_000 + 1_600_000);
    expect(await an.command(base)).toBeNull();
    // Người đã chặn mình thì không thấy tin của mình.
    expect(await binh.command({ t: "block", player: idOf(an), on: true })).toBeNull();
    expect(await market(binh)).toHaveLength(0);

    await reboot(() => sql.query("update camps set craft = jsonb_set(craft, '{ranks,quay_quan}', '3')"));
    const small = await login("Binh");
    expect(await small.command(base)).toMatch(/Bậc Trại 4/);
  });

  it("gỡ tin và hết hạn đều trả lại đủ hàng cùng tiền cọc", async () => {
    const [an, binh] = await crowd(1, "Anh", "Binh") as [Device, Device];
    const start = an.camp.resources;
    const offer = { t: "tradeOffer" as const, give: { go: 3_000 }, want: { da: 2_000 }, days: 3 };
    expect(await an.command(offer)).toBeNull();
    expect(an.camp.resources.luong).toBeLessThan(start.luong);
    const { id } = (await market(binh))[0]!;
    expect(await binh.command({ t: "tradeDrop", trade: id })).toMatch(/không còn/);
    expect(await an.command({ t: "tradeDrop", trade: id })).toBeNull();
    expect(an.camp.resources.go).toBeGreaterThanOrEqual(start.go);
    expect(an.camp.resources.luong).toBeGreaterThan(start.luong - 5);

    expect(await an.command({ ...offer, days: 1 })).toBeNull();
    await reboot(() => sql.query("update trades set next_at = now()"));
    const back = await login("Anh");
    await back.until(() => notes(back).some((n) => /hết hạn/.test(n)));
    expect(back.camp.resources.go).toBeGreaterThanOrEqual(start.go);
    expect((await sql.query("select 1 from trades")).rowCount).toBe(0);
  });
});

describe("hiệp định giao thương", () => {
  it("mỗi ngày tự đổi một lần, đủ số lần thì trả cọc cho cả hai", async () => {
    const [an, binh] = await crowd(20_000, "Anh", "Binh") as [Device, Device];
    await sign(an, binh, 3);
    await an.until(() => notes(an).some((n) => /đã đổi đủ 3 lần/.test(n)), 20_000);
    expect(state(an)).toMatchObject({ pacts: [], markUntil: null });

    const [an2, binh2] = await Promise.all(["Anh", "Binh"].map(login)) as [Device, Device];
    // Ba lần trả 3.000 gỗ, tiền cọc đã về nên không mất gì thêm.
    expect(Math.round(an2.camp.resources.go)).toBe(5_000_000 - 9_000);
    expect(Math.round(an2.camp.resources.da)).toBe(5_000_000 + 4_800);
    expect(Math.round(binh2.camp.resources.go)).toBe(5_000_000 + 7_200);
  }, 45_000);

  it("hủy ngang thì mất cọc cho bên kia, mang dấu, mất phí gấp đôi và chưa ký được hiệp định mới", async () => {
    const [an, binh] = await crowd(1, "Anh", "Binh") as [Device, Device];
    const id = await sign(an, binh, 3);
    const deposit = state(an).pacts[0]!.deposit.luong!;
    const [mine, theirs] = [an.camp.resources.luong, binh.camp.resources.luong];
    expect(await an.command({ t: "tradeEnd", trade: id, now: true })).toBeNull();
    await binh.until(() => notes(binh).some((n) => /Anh đã hủy ngang/.test(n)));
    expect(binh.camp.resources.luong).toBeGreaterThan(theirs + deposit * 2 - 5);
    expect(an.camp.resources.luong).toBeLessThan(mine + 5);
    expect(state(an).markUntil).toBeGreaterThan(Date.now());
    expect(await an.command({ t: "tradeOffer", give: { go: 300 }, want: { da: 200 }, days: 2 })).toMatch(/Dấu Bội Ước/);
    expect(await an.command({ t: "tradeOffer", give: { go: 300 }, want: { da: 200 }, days: 1 })).toBeNull();
    const [seen] = await market(binh);
    expect(seen!.from.marked).toBe(true);
    const stone = an.camp.resources.da;
    expect(await binh.command({ t: "tradeAccept", trade: seen!.id })).toBeNull();
    // Anh đang mang dấu nên chỉ nhận 120 trong số 200 đá.
    await expect.poll(() => an.camp.resources.da - stone).toBeCloseTo(120, 0);

    await reboot(() => sql.query("update trade_marks set until = now()"));
    const free = await login("Anh");
    expect(state(free).markUntil).toBeNull();
  });

  it("báo trước thì không bị phạt và hai bên lấy lại cọc", async () => {
    const [an, binh] = await crowd(1, "Anh", "Binh") as [Device, Device];
    const id = await sign(an, binh, 3);
    expect(await an.command({ t: "tradeEnd", trade: id, now: false })).toBeNull();
    expect(await binh.command({ t: "tradeEnd", trade: id, now: false })).toMatch(/báo trước rồi/);
    await reboot(() => sql.query("update trades set ends_at = now()"));
    const [an2, binh2] = await Promise.all(["Anh", "Binh"].map(login)) as [Device, Device];
    for (const d of [an2, binh2]) {
      await d.until(() => notes(d).some((n) => /kết thúc như báo trước/.test(n)));
      expect(state(d)).toMatchObject({ pacts: [], markUntil: null });
      expect(d.camp.resources.luong).toBeGreaterThan(5_000_000 - 100);
    }
  });

  it("thiếu hàng thì được báo và có giờ gom, quá giờ mới tính là bội ước", async () => {
    const [an, binh] = await crowd(1, "Anh", "Binh") as [Device, Device];
    await sign(an, binh, 3);
    await reboot(async () => {
      await sql.query("update trades set next_at = now()");
      await sql.query("update camps set stone = 0 where player_id = (select id from accounts where name = 'Binh')");
    });
    const late = await login("Binh");
    await late.until(() => state(late).pacts[0]?.lateUntil != null);
    expect(notes(late).some((n) => /thiếu hàng/.test(n))).toBe(true);
    expect(state(late).markUntil).toBeNull();

    await reboot(() => sql.query("update trades set late_at = now() - interval '7 hours'"));
    const marked = await login("Binh");
    await marked.until(() => state(marked).markUntil !== null);
    expect(state(marked).pacts).toHaveLength(0);
    const wronged = await login("Anh");
    expect(wronged.camp.resources.luong).toBeGreaterThan(5_000_000);
  });
});

describe("bảng đua lực chiến", () => {
  it("xếp theo lực chiến, lọc theo phe, cộng cho liên minh và ghi dấu người được tặng quà", async () => {
    const names = ["Anh", "Binh", "Chi"];
    for (const [i, name] of names.entries()) await register(name, i === 1 ? "lam_uoc" : "sa_lu");
    await reboot(async () => {
      await sql.query(RICH);
      await sql.query("update camps set troops = '{\"vach_da:1\": 9000}' where player_id = (select id from accounts where name = 'Chi')");
      await sql.query("update camps set troops = '{\"vach_da:1\": 5000}' where player_id = (select id from accounts where name = 'Binh')");
      await sql.query(`insert into gifts (id, admin_name, player_id, player_name, bag, minutes, note, reason, at)
        select gen_random_uuid(), 'chu-game', id, name, '{}', 5, '', 'thử', now() from accounts where name = 'Binh'`);
    });
    const [an, , chi] = await Promise.all(names.map(login)) as [Device, Device, Device];
    expect(await an.command({ t: "allyCreate", name: "Người Giữ Lửa", tag: "lua" })).toBeNull();
    await an.until(() => an.all("alliance").at(-1)?.state != null);
    expect(await chi.command({ t: "allyJoin", ally: an.all("alliance").at(-1)!.state!.id })).toBeNull();

    const all = await ranks(an, "nguoi");
    expect(all.rows.map((r) => [r.rank, r.name, r.gifted])).toEqual([[1, "Tộc Chi", false], [2, "Tộc Binh", true], [3, "Tộc Anh", false]]);
    expect(all.mine).toMatchObject({ rank: 3, name: "Tộc Anh", tag: "LUA", size: 18 });
    // Bảng không được lộ chỗ dựng trại của ai.
    expect(JSON.stringify(all)).not.toMatch(/camp|"x"/);
    expect((await ranks(an, "nguoi", "lam_uoc"))).toMatchObject({ rows: [{ rank: 1, name: "Tộc Binh" }], mine: null });
    const allies = await ranks(an, "lien_minh");
    expect(allies.rows).toHaveLength(1);
    expect(allies.mine).toMatchObject({ rank: 1, size: 2, gifted: false, score: all.rows[0]!.score + all.rows[2]!.score });
    expect(RANKS.rows).toBeGreaterThan(all.rows.length);
  });

  it("bảng tuần: tăng trưởng so với đầu tuần, thợ săn theo cấp thú, chốt rồi trao danh hiệu đúng một lần", async () => {
    for (const name of ["Anh", "Binh", "Chi"]) await register(name, "sa_lu");
    const id = async (name: string) => (await sql.query("select id from accounts where name = $1", [name])).rows[0].id as string;
    const [anh, binh, chi] = [await id("Anh"), await id("Binh"), await id("Chi")];
    const week = rankWeek(Date.now());
    const [start, before] = [new Date(weekStart(week)), new Date(weekStart(week) - 60_000)];
    const hunt = (player: string, level: number, at: Date, won = true) => sql.query(
      "insert into reports (id, player_id, created_at, body) values (gen_random_uuid(), $1, $2, $3)", [player, at, JSON.stringify({ id: randomUUID(), kind: "battle", won, level, at: at.getTime() })]);
    const mark = (player: string, base: number, bracket: number | null) =>
      sql.query("insert into rank_weeks values ($1, $2, $3, $3, $4) on conflict (player_id) do update set week = $2, base = $3, peak = $3, bracket = $4", [player, week - 1, base, bracket]);
    // Máy chủ tắt đúng lúc sang tuần. Tuần trước: Bình tăng nhiều nhất, Anh hạ cấp 7 trước Bình, Chi chưa đủ ngày tuổi.
    await reboot(async () => {
      await sql.query(RICH);
      await sql.query("update accounts set created_at = now() - interval '30 days' where name <> 'Chi'");
      await mark(anh, 3_000, 0);
      await mark(binh, 1_000, 0);
      await mark(chi, 100, null);
      await hunt(anh, 7, before);
      await hunt(binh, 7, new Date(before.getTime() + 1_000));
      await hunt(binh, 9, before, false);
      await hunt(chi, 3, start);
    });
    const d = await login("Anh");
    await expect.poll(async () => (await sql.query("select count(*)::int as n from rank_weeks where week = $1", [week])).rows[0].n, { timeout: 15_000 }).toBe(3);
    const { rows } = await sql.query("select board, place, player_id from rank_winners where week = $1 order by board, place", [week - 1]);
    expect(rows).toEqual([
      { board: "tang_truong", place: 1, player_id: binh }, { board: "tang_truong", place: 2, player_id: anh },
      { board: "tho_san", place: 1, player_id: anh }, { board: "tho_san", place: 2, player_id: binh },
    ]);
    expect((await ranks(d, "tho_san")).rows).toMatchObject([{ name: "Tộc Chi", score: 3 }]);
    expect(d.all("ranks").at(-1)).toMatchObject({ closesAt: weekStart(week + 1), last: [{ place: 1, name: "Tộc Anh", score: 7 }, { place: 2, name: "Tộc Binh" }] });
    expect((await ranks(d, "tang_truong")).rows).toEqual([]);
    expect(d.all("ranks").at(-1)).toMatchObject({ own: 0, bracket: 0 });
    expect((await ranks(d, "nguoi")).rows.find((r) => r.name === "Tộc Anh")!.titles).toEqual(["Thợ Săn Của Tuần"]);

    // Khởi động lại trong tuần không chốt thêm lần nữa, và mốc đầu tuần vẫn còn.
    await reboot(() => sql.query("update camps set troops = '{\"vach_da:1\": 9000}' where player_id = $1", [binh]));
    const again = await login("Binh");
    const grown = await ranks(again, "tang_truong");
    expect(grown.mine).toMatchObject({ rank: 1, titles: ["Người Vươn Lên"] });
    expect(grown.mine!.score).toBeGreaterThan(50);
    expect((await sql.query("select 1 from rank_winners")).rowCount).toBe(4);

    // Mốc tuần ở tương lai (do đổi tốc độ chơi thử) không làm hỏng lúc khởi động.
    await reboot(() => sql.query("update rank_weeks set week = 90000000"));
    await expect.poll(async () => (await sql.query("select count(*)::int as n from rank_weeks where week = $1", [week])).rows[0].n, { timeout: 15_000 }).toBe(3);
  }, 30_000);
});
