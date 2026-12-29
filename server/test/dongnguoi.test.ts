import { randomUUID } from "node:crypto";
import { afterEach, describe, expect, it } from "vitest";
import { FACTIONS, createMarch, homeFaction, newCamp, regionAt, type Faction, type ServerMessage } from "@game/shared";
import { connect, type Db } from "../src/db.ts";
import { World, type Player, type Viewer } from "../src/world.ts";
import { databaseUrl } from "./device.ts";

let db: Db;
/** Một thế giới chỉ nằm trong bộ nhớ, để thêm cả nghìn người mà không phải ghi từng người. */
async function emptyWorld(): Promise<World> {
  db = connect(databaseUrl);
  return World.load(db);
}
afterEach(() => db.destroy());

const settle = (world: World, faction: Faction, x: number, y: number): Player =>
  world["addPlayer"](randomUUID(), `n${world.players.size}`, faction, "hai_luom", "kieu_thanh_moc", x, y, newCamp(Date.now(), regionAt(x, y)));

/** Người xem chỉ ghi lại những gì nhận được. */
function watch(world: World, player: Player): ServerMessage[] {
  const heard: ServerMessage[] = [];
  const viewer: Viewer = { playerId: player.id, token: "", device: "web", expel: () => {}, isOpen: () => true, send: (m) => { heard.push(m); }, sendText: (t) => { heard.push(JSON.parse(t)); } };
  const session = { viewer, player, view: null, sentCells: new Set<string>(), chunks: new Set<string>(), turn: world.sessions.size, seen: new Map(), flags: new Map(), sieges: "" };
  world.sessions.set(viewer, session);
  player.sessions.add(session);
  return heard;
}

describe("Khi đông người", () => {
  it("vùng nhà hết chỗ rộng thì vẫn nhận người mới, trại đứng sát hơn", async () => {
    const world = await emptyWorld();
    const faction = "hai_dang";
    // Lấp kín vùng nhà bằng các trại cách nhau 13 ô, nên không còn chỗ nào cách mọi trại 14 ô.
    for (let y = -650; y <= 650; y += 13) {
      for (let x = -650; x <= 650; x += 13) {
        const radius = Math.hypot(x, y);
        if (radius > 470 && radius < 650 && homeFaction(x, y) === faction) settle(world, faction, x, y);
      }
    }
    const [x, y] = world["pickCampSite"](faction);
    const nearest = Math.min(...[...world.players.values()].map((p) => Math.hypot(p.camp.x - x, p.camp.y - y)));
    expect(nearest).toBeLessThan(14);
    expect(nearest).toBeGreaterThanOrEqual(8);
    expect(homeFaction(x, y)).toBe(faction);
  });

  it("hết chỗ thật thì nói rõ: còn phe khác thì mời sang, cả năm phe đều hết thì báo thế giới đầy", async () => {
    const world = await emptyWorld();
    const join = (faction: Faction) => world.register("nguoi moi", "x", faction, "hai_luom", "kieu_thanh_moc");
    // Lấp mọi vùng nhà bằng các trại cách nhau 7 ô, không chừa chỗ nào.
    for (let y = -651; y <= 651; y += 7) {
      for (let x = -651; x <= 651; x += 7) if (Math.hypot(x, y) > 470 && Math.hypot(x, y) < 651) settle(world, homeFaction(x, y), x, y);
    }
    for (const faction of FACTIONS.slice(0, -1)) await expect(join(faction)).rejects.toThrow("Bạn chọn phe khác");
    await expect(join(FACTIONS.at(-1)!)).rejects.toThrow("Thế giới này đã đủ người");
    const began = performance.now();
    await expect(join(FACTIONS[0])).rejects.toThrow("Thế giới này đã đủ người");
    expect(performance.now() - began).toBeLessThan(20);
  });

  it("vùng nhà còn rộng thì mọi phe đều được đặt trại xa nhau", async () => {
    const world = await emptyWorld();
    for (let i = 0; i < 100; i++) {
      const faction = FACTIONS[i % FACTIONS.length]!;
      const [x, y] = world["pickCampSite"](faction);
      expect(homeFaction(x, y)).toBe(faction);
      for (const { camp } of world.players.values()) expect(Math.hypot(camp.x - x, camp.y - y)).toBeGreaterThanOrEqual(14);
      settle(world, faction, x, y);
    }
  });

  it("chỗ đã mở mây mà đang nằm trong khung bản đồ thì trại ở đó hiện ra, dù xa trại và quân mình", async () => {
    const world = await emptyWorld();
    // Trại thứ ba nằm trong khung nhưng còn mây che, nên không được hiện.
    const [seer, near] = [settle(world, "hai_dang", 500, 0), settle(world, "hai_dang", 600, 0), settle(world, "hai_dang", 500, 150)];
    seer.explored.reveal(600, 0, 40);
    const heard = watch(world, seer);
    const shown = () => heard.splice(0).flatMap((m) => (m.t === "others" ? m.show : [])).map((e) => e.id);
    world["updateSight"](Date.now());
    expect(shown()).toEqual([]);
    const session = [...world.sessions.values()][0]!;
    session.view = { x0: 11, y0: -5, x1: 16, y1: 5 };
    world["updateSight"](Date.now());
    expect(shown()).toEqual([near.campId]);
    session.view = null;
    world["updateSight"](Date.now());
    expect(heard.flatMap((m) => (m.t === "others" ? m.hide : []))).toEqual([near.campId]);
  });

  it("chia lượt tính tầm nhìn vẫn báo đủ, mỗi thứ một lần, và báo khi khuất", async () => {
    const world = await emptyWorld();
    const people = [0, 1, 2, 3, 4].map((i) => settle(world, "hai_dang", 500 + i * 5, 0));
    // Chỉ thấy người khác ở chỗ đã mở mây.
    for (const p of people) p.explored.reveal(500, 0, 100);
    const heard = people.map((p) => watch(world, p));
    world["sightParts"] = 4;
    for (let i = 0; i < 6; i++) world["updateSight"](Date.now());
    const camps = (list: ServerMessage[]) => list.flatMap((m) => (m.t === "others" ? m.show : [])).map((e) => e.id).sort();
    for (const [i, player] of people.entries()) expect(camps(heard[i]!)).toEqual(people.filter((p) => p !== player).map((p) => p.campId).sort());

    people[0]!.camp = { x: -600, y: 0 };
    for (let i = 0; i < 4; i++) world["updateSight"](Date.now());
    for (const list of heard.slice(1)) expect(list.flatMap((m) => (m.t === "others" ? m.hide : []))).toEqual([people[0]!.campId]);
  });

  it("vật đang đi chỉ được gửi đủ một lần, sau đó chỉ gửi hướng đi mới", async () => {
    const world = await emptyWorld();
    const [seer, walker] = [settle(world, "hai_dang", 500, 0), settle(world, "hai_dang", 520, 0)];
    seer.explored.reveal(500, 0, 100);
    const heard = watch(world, seer);
    const now = Date.now();
    const id = randomUUID();
    world["addUnit"](walker, { id, kind: "scout", x: 500, y: 10, army: null, march: createMarch([[500, 10], [500, -10]], 1, now) });
    const step = (at: number) => { heard.length = 0; world["updateSight"](at); return heard.flatMap((m) => (m.t === "others" ? [m] : [])); };
    expect(step(now)[0]!.show.map((e) => e.id)).toContain(id);
    expect(step(now + 1_000)).toEqual([]);
    const [later] = step(now + 3_000);
    expect(later!.show).toEqual([]);
    expect(later!.move![0]!.slice(0, 5)).toEqual([id, 500, 7, 0, -1]);
  });

  it("nhiều người nói kênh thế giới cùng lúc thì gom lại, không mất dòng nào và giữ đúng thứ tự", async () => {
    const world = await emptyWorld();
    const [a, b] = [settle(world, "hai_dang", 500, 0), settle(world, "hai_dang", 520, 0)];
    const heard = watch(world, a);
    const say = (seq: number) => world.chat["shout"]({ id: randomUUID(), seq, channel: "the_gioi", from: b.id, name: b.name, tag: null, faction: b.faction, at: Date.now(), text: `dòng ${seq}` });
    for (let seq = 1; seq <= 5; seq++) say(seq);
    const chats = () => heard.flatMap((m) => (m.t === "chat" ? [m.lines.map((l) => l.seq)] : []));
    expect(chats()).toEqual([[1]]);
    // Dòng bị quản trị viên xóa trong lúc đang chờ thì không được hiện ra nữa.
    await world.chat.erase(world.chat["waiting"][1]!.id);
    await expect.poll(chats, { timeout: 3_000 }).toEqual([[1], [2, 4, 5]]);
  });
});
