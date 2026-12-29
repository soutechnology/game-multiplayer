import { describe, expect, it } from "vitest";
import { Device, clearFog, crowd, login, openGround, putArmy, reboot, sql } from "./device.ts";

const idOf = (d: Device) => d.all("welcome")[0]!.player.id;
const notes = (d: Device) => [...d.all("welcome").flatMap((m) => m.reports), ...d.all("report").map((m) => m.report)].flatMap((r) => (r.kind === "note" ? [r.text] : []));
const stock = async (id: string) => (await sql.query("select food as luong, wood as go, stone as da from camps where player_id = $1", [id])).rows[0];

/** An (sa_lu) có trại ở vùng giữa với vài triệu tài nguyên, Địch (lam_uoc) đứng gần đó. */
async function setup(guards: number) {
  const [an, dich] = await crowd(300, ["Anh", "sa_lu"], ["Dich", "lam_uoc"]) as [Device, Device];
  const spot = await openGround();
  const ids: string[] = [];
  const [anId, dichId] = [idOf(an), idOf(dich)];
  await reboot(async () => {
    await sql.query("update players set camp_x = $2, camp_y = $3 where id = $1", [anId, spot.x, spot.y]);
    await sql.query("update camps set troops = $2, food = 3e6, wood = 3e6, stone = 3e6, war = war || '{\"newbieUntil\": 0}' where player_id = $1", [anId, JSON.stringify(guards ? { "sao_vot:1": guards } : {})]);
    ids.push(await putArmy(dichId, spot.x + 8, spot.y, 2_000), await putArmy(dichId, spot.x, spot.y + 8, 2_000));
    await clearFog();
  }, 300);
  return { ids, anId, dichId, an: await login("Anh"), dich: await login("Dich") };
}

describe("cướp trại", () => {
  it("trại không còn lính thì đạo nào tới cũng khiêng của về, đi liên tiếp được", async () => {
    const { ids, anId, dichId, an, dich } = await setup(0);
    for (const unitId of ids) expect(await dich.command({ t: "march", unitId, x: 0, y: 0, plunder: anId })).toBeNull();
    await expect.poll(() => notes(an).filter((t) => t.includes("vào cướp trại của bạn")).length, { timeout: 60_000 }).toBe(2);
    // Hai đạo đang khiêng hàng về: món chính nằm ở load, các món còn lại ở spoils.
    const loads = async () => (await sql.query("select army->'load' as load from units where kind = 'army' and player_id = $1", [dichId])).rows.map((r) => r.load);
    await expect.poll(async () => (await loads()).filter(Boolean).length, { timeout: 30_000 }).toBe(2);
    for (const load of await loads()) expect(Object.keys(load.spoils)).toHaveLength(2 + (load.spoils.quang ? 1 : 0));
    const theirs = await stock(anId);
    for (const resource of ["luong", "go", "da"]) expect(Number(theirs[resource])).toBeLessThan(3e6);
  }, 150_000);

  it("trại còn lính thì phải đánh thắng đội giữ trại trước; đang có khiên thì không đi cướp được", async () => {
    const { ids, anId, an, dich } = await setup(30);
    expect(await dich.command({ t: "march", unitId: ids[0], x: 0, y: 0, plunder: anId })).toBeNull();
    await expect.poll(() => notes(an).some((t) => t.includes("vào cướp trại của bạn")), { timeout: 60_000 }).toBe(true);
    expect(an.all("report").some((m) => m.report.kind === "duel")).toBe(true);
    await reboot(() => sql.query("update camps set war = war || jsonb_build_object('shieldUntil', $2::float8) where player_id = $1", [anId, Date.now() + 3_600_000]), 300);
    expect(await (await login("Dich")).command({ t: "march", unitId: ids[1], x: 0, y: 0, plunder: anId })).toMatch(/khiên/);
  }, 150_000);
});
