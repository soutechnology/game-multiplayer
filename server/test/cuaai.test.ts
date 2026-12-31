import { describe, expect, it } from "vitest";
import { FACTIONS, PASS, SETTINGS, START_RADIUS, barrierAt, passAim, ringAt, warWindow, type Faction, type PassView, type Report, type Ring } from "@game/shared";
import { Device, clearFog, crowd, login, reboot, sql, terrainNow } from "./device.ts";
import { findPath } from "../src/pathfind.ts";
import { Passes } from "../src/passes.ts";
import { Terrain } from "../src/terrain.ts";
import type { Player, World } from "../src/world.ts";

const passes = (d: Device): PassView[] => d.all("passes").at(-1)?.passes ?? d.all("welcome")[0]!.passes;
/** Ải của cụm phe Sa Lữ ở một vành, nhìn từ máy này. */
const gate = (d: Device, ring: Ring = "bien_vien") => passes(d).find((p) => p.gate === "sa_lu" && p.ring === ring)!;
const notes = (d: Device) => d.all("report").map((r) => r.report).filter((r): r is Extract<Report, { kind: "note" }> => r.kind === "note").map((r) => r.text);
const SOLDIERS = "update camps set troops = '{\"vach_da:1\": 20000}', people = 30000, food = 5000000, buildings = jsonb_set(buildings, '{nha_chinh,level}', '3')";
const settings = (days: object, pass: object) => sql.query("update server_settings set value = case key when 'ngay_mo_vung' then $1::jsonb else $2::jsonb end where key in ('ngay_mo_vung', 'cua_ai')", [JSON.stringify(days), JSON.stringify(pass)]);
const OPEN = { bien_vien: 1, day_can: 1, ron_nuoc: 1 };
const EASY = { bat: true, nguoi: 2, khung_gio: false, phut: { bien_vien: 2, day_can: 2, ron_nuoc: 2 } };
/** Một ô đất trong Biên viễn phía vùng nhà của một phe, không trùng ải nào. */
async function inside(faction: Faction): Promise<{ x: number; y: number }> {
  const angle = ((FACTIONS.indexOf(faction) + 0.3) / FACTIONS.length - 1.25) * 2 * Math.PI;
  const { terrain } = await terrainNow();
  const [x, y] = terrain.nearest(Math.round(Math.cos(angle) * 420), Math.round(Math.sin(angle) * 420), (tx, ty) => terrain.onMainland(tx, ty))!;
  return { x, y };
}

async function ready(days: object, pass: object, ...people: [string, string][]): Promise<Device[]> {
  await crowd(30, ...people);
  await reboot(async () => { await sql.query(SOLDIERS); await clearFog(); await settings(days, pass); }, 30);
  return Promise.all(people.map(([name]) => login(name)));
}
const send = (d: Device, at: PassView) => d.command({ t: "dispatch", troops: { "vach_da:1": 1000 }, x: at.x, y: at.y });
const start = (d: Device, at: PassView) => d.command({ t: "pass", gate: at.gate, ring: at.ring, order: "start" });
const enter = async (d: Device) => d.command({ t: "dispatch", troops: { "vach_da:1": 10 }, ...await inside(d.all("welcome")[0]!.player.faction) });
async function found(chief: Device, ...members: Device[]) {
  expect(await chief.command({ t: "allyCreate", name: "Hội Rồng", tag: "RONG" })).toBeNull();
  await chief.until(() => chief.all("alliance").at(-1)?.state != null, 40_000);
  const { id } = chief.all("alliance").at(-1)!.state!;
  for (const m of members) expect(await m.command({ t: "allyJoin", ally: id })).toBeNull();
}

describe("cửa ải", () => {
  it("không ải nào bị đặt vào giữa Vực Độc, kể cả ở bản đồ có đất liền lệch khỏi cửa", () => {
    // Bản đồ này từng đặt ải Đáy Cạn của Sa Lữ vào thân vực.
    const terrain = new Terrain([{ id: 0, seed: 696872, innerRadius: 0, outerRadius: START_RADIUS }]);
    const built = new Passes({ terrain } as unknown as World) as unknown as { gates: Map<string, { x: number; y: number }> };
    for (const { x, y } of built.gates.values()) expect(barrierAt(x, y)?.gate, `${x},${y}`).not.toBeNull();
  });

  it("Ải Ngoài không bao giờ lọt vào trong Biên viễn", () => {
    // Hai bản đồ này từng đặt một Ải Ngoài vào trong vành, nên phe đó không phát lệnh công được.
    for (const seed of [838143, 128849]) {
      const terrain = new Terrain([{ id: 0, seed, innerRadius: 0, outerRadius: START_RADIUS }]);
      const built = new Passes({ terrain } as unknown as World) as unknown as { gates: Map<string, { ring: Ring; x: number; y: number }> };
      for (const { ring, x, y } of built.gates.values()) if (ring === "bien_vien") expect(ringAt(x, y), `${seed}: ${x},${y}`).toBeNull();
    }
  });

  it("đất quanh pháo đài là của cửa ải: không dời trại hay dựng doanh trại đè lên được", async () => {
    const [an] = await ready(OPEN, EASY, ["Anh", "sa_lu"]) as [Device];
    const at = gate(an);
    const { terrain } = await terrainNow();
    // Ngay ô của ải, và một ô cạnh ải về phía vùng nhà.
    const out = 1 + 7 / Math.hypot(at.x, at.y);
    const [bx, by] = terrain.nearest(Math.round(at.x * out), Math.round(at.y * out), (tx, ty) => terrain.onMainland(tx, ty))!;
    for (const [x, y] of [[at.x, at.y], [bx, by]] as const) {
      expect(await an.command({ t: "relocate", x, y, item: true }), `${x},${y}`).toContain("đất của Ải Ngoài");
      expect(await an.command({ t: "dispatch", troops: { "vach_da:1": 100 }, x, y, found: true }), `${x},${y}`).toContain("đất của Ải Ngoài");
    }
  });

  it("chưa tới ngày mở thì chưa ai phát lệnh công được, Ải Ngoài của phe khác không thấy", async () => {
    const [an] = await ready({ bien_vien: 16, day_can: 31, ron_nuoc: 46 }, EASY, ["Anh", "sa_lu"]) as [Device];
    await found(an);
    expect(passes(an)).toHaveLength(11);
    expect(ringAt(gate(an).x, gate(an).y)).toBeNull();
    expect(await start(an, gate(an))).toContain("Ải Ngoài chưa mở");
    // Quân chưa qua được, nhưng trinh sát thì bay qua cửa ải để dò bên trong.
    const beyond = await inside("sa_lu");
    expect(await an.command({ t: "march", unitId: an.unit("scout").id, ...beyond })).toBeNull();
  });

  it("chỉ hội công được, đủ người mới phá, chiếm xong thì cả phe qua còn phe khác vẫn bị chặn", async () => {
    const [an, binh, le, khach] = await ready(OPEN, EASY, ["Anh", "sa_lu"], ["Binh", "sa_lu"], ["VanLe", "sa_lu"], ["Khach", "lam_uoc"]) as [Device, Device, Device, Device];
    const outer = gate(an);
    expect(await enter(an)).toContain("chưa phá Ải Ngoài");
    expect(await start(an, outer)).toContain("trong hội");
    await found(an, binh);
    expect(await send(an, outer)).toContain("chưa có lệnh công");
    expect(await start(binh, outer)).toContain("Minh chủ hoặc Phó minh chủ");
    expect(await start(an, gate(an, "day_can"))).toContain("chưa phá Ải Ngoài");
    expect(await start(an, outer)).toBeNull();
    expect(await send(le, outer)).toContain("trong hội");

    // Một người thì cổng không nhúc nhích.
    expect(await send(an, outer)).toBeNull();
    await an.until(() => gate(an).assault?.crew === 1, 120_000);
    expect(gate(an).assault).toMatchObject({ left: 1, need: 2, side: "attack" });
    expect(await an.command({ t: "pass", gate: outer.gate, ring: outer.ring, order: "dung_khien" })).toBeNull();

    expect(await send(binh, outer)).toBeNull();
    await an.until(() => (gate(an).assault?.left ?? 1) < 1, 60_000);
    await an.until(() => gate(an).passed, 60_000);
    expect(gate(an)).toMatchObject({ assault: null, holder: { tag: "RONG", faction: "sa_lu" } });
    await binh.until(() => notes(binh).some((n) => n.includes("Phần công của bạn đã về trại")), 40_000);
    // Quân vừa chiếm ải ở lại đóng giữ, gọi về lúc nào cũng được.
    await an.until(() => gate(an).garrison === 2, 40_000);
    for (const d of [an, binh]) for (const u of d.units.values()) if (u.army) expect(await d.command({ t: "recall", unitId: u.id })).toBeNull();
    // Người cùng phe không vào hội cũng qua được, phe khác thì không.
    await le.until(() => gate(le).passed, 40_000);
    expect(await enter(le)).toBeNull();
    expect(await enter(khach)).toContain("chưa phá Ải Ngoài");
    // Hội đứng tên cấm người lẻ thì người lẻ hết qua được, cho lại thì qua.
    const door = (d: Device, allow: boolean) => d.command({ t: "passAllow", gate: outer.gate, ring: outer.ring, ally: null, allow });
    expect(await door(le, false)).toContain("đứng tên");
    expect(await door(binh, false)).toContain("Minh chủ hoặc Phó minh chủ");
    expect(await door(an, false)).toBeNull();
    expect(await enter(le)).toContain("chưa cho bạn qua");
    expect(await enter(binh)).toBeNull();
    expect(await door(an, true)).toBeNull();
    expect(await enter(le)).toBeNull();
    // Hội cùng phe cũng duyệt được.
    expect(await le.command({ t: "allyCreate", name: "Hội Hổ", tag: "HO" })).toBeNull();
    await an.until(() => gate(an).door!.allies.length === 1, 40_000);
    const [tiger] = gate(an).door!.allies;
    expect(tiger).toMatchObject({ tag: "HO", allowed: true });
    expect(await an.command({ t: "passAllow", gate: outer.gate, ring: outer.ring, ally: tiger!.id, allow: false })).toBeNull();
    expect(await enter(le)).toContain("chưa cho bạn qua");
    // Bật lại máy chủ vẫn còn, và hội đang giữ không tự công lại.
    // Đường từ ải về xa, đạo quân phải dừng lấy sức nhiều chặng, nên dọn luôn thay vì ngồi chờ về tới.
    await reboot(() => sql.query("delete from units; update camps set away = 0"), 30);
    const again = await login("Anh");
    expect(gate(again)).toMatchObject({ passed: true, holder: { tag: "RONG" } });
    expect(await start(again, outer)).toContain("đang giữ ải này");
    // Hội đang giữ đóng quân sẵn trong ải dù không có trận nào.
    expect(await send(again, gate(again))).toBeNull();
    await again.until(() => gate(again).garrison === 1, 120_000);
    // Ải đã có hội giữ thì hội khác đánh chiếm lại lúc nào cũng được, không đợi Khung Giờ Chiến.
    await reboot(() => settings(OPEN, { ...EASY, khung_gio: true }), 30);
    const rival = await login("VanLe");
    expect(await start(rival, gate(rival))).toBeNull();
    expect(gate(rival).garrison).toBeNull();
  }, 360_000);

  it("ải phía sau đã mất thì quân ở trong phải phá vây mới về được", () => {
    const passes = new Passes({
      terrain: { nearest: () => null }, settings: { get: () => ({ bat: true }) }, alliances: { of: () => undefined, friendly: () => false },
    } as unknown as World);
    const [x, y] = passAim("sa_lu", "bien_vien");
    const player = { id: "a", faction: "sa_lu", camp: { x: Math.round(x * 1.1), y: Math.round(y * 1.1) } } as unknown as Player;
    const within: [number, number] = [x * 0.9, y * 0.9];
    expect(passes.breakout(player, within)).toBe("bien_vien");
    // Đứng ngay ở ải hay còn ở ngoài thì không phải phá vây.
    expect(passes.breakout(player, [x, y])).toBeUndefined();
    expect(passes.breakout(player, [x * 1.05, y * 1.05])).toBeUndefined();
    // Ải còn mở cho phe mình thì về thong thả.
    for (const g of (passes as unknown as { gates: Map<string, { gate: string; ring: string; broke: string[] }> }).gates.values()) if (g.ring === "bien_vien") g.broke.push("sa_lu");
    expect(passes.breakout(player, within)).toBeUndefined();
  });

  it("thấy và qua Ải Ngoài của phe khác tùy theo hội mình: vào, rời, đồng minh, đang công", () => {
    type Hall = { faction: Faction; bloc?: string };
    const halls: Record<string, Hall> = { rong: { faction: "sa_lu" }, ho: { faction: "lam_uoc", bloc: "khoi" }, bao: { faction: "lam_uoc" } };
    const member = new Map<string, string>();
    const allied = (a?: string, b?: string) => a !== undefined && b !== undefined && a !== b && halls[a]!.bloc !== undefined && halls[a]!.bloc === halls[b]!.bloc;
    const passes = new Passes({
      terrain: { nearest: () => null }, settings: { get: () => ({ bat: true }) },
      alliances: {
        of: (id: string) => (member.has(id) ? { id: member.get(id)!, faction: halls[member.get(id)!]!.faction, members: new Map([[id, { rank: "thanh_vien" }]]) } : undefined),
        friendly: (a?: string, b?: string) => a !== undefined && (a === b || allied(a, b)), allied,
      },
    } as unknown as World);
    interface Fake { x: number; y: number; holder: object | null; broke: Faction[]; assault: object | null }
    const g = (passes as unknown as { gates: Map<string, Fake> }).gates.get("sa_lu:bien_vien")!;
    const guest = { id: "khach", faction: "lam_uoc", explored: { hasTile: () => true } } as unknown as Player;
    /** null là không thấy ải, còn lại là có qua được không. */
    const look = (hall: string | null): boolean | null => {
      if (hall) member.set("khach", hall);
      else member.clear();
      const seen = passes.view(guest).find((p) => p.gate === "sa_lu" && p.ring === "bien_vien");
      expect(passes.at(guest, g.x, g.y) !== undefined).toBe(seen !== undefined);
      return seen ? seen.passed : null;
    };
    // Chưa ai giữ: người trong hội của phe đó thấy ải để tới công, chưa qua được.
    expect(look(null)).toBeNull();
    expect(look("bao")).toBeNull();
    expect(look("rong")).toBe(false);
    // Đang giữ: người trong hội qua được, đồng minh cũng vậy, người ngoài và người vừa rời thì không thấy.
    Object.assign(g, { holder: { id: "rong", tag: "RONG", name: "Hội Rồng", faction: "sa_lu" }, broke: ["sa_lu"] });
    expect(look("rong")).toBe(true);
    expect(look(null)).toBeNull();
    expect(look("ho")).toBeNull();
    halls["rong"]!.bloc = "khoi";
    expect(look("ho")).toBe(true);
    expect(look("bao")).toBeNull();
    // Hội mình đang công ải phe khác thì thấy để đưa quân tới.
    g.assault = { by: { id: "bao" }, left: 1 };
    expect(look("bao")).toBe(false);
  });

  it("mùa ngắn lại giữa chừng thì hết công ải, và ngày mở ải phải nằm trong mùa", async () => {
    const [an] = await ready(OPEN, EASY, ["Anh", "sa_lu"]) as [Device];
    await found(an);
    const outer = gate(an);
    expect(SETTINGS.ngay_mo_vung.safeParse({ bien_vien: 16, day_can: 31, ron_nuoc: 46, mua: 40 }).success).toBe(false);
    await reboot(() => sql.query("update lands set opened_at = now() - interval '3 days'; update server_settings set value = '{\"bien_vien\":1,\"day_can\":1,\"ron_nuoc\":1,\"mua\":2}' where key = 'ngay_mo_vung'"), 30);
    expect(await start(await login("Anh"), outer)).toContain("đã kết thúc");
  });

  it("Vực Độc chắn đường, chỉ cửa ải đã được qua mới đi xuyên được", async () => {
    await ready(OPEN, EASY, ["Anh", "sa_lu"]);
    const { terrain } = await terrainNow();
    const through = (x: number, y: number) => terrain.passable(x, y) && !barrierAt(x, y);
    const [gx, gy] = passAim("sa_lu", "bien_vien");
    // Cửa của ải được dọn sạch từ ngoài vào trong, không núi hay hồ nào bịt.
    for (const radius of [486, 480, 474, 468, 462]) expect(terrain.passable(Math.round((gx * radius) / 474), Math.round((gy * radius) / 474))).toBe(true);
    const outside: [number, number] = [Math.round(gx * 1.04) + 0.5, Math.round(gy * 1.04) + 0.5];
    const beyond = await inside("sa_lu");
    expect(findPath(outside, [beyond.x, beyond.y], through)).toBeNull();
    const an = await login("Anh");
    expect(await an.command({ t: "dispatch", troops: { "vach_da:1": 10 }, x: Math.round(Math.cos(Math.atan2(gy, gx) + 0.1) * 474), y: Math.round(Math.sin(Math.atan2(gy, gx) + 0.1) * 474) })).toContain("Vực Độc");
  }, 60_000);

  it("phát lệnh công rồi không đủ người tới thì tự hủy, người vừa phát lệnh phải đợi mới phát lại được", async () => {
    const [troll, real] = await ready(OPEN, EASY, ["Pha", "sa_lu"], ["That", "sa_lu"]) as [Device, Device];
    expect(await troll.command({ t: "allyStarter" })).toBeNull();
    expect(await real.command({ t: "allyCreate", name: "Hội Thật", tag: "THAT" })).toBeNull();
    const outer = gate(troll);
    expect(await start(troll, outer)).toBeNull();
    expect(await start(real, outer)).toContain("đang công ải này");
    // Rút còn 1 phút cho bài thử đỡ phải ngồi chờ. Đường đi chơi thử nhanh gấp đôi nên là 30 giây.
    const { muster } = PASS;
    Object.assign(PASS, { muster: 1 });
    try {
      await real.until(() => gate(real).assault === null, 60_000);
    } finally {
      Object.assign(PASS, { muster });
    }
    expect(await start(troll, outer)).toContain("Đợi");
    expect(await start(real, outer)).toBeNull();
  }, 120_000);

  it("hội đang công giải tán thì ải được nhả ngay", async () => {
    const [troll, real] = await ready(OPEN, EASY, ["Pha", "sa_lu"], ["That", "sa_lu"]) as [Device, Device];
    expect(await troll.command({ t: "allyStarter" })).toBeNull();
    expect(await real.command({ t: "allyCreate", name: "Hội Thật", tag: "THAT" })).toBeNull();
    const outer = gate(troll);
    expect(await start(troll, outer)).toBeNull();
    expect(await troll.command({ t: "allyLeave" })).toBeNull();
    await real.until(() => gate(real).assault === null, 10_000);
    expect(await start(real, outer)).toBeNull();
    // Lập lại hội làm quen cũng không phát lệnh lại được ngay.
    expect(await troll.command({ t: "allyStarter" })).toBeNull();
    expect(await real.command({ t: "allyLeave" })).toBeNull();
    await troll.until(() => gate(troll).assault === null, 10_000);
    expect(await start(troll, outer)).toContain("Đợi");
  });

  it("chưa phá Ải Ngoài thì không đưa quân đánh trùm trong Biên viễn được", async () => {
    await ready(OPEN, EASY, ["Anh", "sa_lu"]);
    const set = (key: string, value: unknown) => sql.query("insert into server_settings (key, value) values ($1, $2) on conflict (key) do update set value = excluded.value", [key, JSON.stringify(value)]);
    await reboot(async () => { await set("trum", { bat: false, gio: [12], mau: 1 }); await set("goi_trum", { luc: Date.now(), trum: "co_muoi" }); }, 30);
    const again = await login("Anh");
    const list = () => again.all("bosses").at(-1)?.bosses.list ?? again.all("welcome")[0]!.bosses.list;
    await again.until(() => list().length > 0, 40_000);
    expect(await again.command({ t: "dispatch", troops: { "vach_da:1": 100 }, x: 0, y: 0, boss: { id: list()[0]!.id, face: 0 } })).toContain("chưa phá Ải Ngoài");
  });

  it("Khung Giờ Chiến theo giờ Việt Nam", () => {
    // Thứ Ba 05/01/2027.
    const at = (time: string) => Date.parse(`2027-01-05T${time}:00+07:00`);
    expect(warWindow(at("18:59"))).toBeNull();
    expect(warWindow(at("19:00"))).toBe(at("22:00"));
    expect(warWindow(at("22:00"))).toBeNull();
    expect(warWindow(Date.parse("2027-01-04T20:00:00+07:00"))).toBeNull();
  });
});
