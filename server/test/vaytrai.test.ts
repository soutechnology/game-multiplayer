import { randomUUID } from "node:crypto";
import { describe, expect, it } from "vitest";
import { SURRENDER, type SiegeView } from "@game/shared";
import { Device, clearFog, crowd, login, openGround, putArmy, reboot, sql } from "./device.ts";

const idOf = (d: Device) => d.all("welcome")[0]!.player.id;
const campOf = (d: Device) => d.all("moved").at(-1)?.camp ?? d.all("welcome")[0]!.player.camp;
const siegeOf = (d: Device): SiegeView | undefined => d.all("sieges").at(-1)?.sieges[0];
const notes = (d: Device) => [...d.all("welcome").flatMap((m) => m.reports), ...d.all("report").map((m) => m.report)].flatMap((r) => (r.kind === "note" ? [r.text] : []));

const endProtection = () => sql.query("update camps set war = war || '{\"newbieUntil\": 0}'");

/** An (sa_lu) có trại ở vùng giữa, Địch (lam_uoc) và Ba (lam_uoc) ở liên minh khác. */
async function besieged(pace: number, guards: number, armies: [who: "an" | "dich", dx: number, dy: number, count: number][]) {
  const [an, dich] = await crowd(1, ["Anh", "sa_lu"], ["Dich", "lam_uoc"]) as [Device, Device];
  expect(await an.command({ t: "allyCreate", name: "Người Giữ Lửa", tag: "LUA", color: 1 })).toBeNull();
  expect(await dich.command({ t: "allyCreate", name: "Rừng Sâu", tag: "RUNG", color: 2 })).toBeNull();
  const spot = await openGround();
  const ids: string[] = [];
  const ready = async () => {
    await sql.query("update players set camp_x = $2, camp_y = $3 where id = $1", [idOf(an), spot.x, spot.y]);
    await sql.query("update camps set troops = $2 where player_id = $1", [idOf(an), JSON.stringify(guards ? { "sao_vot:1": guards } : {})]);
    for (const [who, dx, dy, count] of armies) ids.push(await putArmy(idOf(who === "an" ? an : dich), spot.x + dx, spot.y + dy, count));
    await clearFog();
  };
  await reboot(ready);
  const [an2, dich2] = await Promise.all(["Anh", "Dich"].map(login)) as [Device, Device];
  expect(await dich2.command({ t: "siegeDeclare", player: idOf(an) })).toMatch(/bảo vệ người mới/);
  await reboot(endProtection);
  const [an3, dich3] = await Promise.all(["Anh", "Dich"].map(login)) as [Device, Device];
  expect(await an3.command({ t: "siegeDeclare", player: idOf(dich) })).toMatch(/vùng an toàn/);
  expect(await dich3.command({ t: "siegeDeclare", player: idOf(an) })).toBeNull();
  expect(await dich3.command({ t: "siegeDeclare", player: idOf(an) })).toMatch(/đang bị vây/);
  await an3.until(() => siegeOf(an3) !== undefined);
  expect(siegeOf(an3)).toMatchObject({ mine: "owner", stage: "declared", owner: { name: "Tộc Anh" }, by: { tag: "RUNG" }, ...spot });
  await dich3.until(() => siegeOf(dich3)?.mine === "by");
  const { opensAt, closesAt } = siegeOf(an3)!;
  expect(opensAt - Date.now()).toBeGreaterThan(24 * 3_600_000 - 5_000);
  expect(new Date(opensAt + 7 * 3_600_000).getUTCHours()).toBe(19);
  expect((closesAt - opensAt) / 3_600_000).toBe(3);
  await openWindow(pace);
  return { spot, ids, an: await login("Anh"), dich: await login("Dich"), anId: idOf(an), dichId: idOf(dich) };
}
/** Bật lại máy chủ ngay giữa Giờ Chiến. */
const openWindow = (pace: number, seconds = 600) => reboot(() => sql.query(
  "update sieges set body = body || jsonb_build_object('opensAt', $1::float8, 'closesAt', $2::float8)", [Date.now(), Date.now() + seconds * 1_000]), pace);

describe("vây trại", () => {
  it("bên đi vây chưa đưa quân tới vẫn thấy trại đang bị vây", async () => {
    const { dich, anId } = await besieged(1, 0, []);
    await dich.until(() => dich.all("others").some((m) => m.show.some((o) => o.kind === "camp" && o.id.includes(anId))), 5_000);
  });

  it("lính trong trại tự ra giữ, vỡ hai mặt thì bị chiếm, có lệnh thì trại bị hủy: để lại phế tích, về vùng nhà, còn quân", async () => {
    const { spot, ids, an, dich, anId, dichId } = await besieged(300, 60, [["dich", 6, 0, 4_000], ["dich", 0, 6, 4_000]]);
    const id = siegeOf(dich)?.id ?? (await dich.until(() => siegeOf(dich) !== undefined), siegeOf(dich)!.id);
    expect(await dich.command({ t: "siegeRaze", siege: id, on: true })).toMatch(/không chiếm trại này/);
    expect(await dich.command({ t: "march", unitId: ids[0], x: 0, y: 0, siege: { id, face: 2 } })).toBeNull();
    expect(await dich.command({ t: "march", unitId: ids[1], x: 0, y: 0, siege: { id, face: 1 } })).toBeNull();
    await an.until(() => an.all("news").some(({ news }) => news.kind === "alarm" && news.target === "trai"));
    // Đội giữ rào do máy chủ cử ra, người chơi không điều được, và người đứng ngoài thấy cả hai bên.
    await an.until(() => [...an.units.values()].some((u) => u.army?.garrison && u.army.task.kind === "duel"), 20_000);
    const guard = [...an.units.values()].find((u) => u.army?.garrison)!;
    expect(await an.command({ t: "recall", unitId: guard.id })).toMatch(/giữ rào/);
    await an.until(() => an.all("others").some((m) => m.show.some((o) => o.duel?.foeId === guard.id && o.duel.battle.history.length > 0)));

    await an.until(() => an.camp.war.occupied, 60_000);
    await an.until(() => siegeOf(an)?.stage === "occupied");
    expect(siegeOf(an)!.mine).toBe("owner");
    expect(await an.command({ t: "train", barracks: "trai_bo", branch: "vach_da", tier: 1, count: 1 })).toMatch(/đang bị chiếm/);
    expect(await an.command({ t: "dispatch", troops: { "sao_vot:1": 1 }, x: spot.x, y: spot.y + 5 })).toMatch(/đang bị chiếm|không đủ/);
    expect(await dich.command({ t: "siegeRaze", siege: id, on: true })).toBeNull();
    await an.until(() => siegeOf(an)?.raze === true);

    await openWindow(300, 0);
    const [an2, dich2] = await Promise.all(["Anh", "Dich"].map(login)) as [Device, Device];
    await expect.poll(async () => (await sql.query("select 1 from sieges")).rowCount, { timeout: 15_000 }).toBe(0);
    await expect.poll(async () => (await sql.query("select x, y, name, by_name from ruins")).rows).toEqual([{ ...spot, name: "Tộc Anh", by_name: "Rừng Sâu" }]);
    const { rows: [row] } = await sql.query("select camp_x, camp_y, buildings, craft, war, troops, food, away from camps join players on id = player_id where player_id = $1", [anId]);
    expect(Math.hypot(row.camp_x, row.camp_y)).toBeGreaterThan(470);
    // Trại bị hủy thì nhà về cỡ nhỏ, còn Bậc Trại giữ nguyên.
    expect(row.buildings.trai_bo.level).toBe(1);
    expect(row.craft.ranks.quay_quan).toBe(18);
    expect(row.war).toMatchObject({ occupied: false, best: { trai_bo: 3 } });
    expect(row.war.shieldUntil).toBeGreaterThan(Date.now());
    expect(row.food).toBeLessThan(5_000_000);
    await an2.until(() => notes(an2).some((t) => t.includes("đã bị Rừng Sâu hủy")));
    expect(campOf(an2)).toEqual({ x: row.camp_x, y: row.camp_y });
    await dich2.until(() => notes(dich2).some((t) => t.startsWith("Bạn được chia")));
    const { rows: [winner] } = await sql.query("select war from camps where player_id = $1", [dichId]);
    expect(winner.war.lootPoints).toBeGreaterThan(0);
    // Cuộc vây xong thì quân đi vây tự về.
    await expect.poll(async () => (await sql.query("select count(*)::int as n from units where kind = 'army' and army->'task'->>'kind' = 'camp'")).rows[0].n, { timeout: 15_000 }).toBe(0);
  }, 150_000);

  it("giữ được hết giờ thì có khiên và liên minh kia phải chờ; bỏ chỗ sớm thì dời về vùng nhà còn nguyên", async () => {
    const { ids, an, dich, anId } = await besieged(300, 0, [["dich", 6, 0, 500], ["an", 5, 1, 4_000]]);
    await dich.until(() => siegeOf(dich) !== undefined);
    const { id } = siegeOf(dich)!;
    expect(await an.command({ t: "march", unitId: ids[1], x: 0, y: 0, siege: { id, face: 2 } })).toBeNull();
    await an.until(() => siegeOf(an)!.faces[2]!.defenders === 1, 15_000);
    expect(await dich.command({ t: "march", unitId: ids[0], x: 0, y: 0, siege: { id, face: 2 } })).toBeNull();
    await an.until(() => an.all("report").some(({ report }) => report.kind === "duel" && report.won), 90_000);
    expect(an.units.get(ids[1]!)!.army!.task).toMatchObject({ kind: "camp", face: 2 });
    expect(siegeOf(an)!.faces[2]!.left).toBeGreaterThan(0.5);

    await openWindow(1, 0);
    await expect.poll(async () => (await sql.query("select 1 from sieges")).rowCount, { timeout: 15_000 }).toBe(0);
    const dich2 = await login("Dich");
    expect(await dich2.command({ t: "siegeDeclare", player: anId })).toMatch(/có khiên/);
    await reboot(() => sql.query("update camps set war = war || '{\"shieldUntil\": 0}'"));
    const dich3 = await login("Dich");
    expect(await dich3.command({ t: "siegeDeclare", player: anId })).toMatch(/phải chờ đủ/);
    await reboot(() => sql.query("update camps set war = war || '{\"truces\": {}}'"));
    const [an4, dich4] = await Promise.all(["Anh", "Dich"].map(login)) as [Device, Device];
    expect(await dich4.command({ t: "siegeDeclare", player: anId })).toBeNull();
    expect(await an4.command({ t: "siegeLeave" })).toBeNull();
    await an4.until(() => siegeOf(an4) === undefined && Math.hypot(campOf(an4).x, campOf(an4).y) > 470);
    expect(an4.camp.buildings.trai_bo.level).toBe(3);
    expect(an4.camp.war.exileUntil).toBeGreaterThan(Date.now());
  }, 150_000);

  it("bị chiếm rồi mà phá được hai mặt trong Giờ Chiến sau thì giải vây xong, trại ở nguyên chỗ", async () => {
    const { spot, anId } = await besieged(300, 0, [["an", 6, 0, 4_000], ["an", 0, 6, 4_000]]);
    await reboot(async () => {
      await sql.query("update sieges set body = body || jsonb_build_object('stage', 'occupied', 'opensAt', $1::float8, 'closesAt', $2::float8)", [Date.now(), Date.now() + 600_000]);
      await sql.query("update camps set war = war || '{\"occupied\": true}' where player_id = $1", [anId]);
    }, 300);
    const an = await login("Anh");
    await an.until(() => siegeOf(an) !== undefined);
    const { id } = siegeOf(an)!;
    const armies = [...an.units.values()].filter((u) => u.army);
    for (const unit of armies) expect(await an.command({ t: "march", unitId: unit.id, x: 0, y: 0, siege: { id, face: unit.x > spot.x + 3 ? 2 : 1 } })).toBeNull();
    await an.until(() => !an.camp.war.occupied, 60_000);
    expect(campOf(an)).toEqual(spot);
    expect(an.camp.war.shieldUntil).toBeGreaterThan(Date.now());
  }, 120_000);

  /** Trại của Anh đã bị chiếm, còn lâu mới tới Giờ Chiến sau. */
  const occupied = async (pace: number, dichId: string, anId: string) => {
    await reboot(async () => {
      await sql.query("update sieges set body = body || jsonb_build_object('stage', 'occupied', 'opensAt', $1::float8, 'closesAt', $2::float8, 'fighters', $3::jsonb)",
        [Date.now() + 600_000, Date.now() + 900_000, JSON.stringify([dichId])]);
      await sql.query("update camps set war = war || '{\"occupied\": true}' where player_id = $1", [anId]);
    }, pace);
    const both = await Promise.all(["Anh", "Dich"].map(login)) as [Device, Device];
    for (const d of both) await d.until(() => siegeOf(d) !== undefined);
    return both;
  };

  it("xin đầu hàng ở lại: được đồng ý thì trại ở nguyên chỗ, hai bên không đánh nhau, nộp cống đủ ngày rồi hết hạn", async () => {
    const { spot, anId, dichId } = await besieged(1, 0, []);
    const [an, dich] = await occupied(1, dichId, anId);
    const { id } = siegeOf(dich)!;
    expect(await dich.command({ t: "siegeAnswer", siege: id, yes: true })).toMatch(/Không có lời xin/);
    expect(await dich.command({ t: "siegePlea", how: "rut" })).toMatch(/không bị chiếm/);
    const plea = { t: "siegePlea" as const, id: randomUUID(), how: "o_lai" as const };
    expect(await an.command(plea)).toBeNull();
    expect(await an.command(plea)).toBeNull();
    await dich.until(() => siegeOf(dich)?.plea === "o_lai");
    expect(await an.command({ t: "siegeAnswer", siege: id, yes: true })).toMatch(/không chiếm trại này/);
    expect(await dich.command({ t: "siegeAnswer", siege: id, yes: true })).toBeNull();
    await an.until(() => siegeOf(an) === undefined && an.all("sieges").at(-1)!.tributes.length === 1);
    expect(an.all("sieges").at(-1)!.tributes[0]).toMatchObject({ payer: { name: "Tộc Anh" }, to: { tag: "RUNG" }, taking: false, paid: 0 });
    expect(campOf(an)).toEqual(spot);
    expect(an.camp.war.occupied).toBe(false);

    // Hết khiên và hết hạn chờ thì vẫn còn hiệp định giữ yên.
    await reboot(async () => {
      await sql.query("update camps set war = war || '{\"shieldUntil\": 0, \"truces\": {}}'");
      await sql.query("update tributes set paid = $1, next_at = now() + interval '6 seconds'", [SURRENDER.days - 1]);
    });
    const [an2, dich2] = await Promise.all(["Anh", "Dich"].map(login)) as [Device, Device];
    expect(await dich2.command({ t: "siegeDeclare", player: anId })).toMatch(/hiệp định đầu hàng/);
    const [before, mine] = [an2.camp.resources.go, dich2.camp.resources.go];
    await dich2.until(() => notes(dich2).some((t) => t.startsWith("Tộc Anh nộp cống ngày 7 trên 7")), 15_000);
    await an2.until(() => notes(an2).some((t) => t.includes("đã hết hạn")));
    expect(dich2.camp.war.lootPoints).toBeGreaterThan(0);
    expect(an2.camp.resources.go).toBeLessThan(before);
    expect(dich2.camp.resources.go).toBeGreaterThan(mine);
    expect((await sql.query("select 1 from tributes")).rowCount).toBe(0);
    expect(await dich2.command({ t: "siegeDeclare", player: anId })).toBeNull();
  }, 90_000);

  it("lời xin bị từ chối thì không xin lại được; xin rút mà không ai trả lời thì hết giờ được rút, dù đã có lệnh hủy", async () => {
    const { anId, dichId } = await besieged(1, 0, []);
    const [an, dich] = await occupied(1, dichId, anId);
    const { id } = siegeOf(dich)!;
    expect(await dich.command({ t: "siegeRaze", siege: id, on: true })).toBeNull();
    expect(await an.command({ t: "siegePlea", how: "o_lai" })).toBeNull();
    expect(await dich.command({ t: "siegeAnswer", siege: id, yes: false })).toBeNull();
    await an.until(() => siegeOf(an)!.refused.includes("o_lai"));
    expect(await an.command({ t: "siegePlea", how: "o_lai" })).toMatch(/đã từ chối/);
    expect(await an.command({ t: "siegePlea", how: "rut" })).toBeNull();
    await openWindow(1, 4);
    const an2 = await login("Anh");
    expect(await an2.command({ t: "siegePlea", how: "rut" })).toMatch(/Đã vào Giờ Chiến/);
    await an2.until(() => Math.hypot(campOf(an2).x, campOf(an2).y) > 470, 15_000);
    expect(an2.camp.buildings.trai_bo.level).toBe(3);
    expect(an2.camp.war.exileUntil - Date.now()).toBeGreaterThan(6.9 * 86_400_000);
    expect((await sql.query("select 1 from ruins union all select 1 from tributes")).rowCount).toBe(0);
  }, 90_000);
});
