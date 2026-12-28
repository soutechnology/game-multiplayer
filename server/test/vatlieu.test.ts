import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { DRAINED, FRONTIER, GOODS, HOME, REGION, RESOURCES, campRow, regionAt, regionMaterial, type Good, type Region, type Report } from "@game/shared";
import { Sites, landOwner, type SiteState } from "../src/sites.ts";
import { Terrain } from "../src/terrain.ts";
import { clearFog, crowd, login, reboot, sql } from "./device.ts";

const goodOf = ({ content }: SiteState): Good | null => (content.kind === "node" ? content.resource : null);

describe("mỏ theo vùng", () => {
  const sites = new Sites(new Terrain([{ id: 0, seed: 42, innerRadius: 0, outerRadius: 680 }]), 42, 680, 1);
  const mines = sites.near(0, 0, 700).filter((s) => goodOf(s) !== null);
  const land = mines.filter((s) => !s.mine?.sea);
  const count = (region: Region) => {
    const here = land.filter((s) => regionAt(s.x, s.y) === region);
    return { total: here.length, by: Object.fromEntries(GOODS.map((g) => [g, here.filter((s) => goodOf(s) === g).length])) as Record<Good, number> };
  };

  it("mỗi vùng chia bốn loại mỏ thường gần đúng phần đã định, và giàu đúng thứ của mình", () => {
    for (const region of [...HOME, ...FRONTIER, ...DRAINED]) {
      const { by } = count(region);
      const plain = RESOURCES.reduce((n, r) => n + by[r], 0);
      expect(plain, region).toBeGreaterThan(200);
      RESOURCES.forEach((r, i) => expect(Math.abs((by[r] / plain) * 100 - REGION[region].mix[i]!), `${region} ${r}`).toBeLessThan(8));
    }
  });

  it("mỏ vật liệu: vùng nhà chừng một phần hai mươi, vùng giữa một phần mười, đúng thứ của vùng, Rốn Nước không có", () => {
    const share = (regions: readonly Region[]) => {
      const all = regions.map((r) => ({ ...count(r), material: regionMaterial(r)! }));
      for (const { by, material } of all) for (const g of GOODS.slice(RESOURCES.length)) if (g !== material) expect(by[g]).toBe(0);
      return all.reduce((n, a) => n + a.by[a.material], 0) / all.reduce((n, a) => n + a.total, 0);
    };
    expect(share(HOME)).toBeGreaterThan(0.04);
    expect(share(HOME)).toBeLessThan(0.06);
    expect(share([...FRONTIER, ...DRAINED])).toBeGreaterThan(0.08);
    expect(share([...FRONTIER, ...DRAINED])).toBeLessThan(0.12);
    expect(GOODS.slice(RESOURCES.length).every((g) => count("ron_nuoc").by[g] === 0)).toBe(true);
  });

  it("ngoài biển chỉ có cá và xương cá lớn, chừng một phần tư là xương", () => {
    const sea = mines.filter((s) => s.mine?.sea);
    const bones = sea.filter((s) => goodOf(s) === "xuong_ca").length;
    expect(sea.every((s) => ["luong", "xuong_ca"].includes(goodOf(s)!))).toBe(true);
    expect(bones).toBeGreaterThan(20);
    expect(bones / sea.length).toBeLessThan(0.4);
    expect(land.some((s) => goodOf(s) === "xuong_ca")).toBe(false);
  });
});

describe("đi lấy vật liệu", () => {
  it("một chuyến đầy được 30 món vào kho vật liệu, tài nguyên không đổi, đem đổi được", async () => {
    const PACE = 400;
    await crowd(1, ["LayCat", "sa_lu"]);
    await reboot(async () => {
      await sql.query(`update camps set troops = '{"vach_da:1": 3000}', people = 6000`);
      await clearFog();
    }, PACE);
    const device = await login("LayCat");
    device.send({ t: "view", x0: -20, y0: -20, x1: 20, y1: 20 });
    const { camp: home } = device.all("welcome")[0]!.player;
    const find = () => [...device.sites.values()].filter((s) => s.kind === "node" && s.resource === "cat_min" && !s.mine && !s.busy && landOwner(s.x, s.y) === "sa_lu")
      .sort((a, b) => Math.hypot(a.x - home.x, a.y - home.y) - Math.hypot(b.x - home.x, b.y - home.y));
    await device.until(() => find().length > 0);
    let sent = null;
    for (const site of find().slice(0, 8)) if (await device.command({ t: "dispatch", troops: { "vach_da:1": campRow(device.camp).capacity }, x: site.x, y: site.y }) === null) { sent = site; break; }
    expect(sent).toMatchObject({ kind: "node", resource: "cat_min" });
    const gathered = () => device.all("report").map((r) => r.report).find((r): r is Extract<Report, { kind: "gather" }> => r.kind === "gather");
    // Bãi gần nhất xa hay gần tùy chỗ trại được cấp, có khi cả chuyến đi về mất hơn một phút.
    await device.until(() => gathered() !== undefined, 150_000);
    const { trip } = campRow(device.camp);
    const full = Math.min(trip, sent!.kind === "node" ? sent!.points : 0) / trip;
    expect(gathered()).toMatchObject({ resource: "cat_min", amount: Math.floor(30 * full) });
    expect(gathered()!.extra).toBeUndefined();
    expect(device.camp.lore.materials.cat_min).toBeGreaterThanOrEqual(Math.floor(30 * full));
  }, 180_000);

  it("treo bán vật liệu ở chợ, người khác mua thì vào đúng kho ngay", async () => {
    await crowd(1, ["BanNhua", "ky_nguyen"], ["MuaNhua", "ky_nguyen"]);
    await reboot(() => sql.query(`update camps set lore = jsonb_set(lore, '{materials}', '{"nhua_cay": 20}')`));
    const [seller, buyer] = [await login("BanNhua"), await login("MuaNhua")];
    const held = (d: typeof seller) => Math.floor(d.camp.lore.materials.nhua_cay ?? 0);
    expect(await seller.command({ t: "tradeOffer", give: { nhua_cay: 21 }, want: { go: 8_400 }, days: 1 })).toMatch(/không đủ hàng/);
    expect(await seller.command({ t: "tradeOffer", give: { nhua_cay: 2 }, want: { go: 800 }, days: 1 })).toBeNull();
    expect(held(seller)).toBe(18);
    const before = buyer.all("market").length;
    buyer.send({ t: "market" });
    await buyer.until(() => buyer.all("market").length > before);
    expect(await buyer.command({ t: "tradeAccept", trade: buyer.all("market").at(-1)!.list[0]!.id })).toBeNull();
    // 2 món, mất phí 20% và làm tròn xuống còn 1.
    await buyer.until(() => held(buyer) === 21);
  });
});

describe("đổi đặc sản cũ sang vật liệu", () => {
  const [up, down] = readFileSync(new URL("../migrations/0018_vat_lieu.sql", import.meta.url), "utf8").split("-- Down Migration") as [string, string];
  it("cộng dồn đồ đang có, mẻ đang học và đồ quân đang mang về, không mất món nào", async () => {
    await crowd(1, ["DoCu", "ky_nguyen"]);
    await reboot(async () => {
      await sql.query(`update camps set lore = (lore - 'materials') || '{"specials": {"moc_khe": 12.5, "suong_lam": 7, "co_dong": 3, "pho_chim": 1, "bien": 6}}',
        jobs = '[{"id": "a", "kind": "build"}, {"id": "b", "kind": "learn", "specials": {"moc_khe": 2, "suong_lam": 3}}]'`);
      await sql.query(`insert into units (player_id, kind, x, y, army) select id, 'army', 0, 0, '{"load": {"resource": "go", "amount": 5, "round": 1, "special": {"region": "vo_da", "count": 4}}}' from players`);
      await sql.query(`insert into reports (id, player_id, created_at, body) select gen_random_uuid(), id, now(), '{"kind": "gather", "resource": "go", "amount": 5, "round": 1, "special": {"region": "tau_dam", "count": 9}}' from players`);
      await sql.query(up);
      const row = async (query: string) => (await sql.query(query)).rows[0];
      expect(await row("select lore, jobs from camps")).toMatchObject({
        lore: { materials: { nhua_cay: 19.5, da_phien: 3, bun_den: 1, xuong_ca: 6 } }, jobs: [{ id: "a", kind: "build" }, { id: "b", materials: { nhua_cay: 5 } }],
      });
      expect((await row("select army->'load' as load from units where army is not null")).load).toEqual({ resource: "go", amount: 5, round: 1, extra: { material: "sung_thu", count: 4 } });
      expect((await row("select body from reports where body ? 'extra'")).body.extra).toEqual({ material: "go_noi", count: 9 });
      expect((await sql.query("select 1 from camps where lore ? 'specials' or jsonb_path_exists(jobs, '$[*].specials')")).rowCount).toBe(0);
      await sql.query(down);
      expect((await row("select lore from camps")).lore.specials).toEqual({ moc_khe: 19.5, thach_ban: 3, co_thu: 1, bien: 6 });
      await sql.query("delete from units where army is not null; delete from reports; update camps set jobs = '[]'");
      await sql.query(up.replaceAll("CREATE FUNCTION", "CREATE OR REPLACE FUNCTION"));
    });
    expect((await login("DoCu")).camp.lore.materials.nhua_cay).toBeGreaterThanOrEqual(19.5);
  });
});
