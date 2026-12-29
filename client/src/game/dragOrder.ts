import { BEAST, GOOD_NAME, beastSide, campForce, countTroops, fight, groundAt, isHungry, leadSide, type Army, type CampState, type Faction, type OtherEntity, type Site } from "@game/shared";

/** Thứ nằm dưới ngón tay lúc buông đạo quân ra. */
export interface Drop { kind: "ground" | "site" | "other" | "unit" | "camp" | "outpost" | "flag" | "pass" | "boss"; id?: string; x: number; y: number }

export interface MarchOrder { t: "march"; unitId: string; x: number; y: number; raid?: string }

/** send: đi ngay. ask: có thể thua, hỏi trước. home: gọi về trại. card: việc còn phải chọn thêm, mở thẻ của chỗ đó. */
export type DropPlan = { kind: "send"; order: MarchOrder } | { kind: "ask"; order: MarchOrder; text: string } | { kind: "home" } | { kind: "card" };

/** Lệnh gửi đi khi đã quyết. Đạo về tới trại trong lúc còn đang giữ hay đang hỏi thì xuất quân lại đúng lính và tướng đó. */
export function commandFor(order: MarchOrder, { army }: { army: Army | null }, stillOut: boolean) {
  if (stillOut || !army) return order;
  const { x, y, raid } = order;
  return { t: "dispatch" as const, troops: army.troops, x, y, ...(army.leaders && { leaders: army.leaders }), ...(raid && { raid }) };
}

export interface DropContext {
  camp: CampState; faction: Faction; now: number; pace: number;
  tile: (x: number, y: number) => number | undefined;
  site: (id: string) => Site | undefined;
  other: (id: string) => OtherEntity | undefined;
  ownOutpost: (id: string) => boolean;
  /** Cùng liên minh hoặc đồng minh, kể cả khác phe. */
  friend: (tag: string | null) => boolean;
}

/** Đạo đang đánh, đang thu thập hay đang giữ rào thì máy chủ không cho đi chỗ khác. */
export function canDrag({ army }: { army: Army | null }): boolean {
  if (!army || army.garrison) return false;
  return army.task.kind !== "duel" && !("until" in army.task && army.task.until !== null);
}

/** Tính trước trận đánh bầy bằng đúng luật máy chủ dùng. */
export function beastForecast(camp: CampState, army: Army, site: Extract<Site, { kind: "beast" }>, ground: ReturnType<typeof groundAt>, now: number, pace: number) {
  const lead = leadSide(camp, army.leaders, now, pace, army.troops);
  return fight({ troops: army.troops, hungry: isHungry(camp), ...campForce(camp), ...(lead && { lead }) }, beastSide(site.beast, site.level, site.alpha), ground);
}

const num = (value: number) => Math.floor(value).toLocaleString("vi-VN");

export function planDrop({ id: unitId, army }: { id: string; army: Army | null }, drop: Drop, ctx: DropContext): DropPlan {
  const { x, y } = drop;
  const order: MarchOrder = { t: "march", unitId, x, y };
  const send: DropPlan = { kind: "send", order };
  // Thuyền chở quân chỉ đi, không đánh và không lấy gì.
  if (army?.ferry && drop.kind !== "camp") return send;
  switch (drop.kind) {
    case "camp": return { kind: "home" };
    case "pass": case "boss": case "flag": return { kind: "card" };
    case "outpost": return ctx.ownOutpost(drop.id!) ? send : { kind: "card" };
    case "site": {
      const site = ctx.site(drop.id!);
      if (site?.kind !== "beast" || !army) return send;
      const result = beastForecast(ctx.camp, army, site, groundAt(ctx.tile(x, y), x, y), ctx.now, ctx.pace);
      if (result.won) return send;
      const count = countTroops(army.troops);
      const lost = count ? `khoảng ${num(countTroops(result.fallen))} trên ${num(count)} lính bị thương` : `tướng mất khoảng ${num(result.loss * 100)}% máu`;
      return { kind: "ask", order, text: `Đánh bầy cấp ${site.level} này là thua, dự kiến ${lost}.` };
    }
    case "other": {
      const other = ctx.other(drop.id!);
      if (!other) return send;
      if (other.kind !== "army" || other.faction === ctx.faction || ctx.friend(other.tag)) return { kind: "card" };
      return { kind: "ask", order: { ...order, raid: other.id }, text: `Đánh quân của ${other.name}: không biết trước thắng thua, có thể thua.` };
    }
    default: return send;
  }
}

/** Bảng tên ở chỗ ngón tay đang chỉ tới. go: buông là đi làm việc đó, move: chỉ đi, danger: có thể thua. */
export interface DragTag { title: string; note: string; tone: "go" | "move" | "danger" }

const PLACE = { outpost: "Doanh trại", flag: "Cờ liên minh", pass: "Cửa ải", boss: "Trùm" } as const;

export function dragTag(unit: { id: string; army: Army | null }, drop: Drop, ctx: DropContext): DragTag {
  const plan = planDrop(unit, drop, ctx);
  const tag = (title: string, note: string, tone: DragTag["tone"] = "go"): DragTag => ({ title, note, tone });
  if (drop.kind === "camp") return tag("Trại của bạn", "Về trại", "move");
  if (drop.kind === "site") {
    const site = ctx.site(drop.id!);
    if (site?.kind === "beast") {
      const title = `${site.bandit ? "Cướp đói" : BEAST[site.beast].name} cấp ${site.level}`;
      return plan.kind === "ask" ? tag(title, "Có thể thua", "danger") : tag(title, "Tấn công");
    }
    if (site?.kind === "node") return tag(`Mỏ ${GOOD_NAME[site.resource].toLowerCase()} cấp ${site.level}`, "Thu thập");
  }
  if (drop.kind === "other") {
    const other = ctx.other(drop.id!);
    if (other && plan.kind === "ask") return tag(`Quân của ${other.name}`, "Có thể thua", "danger");
    if (other) return tag(other.name, "Thả để xem", "move");
  }
  if (drop.kind === "outpost" && plan.kind === "send") return tag(PLACE.outpost, "Vào đóng quân", "move");
  if (drop.kind === "outpost" || drop.kind === "flag" || drop.kind === "pass" || drop.kind === "boss") return tag(PLACE[drop.kind], "Thả để chọn việc", "move");
  return tag("Đất trống", "Di chuyển tới đây", "move");
}
