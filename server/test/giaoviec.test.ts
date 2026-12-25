import { describe, expect, it } from "vitest";
import { FOG_CELL, STAMINA, gameDay, campRow, walkableFrom, type Report, type Site } from "@game/shared";
import { landOwner } from "../src/sites.ts";
import { Device, clearFog, crowd, login, openGround, reboot, sql } from "./device.ts";

const PACE = 400;
const TROOPS = { "vach_da:1": 300 };
const all = (device: Device) => [...device.all("welcome").flatMap((w) => w.reports), ...device.all("report").map((r) => r.report)];
const of = <K extends Report["kind"]>(device: Device, kind: K) => all(device).filter((r): r is Extract<Report, { kind: K }> => r.kind === kind);
const army = (device: Device) => [...device.units.values()].find((u) => u.army);

async function ready(name: string, edit = ""): Promise<Device> {
  await crowd(1, [name, "sa_lu"]);
  await reboot(async () => { await sql.query(`update camps set troops = '{"vach_da:1": 3000}', people = 6000 ${edit}`); }, PACE);
  const device = await login(name);
  device.send({ t: "view", x0: -20, y0: -20, x1: 20, y1: 20 });
  await device.until(() => device.sites.size > 0);
  return device;
}
/** Chỗ gần trại nhất đi bộ tới được. Trại có thể nằm sát ranh giới, nên chỉ tính chỗ trong vùng nhà, nơi giao việc được. */
function nearest(device: Device, ok: (s: Site) => boolean): Site {
  const { camp } = device.all("welcome")[0]!.player;
  const reach = walkableFrom(camp.x, camp.y + 2, (x, y) => device.canWalk(x, y));
  return [...device.sites.values()].filter((s) => ok(s) && !s.busy && landOwner(s.x, s.y) === "sa_lu" && reach.has(s.id)).sort((a, b) => Math.hypot(a.x - camp.x, a.y - camp.y) - Math.hypot(b.x - camp.x, b.y - camp.y))[0]!;
}

/** Ở nhịp này một ngày trong game chỉ dài 216 giây, mà sang ngày mới thì số vòng đếm lại từ đầu. Ngày sắp hết thì đợi sang ngày sau. */
async function freshDay(): Promise<void> {
  const today = gameDay(Date.now(), PACE);
  if (gameDay(Date.now() + 60_000, PACE) === today) return;
  while (gameDay(Date.now(), PACE) === today) await new Promise((done) => setTimeout(done, 200));
}

describe("giao việc", () => {
  it("đạo tự đi lấy tiếp tới khi hết phần có ích của ngày, rồi ở lại trại", async () => {
    const device = await ready("Lấy Gỗ", `, gather = '{"day": ${gameDay(Date.now(), PACE)}, "count": 0}'`);
    const { armies } = campRow(device.camp);
    await freshDay();
    await reboot(() => sql.query("update camps set gather = $1", [JSON.stringify({ day: gameDay(Date.now(), PACE), count: 3 * armies - 2 })]), PACE);
    const back = await login("Lấy Gỗ");
    back.send({ t: "view", x0: -20, y0: -20, x1: 20, y1: 20 });
    await back.until(() => back.sites.size > 0);
    const site = nearest(back, (s) => s.kind === "node" && s.resource === "go");
    expect(await back.command({ t: "dispatch", troops: TROOPS, x: site.x, y: site.y, chore: true })).toBeNull();
    expect(army(back)!.army!.chore).toMatchObject({ what: "go" });
    await back.until(() => of(back, "note").some((r) => r.text.includes("Việc đã giao")), 60_000);
    expect(of(back, "gather").map((r) => r.resource)).toEqual(["go", "go"]);
    expect(army(back)).toBeUndefined();
    expect(back.camp.gather.count).toBe(3 * armies);
  }, 150_000);

  it("săn quanh trại tới khi hết sức bền", async () => {
    const device = await ready("Săn Thú", `, stamina = ${STAMINA.perFight * 1.5}`);
    const site = nearest(device, (s) => s.kind === "beast" && s.level <= 2);
    expect(await device.command({ t: "dispatch", troops: TROOPS, x: site.x, y: site.y, chore: true })).toBeNull();
    await device.until(() => of(device, "battle").length === 1, 60_000);
    expect(of(device, "battle")[0]!.won).toBe(true);
    // Sức bền tự hồi trong lúc đi, nên có thể thêm vài trận rồi mới nghỉ.
    await device.until(() => of(device, "note").some((r) => r.text.includes("Việc đã giao")) || of(device, "battle").length >= 2, 60_000);
  }, 130_000);

  it("gọi về thì thôi việc, và chỉ giao được ở vùng nhà", async () => {
    const device = await ready("Thôi Việc");
    const site = nearest(device, (s) => s.kind === "node" && s.resource === "luong");
    expect(await device.command({ t: "dispatch", troops: TROOPS, x: site.x, y: site.y, chore: true })).toBeNull();
    const { id } = army(device)!;
    expect(await device.command({ t: "recall", unitId: id })).toBeNull();
    expect(device.units.get(id)?.army?.chore).toBeUndefined();
    await device.until(() => !device.units.has(id), 30_000);
    expect(army(device)).toBeUndefined();
    await reboot(clearFog, PACE);
    const again = await login("Thôi Việc");
    const { x, y } = await openGround();
    expect(await again.command({ t: "dispatch", troops: TROOPS, x, y, chore: true })).toMatch(/vùng nhà/);
  }, 60_000);
});

describe("dò tiếp", () => {
  it("trinh sát tự bay tới phần mây gần nhất, hai trinh sát không dò trùng chỗ", async () => {
    const device = await ready("Dò Mây");
    const scouts = [...device.units.values()].filter((u) => u.kind === "scout");
    for (const { id } of scouts) expect(await device.command({ t: "explore", unitId: id })).toBeNull();
    const goals = scouts.map(({ id }) => device.units.get(id)!.march!.path.at(-1)!);
    for (const [x, y] of goals) expect(device.cells.has(`${Math.floor(x / FOG_CELL)},${Math.floor(y / FOG_CELL)}`)).toBe(false);
    expect(Math.hypot(goals[0]![0] - goals[1]![0], goals[0]![1] - goals[1]![1])).toBeGreaterThan(20);
    const site = nearest(device, (s) => s.kind === "node");
    await device.command({ t: "dispatch", troops: TROOPS, x: site.x, y: site.y });
    expect(await device.command({ t: "explore", unitId: army(device)!.id })).toBe("Chỉ trinh sát mới đi dò mây được.");
  }, 60_000);
});
