import { randomUUID } from "node:crypto";
import { describe, expect, it } from "vitest";
import { FLAG, isWarLand, type AllyState, type ChatLine, type FlagView } from "@game/shared";
import { Device, reboot, register, sql } from "./device.ts";

const FAST = 2_000;
const RICH = "update camps set food = 5000000, wood = 5000000, stone = 5000000, flint = 100000, buildings = jsonb_set(jsonb_set(buildings, '{nha_chinh,level}', '10'), '{trai_bo,level}', '1')";

const state = (d: Device): AllyState | null => d.all("alliance").at(-1)?.state ?? null;
const said = (d: Device): ChatLine[] => d.all("chat").flatMap((m) => m.lines);
function flagsSeen(d: Device): FlagView[] {
  const seen = new Map<string, FlagView>();
  for (const { show, hide } of d.all("flags")) {
    hide.forEach((id) => seen.delete(id));
    show.forEach((f) => seen.set(f.id, f));
  }
  return [...seen.values()];
}
const campOf = (d: Device) => d.all("moved").at(-1)?.camp ?? d.all("welcome")[0]!.player.camp;
const idOf = (d: Device) => d.all("welcome")[0]!.player.id;

/** Tạo người chơi giàu có, cấp 10, rồi bật lại máy chủ ở tốc độ mong muốn. */
async function crowd(pace: number, ...people: [name: string, faction: string][]): Promise<Device[]> {
  const tokens: string[] = [];
  for (const [name, faction] of people) tokens.push(await register(name, faction));
  await reboot(() => sql.query(RICH), pace);
  return Promise.all(tokens.map((t) => Device.join(t)));
}

async function found(chief: Device, name = "Người Giữ Lửa", tag = "lua"): Promise<string> {
  expect(await chief.command({ t: "allyCreate", name, tag, color: 1 })).toBeNull();
  await chief.until(() => state(chief) !== null);
  return state(chief)!.id;
}

/** Cắm cột vào chỗ hợp lệ đầu tiên quanh một điểm. */
async function plant(d: Device, near: { x: number; y: number }, from = FLAG.campGap + 1): Promise<{ x: number; y: number }> {
  let last: string | null = null;
  for (let r = from; r < 40; r += 3) {
    for (let a = 0; a < 12; a++) {
      const x = Math.round(near.x + Math.cos(a) * r);
      const y = Math.round(near.y + Math.sin(a) * r);
      last = await d.command({ t: "flagBuild", x, y });
      if (last === null) return { x, y };
    }
  }
  throw new Error(`Không cắm được cờ: ${last}`);
}

describe("liên minh", () => {
  it("lập, vào, duyệt, giao quyền; mỗi người chỉ ở một liên minh cùng phe", async () => {
    const [an, binh, chi] = await crowd(1, ["Anh", "sa_lu"], ["Bình", "sa_lu"], ["Chi", "lam_uoc"]) as [Device, Device, Device];
    const ally = await found(an);
    expect(state(an)).toMatchObject({ tag: "LUA", rank: "chu", open: true });
    expect(await an.command({ t: "allyCreate", name: "Khác", tag: "KH", color: 0 })).toMatch(/đang ở trong/);
    expect(await binh.command({ t: "allyCreate", name: "người giữ lửa", tag: "KH", color: 0 })).toMatch(/đã có người dùng/);
    expect(await chi.command({ t: "allyJoin", ally })).toMatch(/cùng phe/);

    expect(await an.command({ t: "allyOpen", open: false })).toBeNull();
    expect(await binh.command({ t: "allyJoin", ally })).toBeNull();
    await an.until(() => state(an)!.requests.length === 1);
    expect(state(binh)).toBeNull();
    expect(await an.command({ t: "allyAnswer", player: idOf(binh), accept: true })).toBeNull();
    await binh.until(() => state(binh)?.members.length === 2);

    expect(await binh.command({ t: "allyKick", player: idOf(an) })).toMatch(/Chỉ chủ liên minh/);
    expect(await an.command({ t: "allyLeave" })).toMatch(/giao quyền/);
    expect(await an.command({ t: "allyRank", player: idOf(binh), rank: "chu" })).toBeNull();
    await binh.until(() => state(binh)!.rank === "chu");
    expect(await an.command({ t: "allyLeave" })).toBeNull();
    await an.until(() => state(an) === null);
    expect(await binh.command({ t: "allyLeave" })).toBeNull();
    expect((await sql.query("select 1 from alliances")).rowCount).toBe(0);
  });

  it("góp kho có mức trần, chỉ chủ liên minh được nghiên cứu, còn nguyên sau khi khởi động lại", async () => {
    const [an, binh] = await crowd(FAST, ["Anh", "sa_lu"], ["Bình", "sa_lu"]) as [Device, Device];
    const ally = await found(an);
    expect(await binh.command({ t: "allyJoin", ally })).toBeNull();
    const id = randomUUID();
    const give = { t: "allyGive" as const, bag: { luong: 10_000, go: 10_000, da: 5_000 } };
    expect(await an.command({ ...give, id })).toBeNull();
    expect(await an.command({ ...give, id })).toBeNull();
    expect(state(an)!.treasury).toMatchObject({ luong: 10_000, da: 5_000 });
    expect(await an.command({ t: "allyGive", bag: { luong: 40_000 } })).toMatch(/tối đa 3 chuyến/);
    expect(await an.command({ t: "allyStudy", line: "luyen_binh" })).toMatch(/chưa đủ/);
    expect(await binh.command({ ...give })).toBeNull();
    expect(await binh.command({ t: "allyStudy", line: "luyen_binh" })).toMatch(/Chỉ chủ liên minh/);
    expect(await an.command({ t: "allyStudy", line: "luyen_binh" })).toBeNull();
    await binh.until(() => state(binh)!.levels.luyen_binh === 1);
    expect(state(binh)!.study).toBeNull();
    expect(state(binh)!.treasury).toEqual({ luong: 0, go: 0, da: 2_000, quang: 0 });

    const { rows: [row] } = await sql.query("select levels, (select count(*)::int from alliance_members) as members from alliances");
    expect(row).toMatchObject({ members: 2, levels: { luyen_binh: 1 } });
  });

  it("gửi tài nguyên cho đồng minh: trừ ngay, tới sau, mất phí, có trần mỗi ngày", async () => {
    const [an, binh, chi] = await crowd(1, ["Anh", "sa_lu"], ["Bình", "sa_lu"], ["Chi", "sa_lu"]) as [Device, Device, Device];
    const ally = await found(an);
    expect(await binh.command({ t: "allyJoin", ally })).toBeNull();
    expect(await an.command({ t: "allyAid", player: idOf(chi), bag: { go: 100 } })).toMatch(/trong liên minh/);
    const before = an.camp.resources.go;
    expect(await an.command({ t: "allyAid", player: idOf(binh), bag: { go: 10_000 } })).toBeNull();
    expect(an.camp.resources.go).toBeLessThan(before - 9_900);
    await binh.until(() => state(binh)?.incoming.length === 1);
    expect(state(binh)!.incoming[0]).toMatchObject({ from: "Anh", bag: { go: 9_500 } });
    expect(await an.command({ t: "allyAid", player: idOf(binh), bag: { go: 10_000 } })).toMatch(/chỉ nhận thêm/);

    await reboot(() => sql.query("update aid set arrive_at = now()"));
    await login("Bình");
    await expect.poll(async () => (await sql.query("select body->>'text' as text from reports")).rows[0]?.text).toMatch(/của Anh đã tới/);
    expect((await sql.query("select count(*)::int as n from aid where delivered")).rows[0].n).toBe(1);
  });
});

describe("cột cờ và đất liên minh", () => {
  it("cắm cờ mở đất cho cả liên minh; dời trại vào đất thì luyện lính nhanh hơn; đứt cờ giữa thì mất phần nối sau", async () => {
    const [an, binh, la] = await crowd(1, ["Anh", "sa_lu"], ["Bình", "sa_lu"], ["Lạ Mặt", "lam_uoc"]) as [Device, Device, Device];
    const ally = await found(an);
    expect(await binh.command({ t: "allyJoin", ally })).toBeNull();
    expect(await binh.command({ t: "flagBuild", ...campOf(binh) })).toMatch(/Chỉ chủ liên minh và phó/);
    const first = await plant(an, campOf(an));
    expect(flagsSeen(an)[0]).toMatchObject({ state: "building", first: true });
    expect(await binh.command({ t: "relocate", ...first })).toMatch(/trong đất liên minh/);

    await reboot(async () => {
      await sql.query("update flags set ready_at = now()");
      await sql.query(`update alliances set levels = '{"khai_thac":0,"nghien_cuu":0,"luyen_binh":10,"cam_co":0}', treasury = '{"luong":0,"go":900000,"da":900000,"quang":0}'`);
    });
    const [an2, binh2, la2] = await Promise.all(["Anh", "Bình", "Lạ Mặt"].map(login)) as [Device, Device, Device];
    await binh2.until(() => flagsSeen(binh2).some((f) => f.state === "live"));
    expect(la.closeCode).not.toBe(0);
    expect(flagsSeen(la2)).toEqual([]);

    const train = { t: "train" as const, barracks: "trai_bo", branch: "vach_da", tier: 1, count: 12 };
    expect(await binh2.command(train)).toBeNull();
    const slow = binh2.camp.jobs.at(-1)!;
    let error: string | null = "";
    for (let a = 0; a < 40 && error !== null; a++) {
      error = await binh2.command({ t: "relocate", x: Math.round(first.x + Math.cos(a) * (6 + a / 4)), y: Math.round(first.y + Math.sin(a) * (6 + a / 4)) });
    }
    expect(error).toBeNull();
    expect(Math.hypot(campOf(binh2).x - first.x, campOf(binh2).y - first.y)).toBeLessThan(FLAG.radius);
    expect(await binh2.command({ t: "relocate", ...first })).toMatch(/cách nhau 24 giờ/);
    expect(await binh2.command(train)).toBeNull();
    const fast = binh2.camp.jobs.at(-1)!;
    expect((slow.endAt - slow.startAt) / (fast.endAt - fast.startAt)).toBeCloseTo(1.2, 2);

    const second = await plant(an2, first, 16);
    expect(state(an2)!.treasury.go).toBe(900_000 - 8_000);
    expect(await an2.command({ t: "flagBuild", x: first.x, y: first.y - 3 })).not.toBeNull();
    expect(Math.hypot(second.x - first.x, second.y - first.y)).toBeLessThanOrEqual(FLAG.link);
  });

  it("vùng giữa: báo động, thủ quân đánh trả, cờ cháy, bên thắng dựng cờ của mình; vùng rìa không hạ được", async () => {
    const [an, binh, dich] = await crowd(1, ["Anh", "sa_lu"], ["Bình", "sa_lu"], ["Địch", "lam_uoc"]) as [Device, Device, Device];
    const ally = await found(an);
    expect(await binh.command({ t: "allyJoin", ally })).toBeNull();
    const theirs = await found(dich, "Rừng Sâu", "RUNG");
    const home = await plant(an, campOf(an));
    const spot = await openGround();

    // Đặt sẵn cờ của An ở vùng giữa, quân của Bình giữ cờ, quân của Địch đứng cách đó vài ô.
    const troops = (n: number) => JSON.stringify({ troops: { "sao_vot:1": n }, wounded: {}, task: { kind: "hold" }, load: null, food: 1e6, fedAt: Date.now() });
    const units = { guard: randomUUID(), siege: randomUUID(), lost: randomUUID() };
    await reboot(async () => {
      await sql.query("update flags set ready_at = now()");
      await sql.query("insert into flags values ($1, $2, $3, $4, false, true, now(), null)", [randomUUID(), ally, spot.x, spot.y]);
      // Một cột khác của An còn đứng sát bên: bên thắng vẫn phải dựng được cờ trên nền vừa chiếm.
      await sql.query("insert into flags values ($1, $2, $3, $4, false, true, now(), null)", [randomUUID(), ally, spot.x - 3, spot.y - 30]);
      for (const [id, owner, dx, n] of [[units.guard, idOf(binh), 1, 200], [units.siege, idOf(dich), 5, 1000]] as const) {
        await sql.query("insert into units (id, player_id, kind, x, y, march, army) values ($1, $2, 'army', $3, $4, null, $5)", [id, owner, spot.x + 0.5 + dx, spot.y + 0.5, troops(n)]);
        await sql.query("update camps set away = $2 where player_id = $1", [owner, n]);
      }
      await sql.query("insert into units (id, player_id, kind, x, y, march, army) values ($1, $2, 'army', $3, $4, null, $5)", [units.lost, idOf(dich), home.x + 1.5, home.y + 0.5, troops(5)]);
      await clearFog();
    }, 200);
    const [an2, binh2, dich2] = await Promise.all(["Anh", "Bình", "Địch"].map(login)) as [Device, Device, Device];
    await dich2.until(() => flagsSeen(dich2).some((f) => f.x === spot.x));

    expect(await binh2.command({ t: "march", unitId: units.guard, ...spot })).toBeNull();
    await binh2.until(() => { const u = binh2.units.get(units.guard)!; return !u.march && u.army!.task.kind === "guard"; });
    expect(await dich2.command({ t: "march", unitId: units.lost, ...home })).toMatch(/vùng an toàn/);
    expect(await dich2.command({ t: "march", unitId: units.siege, ...spot })).toBeNull();

    // Cả liên minh được báo ngay khi địch xuất phát, kể cả người không giữ cờ.
    await an2.until(() => an2.all("news").some(({ news }) => news.kind === "alarm" && news.attacker === "[RUNG] Địch" && news.x === spot.x && news.soldiers === 1000));
    await binh2.until(() => binh2.units.get(units.guard)?.army?.task.kind === "duel");
    await dich2.until(() => dich2.units.get(units.siege)?.army?.task.kind === "duel");
    const mine = binh2.units.get(units.guard)!.army!.task;
    const other = dich2.units.get(units.siege)!.army!.task;
    if (mine.kind !== "duel" || other.kind !== "duel") throw new Error("Chưa vào trận");
    expect(mine.battle.history).toEqual(other.battle.history.map(([a, b]) => [b, a]));
    expect(await dich2.command({ t: "recall", unitId: units.siege })).toMatch(/Trận đã bắt đầu/);

    await dich2.until(() => dich2.all("report").some(({ report }) => report.kind === "duel" && report.won), 60_000);
    await binh2.until(() => binh2.all("report").some(({ report }) => report.kind === "duel" && !report.won));
    await an2.until(() => flagsSeen(an2).some((f) => f.x === spot.x && f.state === "burning"));
    await an2.until(() => !flagsSeen(an2).some((f) => f.x === spot.x), 25_000);
    await dich2.until(() => state(dich2)!.ruins.length === 1);
    expect(state(dich2)!.news[0]).toMatchObject({ kind: "taken", other: "Người Giữ Lửa" });

    expect(await an2.command({ t: "flagBuild", ...spot })).toMatch(/đất của liên minh khác/);
    // Chưa có cờ gốc thì chưa dựng ở vùng giữa được, có rồi thì nền vừa chiếm không cần nối liền.
    expect(await dich2.command({ t: "flagBuild", ...spot })).toMatch(/đầu tiên/);
    await plant(dich2, campOf(dich2));
    await sleep(100);
    const { rows: [bank] } = await sql.query("select treasury from alliances where id = $1", [theirs]);
    expect(bank.treasury.go).toBe(0);
    expect(await dich2.command({ t: "allyGive", bag: { go: 9_000, da: 4_000 } })).toBeNull();
    expect(await dich2.command({ t: "flagBuild", ...spot })).toBeNull();
    await dich2.until(() => flagsSeen(dich2).some((f) => f.x === spot.x && f.state === "live"), 15_000);
  }, 120_000);

  it("vùng giữa: đánh được quân phe khác đang đứng, cướp được hàng; cùng phe hoặc ở vùng rìa thì không", async () => {
    const [an, dich, ban] = await crowd(1, ["Anh", "sa_lu"], ["Địch", "lam_uoc"], ["Bạn Cũ", "sa_lu"]) as [Device, Device, Device];
    const spot = await openGround();
    const army = (n: number, load: object | null) => JSON.stringify({ troops: { "sao_vot:1": n }, wounded: {}, task: { kind: "hold" }, load, food: 1e6, fedAt: Date.now() });
    const [a, d, b] = [randomUUID(), randomUUID(), randomUUID()];
    await reboot(async () => {
      const put = (id: string, owner: string, dx: number, body: string) =>
        sql.query("insert into units (id, player_id, kind, x, y, march, army) values ($1, $2, 'army', $3, $4, null, $5)", [id, owner, spot.x + 0.5 + dx, spot.y + 0.5, body]);
      await put(a, idOf(an), 0, army(100, { resource: "go", amount: 777, round: 1 }));
      await put(d, idOf(dich), 5, army(900, null));
      await put(b, idOf(ban), 4, army(900, null));
      await sql.query("update camps set away = 1000");
      await clearFog();
    }, 500);
    const [an2, dich2, ban2] = await Promise.all(["Anh", "Địch", "Bạn Cũ"].map(login)) as [Device, Device, Device];
    expect(await ban2.command({ t: "march", unitId: b, ...spot, raid: a })).toMatch(/cùng phe/);
    expect(await dich2.command({ t: "march", unitId: d, ...spot, raid: a })).toBeNull();
    await an2.until(() => an2.all("news").some(({ news }) => news.kind === "alarm" && news.target === "quan" && news.victim === "Anh"));
    await dich2.until(() => (dich2.units.get(d)?.army?.load?.amount ?? 0) === 388, 40_000);
    expect(dich2.units.get(d)!.army!.task.kind).toBe("return");
    // Thua thì mất một nửa hàng, và một phần quân gục là chết hẳn.
    await an2.until(() => an2.units.get(a)!.army!.load?.amount === 389);
    const report = an2.all("report").map(({ report }) => report).find((r) => r.kind === "duel");
    if (report?.kind !== "duel") throw new Error("Chưa có báo cáo trận");
    const fallen = Object.values(report.fallen)[0]!;
    expect(fallen).toBeGreaterThan(40);
    expect(report.dead).toBeGreaterThan(0);
    expect(Object.values(an2.units.get(a)!.army!.wounded)[0]).toBe(fallen - report.dead!);
    expect(an2.camp.away).toBe(1000 - report.dead!);
  }, 60_000);
});

describe("chat", () => {
  it("thế giới, liên minh, nhóm: đúng người mới thấy, gửi lại không trùng, vào lại vẫn còn", async () => {
    const [an, binh, chi] = await crowd(1, ["Anh", "sa_lu"], ["Bình", "sa_lu"], ["Chi", "lam_uoc"]) as [Device, Device, Device];
    const ally = await found(an);
    expect(await binh.command({ t: "allyJoin", ally })).toBeNull();
    const id = randomUUID();
    const say = (d: Device, channel: string, text: string, sayId = randomUUID()) => d.command({ t: "say", channel, text, id: sayId });
    expect(await say(an, "the_gioi", "  Chào \n mọi người ", id)).toBeNull();
    expect(await say(an, "the_gioi", "  Chào \n mọi người ", id)).toBeNull();
    await chi.until(() => said(chi).length === 1);
    expect(said(chi)[0]).toMatchObject({ channel: "the_gioi", name: "Anh", tag: "LUA", text: "Chào mọi người" });
    expect(await say(an, "the_gioi", "nữa")).toMatch(/nhanh quá/);

    expect(await say(chi, "lien_minh", "có ai không")).toMatch(/chưa vào liên minh/);
    expect(await say(binh, "lien_minh", "chuyện riêng")).toBeNull();
    await an.until(() => said(an).some((l) => l.channel === "lien_minh"));

    const group = randomUUID();
    expect(await chi.command({ t: "groupCreate", id: group, name: "Hội Săn" })).toBeNull();
    expect(await chi.command({ t: "groupAdd", group, name: "bình" })).toBeNull();
    expect(await say(an, group, "chen vào")).toMatch(/không ở trong nhóm/);
    expect(await say(chi, group, "đi săn không")).toBeNull();
    await binh.until(() => said(binh).some((l) => l.channel === group));
    expect(said(an).some((l) => l.channel === group)).toBe(false);
    expect(said(chi).some((l) => l.text === "chuyện riêng")).toBe(false);

    expect(await binh.command({ t: "block", player: idOf(chi), on: true })).toBeNull();
    await sleep(1_100);
    expect(await say(chi, group, "còn đó không")).toBeNull();
    expect(await chi.command({ t: "reportLine", line: said(binh)[0]!.id })).toBeNull();
    const again = await login("Bình");
    await again.until(() => again.all("chat").length > 0);
    expect(said(again).map((l) => l.text).sort()).toEqual(["Chào mọi người", "chuyện riêng"]);
    expect(again.all("groups").at(-1)!.blocked).toEqual([{ id: idOf(chi), name: "Chi" }]);

    expect(await chi.command({ t: "groupRemove", group, player: idOf(chi) })).toBeNull();
    await binh.until(() => binh.all("groups").at(-1)!.groups[0]?.owner === idOf(binh));
    expect(await binh.command({ t: "allyLeave" })).toBeNull();
    expect(await say(binh, "lien_minh", "còn đọc được không")).toMatch(/chưa vào liên minh/);
  });
});

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

/** Mở hết mây cho mọi người, vì các bài đánh nhau không thử phần dò đường. */
const clearFog = () => sql.query(`insert into explored select p.id, bx, by, decode(repeat('ff', 128), 'hex')
  from players p, generate_series(-4, 3) bx, generate_series(-4, 3) by on conflict (player_id, bx, by) do update set bits = excluded.bits`);

async function login(name: string): Promise<Device> {
  const { app } = await import("./device.ts");
  const response = await app.inject({ method: "POST", url: "/api/login", payload: { name, password: "mat-khau-dai" }, remoteAddress: `10.1.${Math.floor(Math.random() * 255)}.${Math.floor(Math.random() * 255)}` });
  return Device.join(response.json().token);
}

/** Một bãi trống rộng ở vùng giữa, đủ chỗ cho cờ và hai đạo quân. */
async function openGround(): Promise<{ x: number; y: number }> {
  const { Terrain } = await import("../src/terrain.ts");
  const { rows } = await sql.query("select * from lands");
  const terrain = new Terrain(rows.map((l) => ({ id: l.id, seed: l.seed, innerRadius: l.inner_radius, outerRadius: l.outer_radius })));
  for (let x = 380; x > 0; x -= 7) {
    let free = isWarLand(x, 20);
    for (let dy = -3; dy <= 3 && free; dy++) for (let dx = -3; dx <= 9 && free; dx++) free = terrain.onMainland(x + dx, 20 + dy);
    if (free) return { x, y: 20 };
  }
  throw new Error("Không có bãi trống");
}
