import { describe, expect, it } from "vitest";
import { newCamp, type Army, type OtherEntity, type Site } from "@game/shared";
import { canDrag, commandFor, dragTag, planDrop, type Drop, type DropContext } from "../src/game/dragOrder.ts";

const NOW = Date.UTC(2026, 0, 1);
const army = (soldiers: number, task: Army["task"] = { kind: "return" }) => ({ troops: { "vach_da:1": soldiers }, wounded: {}, task, load: null }) as unknown as Army;
const wolf = (level: number) => ({ id: "10,12", x: 10, y: 12, kind: "beast", beast: "oc_bun", level }) as unknown as Site;
const wood = { id: "20,20", x: 20, y: 20, kind: "node", resource: "go", level: 1 } as unknown as Site;
const foe = { id: "dich", kind: "army", name: "An", faction: "sa_lu", x: 30.5, y: 30.5 } as unknown as OtherEntity;
const ctx: DropContext = {
  camp: newCamp(NOW), faction: "moc_khe", now: NOW, pace: 1,
  tile: () => undefined, site: (id) => [wolf(1), wolf(10), wood].find((s) => s.id === id), other: (id) => (id === "dich" ? foe : undefined), ownOutpost: () => false, friend: () => false,
};
const beast = (level: number): DropContext => ({ ...ctx, site: () => wolf(level) });
const unit = (soldiers: number, task?: Army["task"]) => ({ id: "dao", army: army(soldiers, task) });
const march = (x: number, y: number) => ({ t: "march", unitId: "dao", x, y });

describe("kéo đạo quân tới chỗ mới", () => {
  it("kéo vào bãi tài nguyên hay đất trống thì đi luôn", () => {
    expect(planDrop(unit(100), { kind: "site", id: "20,20", x: 20, y: 20 }, ctx)).toEqual({ kind: "send", order: march(20, 20) });
    expect(planDrop(unit(100), { kind: "ground", x: 5, y: 6 }, ctx)).toEqual({ kind: "send", order: march(5, 6) });
  });
  it("bầy thú đánh thắng được thì đi luôn", () => {
    expect(planDrop(unit(300), { kind: "site", id: "10,12", x: 10, y: 12 }, beast(1))).toEqual({ kind: "send", order: march(10, 12) });
  });
  it("bầy thú đánh không lại thì hỏi trước, kèm số lính sẽ bị thương", () => {
    const plan = planDrop(unit(5), { kind: "site", id: "10,12", x: 10, y: 12 }, beast(10));
    expect(plan).toMatchObject({ kind: "ask", order: march(10, 12) });
    expect(plan.kind === "ask" && plan.text).toMatch(/thua.*trên 5 lính bị thương/);
  });
  it("đánh quân người khác thì luôn hỏi vì không biết trước thắng thua", () => {
    expect(planDrop(unit(100), { kind: "other", id: "dich", x: 30, y: 30 }, ctx)).toMatchObject({ kind: "ask", order: { ...march(30, 30), raid: "dich" } });
  });
  it("thả về trại mình là gọi về, thả vào ải, trùm, cờ thì mở thẻ để chọn", () => {
    expect(planDrop(unit(100, { kind: "hold" }), { kind: "camp", x: 0, y: 0 }, ctx)).toEqual({ kind: "home" });
    for (const kind of ["pass", "boss", "flag"] as const) expect(planDrop(unit(100), { kind, id: "a", x: 1, y: 1 }, ctx)).toEqual({ kind: "card" });
  });
  it("đạo đang đánh, đang thu thập hay đang giữ rào thì không kéo được", () => {
    expect(canDrag(unit(10))).toBe(true);
    expect(canDrag(unit(10, { kind: "fight", until: NOW } as unknown as Army["task"]))).toBe(false);
    expect(canDrag(unit(10, { kind: "gather", until: NOW } as unknown as Army["task"]))).toBe(false);
    expect(canDrag(unit(10, { kind: "duel" } as unknown as Army["task"]))).toBe(false);
    expect(canDrag({ id: "s", army: null })).toBe(false);
  });
});

describe("đạo đã về tới trại trong lúc đang kéo hoặc đang hỏi", () => {
  const held = { id: "dao", army: { ...army(40), leaders: { chief: "ma_phi_van" } } as unknown as Army };
  const order = { t: "march", unitId: "dao", x: 10, y: 12, raid: "dich" } as const;
  it("đạo còn ở ngoài thì đổi hướng như thường", () => {
    expect(commandFor(order, held, true)).toEqual(order);
  });
  it("đạo đã vào trại thì xuất quân lại đúng lính và tướng đang giữ", () => {
    expect(commandFor(order, held, false)).toEqual({ t: "dispatch", troops: { "vach_da:1": 40 }, leaders: { chief: "ma_phi_van" }, x: 10, y: 12, raid: "dich" });
  });
});

describe("bảng tên ở chỗ đang kéo tới", () => {
  const at = (kind: Drop["kind"], id?: string): Drop => ({ kind, id, x: 10, y: 12 });
  it("nói rõ chỗ đó là gì và buông ra thì làm gì", () => {
    expect(dragTag(unit(100), at("site", "20,20"), ctx)).toEqual({ title: "Mỏ gỗ cấp 1", note: "Thu thập", tone: "go" });
    expect(dragTag(unit(300), at("site", "10,12"), beast(1))).toEqual({ title: "Ốc bùn cấp 1", note: "Tấn công", tone: "go" });
    expect(dragTag(unit(100), at("ground"), ctx)).toEqual({ title: "Đất trống", note: "Di chuyển tới đây", tone: "move" });
    expect(dragTag(unit(100), at("camp"), ctx)).toMatchObject({ note: "Về trại" });
  });
  it("trận có thể thua thì báo đỏ ngay lúc còn đang kéo", () => {
    expect(dragTag(unit(5), at("site", "10,12"), beast(10))).toEqual({ title: "Ốc bùn cấp 10", note: "Có thể thua", tone: "danger" });
    expect(dragTag(unit(100), at("other", "dich"), ctx)).toEqual({ title: "Quân của An", note: "Có thể thua", tone: "danger" });
  });
});
