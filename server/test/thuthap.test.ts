import { describe, expect, it } from "vitest";
import { FOG_CELL, walkableFrom, type Report, type Site } from "@game/shared";
import { landOwner } from "../src/sites.ts";
import { Device, crowd, login, reboot, sql } from "./device.ts";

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
/** Chỗ gần trại nhất đi bộ tới được. Trại có thể nằm sát ranh giới, nên chỉ tính chỗ trong vùng nhà, nơi không bị ai tranh. */
function nearest(device: Device, ok: (s: Site) => boolean): Site {
  const { camp } = device.all("welcome")[0]!.player;
  const reach = walkableFrom(camp.x, camp.y + 2, (x, y) => device.canWalk(x, y));
  return [...device.sites.values()].filter((s) => ok(s) && !s.busy && landOwner(s.x, s.y) === "sa_lu" && reach.has(s.id)).sort((a, b) => Math.hypot(a.x - camp.x, a.y - camp.y) - Math.hypot(b.x - camp.x, b.y - camp.y))[0]!;
}

describe("thu thập", () => {
  it("đi đúng một chuyến rồi ở lại trại, kể cả đạo còn ghi việc cả ngày từ bản cũ", async () => {
    await ready("MotChuyen");
    const device = await login("MotChuyen");
    device.send({ t: "view", x0: -20, y0: -20, x1: 20, y1: 20 });
    await device.until(() => device.sites.size > 0);
    const site = nearest(device, (s) => s.kind === "node" && s.resource === "go");
    expect(await device.command({ t: "dispatch", troops: TROOPS, x: site.x, y: site.y })).toBeNull();
    await reboot(() => sql.query(`update units set army = army || '{"chore": {"what": "go", "troops": {"vach_da:1": 300}}}' where army is not null`), PACE);
    const back = await login("MotChuyen");
    await back.until(() => of(back, "gather").length === 1 && !army(back), 60_000);
    await new Promise((done) => setTimeout(done, 1_000));
    expect(army(back)).toBeUndefined();
  }, 90_000);
});

describe("dò tiếp", () => {
  it("trinh sát tự bay tới phần mây gần nhất, hai trinh sát không dò trùng chỗ", async () => {
    const device = await ready("DoMay");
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

describe("đất lớn theo trại", () => {
  it("trại cỡ lớn thì bầy và bãi quanh trại lên cấp", async () => {
    const before = await ready("TraiNho");
    // Cấp trung bình của bầy quanh trại.
    const average = (d: Device) => {
      const { camp } = d.all("welcome")[0]!.player;
      const near = [...d.sites.values()].filter((s) => s.kind === "beast" && !s.alpha && Math.hypot(s.x - camp.x, s.y - camp.y) < 40);
      return near.reduce((n, s) => n + s.level, 0) / near.length;
    };
    const was = average(before);
    await reboot(async () => { await sql.query(`update camps set craft = jsonb_set(jsonb_set(craft, '{ranks,quay_quan}', '18'), '{ranks,hai_luom}', '18')`); }, PACE);
    const after = await login("TraiNho");
    after.send({ t: "view", x0: -20, y0: -20, x1: 20, y1: 20 });
    await after.until(() => after.sites.size > 0);
    // Trại cỡ 17 thì quanh đó chủ yếu là bầy cấp 9 đến 11.
    expect(average(after)).toBeGreaterThan(Math.max(was + 2, 8));
  });
});
