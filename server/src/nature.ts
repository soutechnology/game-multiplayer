import { randomUUID } from "node:crypto";
import {
  DISASTER, FLAG, NATURE, RING, SEASON_WEEKS, RINGS, closeEvent, countTroops, eventName, exempt, forecast, isFleet, localEvent, moveLocked, pay, regionAt, ringAt, safeStock, seasonWeek, serverWeek, strikeCamp, zoneOf,
  type Army, type NatureEvent, type NatureView, type Report, type Ring, type Troops, type Why, type Zone,
} from "@game/shared";
import { CommandError } from "./errors.ts";
import { logError, type Draft, type Player, type StoredArmy, type Unit, type World } from "./world.ts";

const STEP_MS = 1_000;
const MINUTE = 60_000;
/** Giữ chừng này đợt gần nhất trong bộ nhớ, đủ để tổng kết nốt đợt cũ sau khi máy chủ bật lại. */
const KEEP = 5;

/** Thiên tai, bão biển và biển rút. Mọi giờ giấc lấy từ lịch trong cấu hình máy chủ. */
export class Nature {
  /** Những đợt đã báo động, mới nhất đứng sau. */
  private announced: NatureEvent[] = [];
  private readonly called = new Set<number>();
  private drowned: Ring[] = [];
  private sent = "";
  private steppedAt = 0;
  private stepping = false;
  private readonly world: World;

  constructor(world: World) {
    this.world = world;
  }

  async load(): Promise<void> {
    const rows = await this.world.db.selectFrom("disasters").selectAll().orderBy("strike_at", "desc").execute();
    this.announced = rows.slice(0, KEEP).map((r) => r.body).reverse();
    for (const { called } of rows) if (called !== null) this.called.add(called);
    // Nước dâng lên trước khi có ai vào, nên không phải báo cho ai.
    this.drowned = this.wet(Date.now());
    if (this.drowned.length) {
      this.world.terrain.drown(this.drowned);
      await this.world.clearWater();
    }
  }

  private get setting() { return this.world.settings.get("thien_tai"); }

  // ---------------------------------------------------------------- Lịch

  /** Đợt đang diễn ra và các đợt sắp tới. Đợt đã báo động thì giữ đúng như lúc báo. */
  events(now: number): NatureEvent[] {
    const { bat, lich } = this.setting;
    const vong = this.world.settings.get("vong_xoay");
    const { pace, openedAt } = this.world;
    const live = this.announced.filter((e) => e.endAt > now && (bat || e.week === 0));
    // Máy chủ tắt suốt lúc phải báo động thì bỏ đợt đó, vì chưa ai được báo trước.
    const planned = !bat ? [] : forecast(now, openedAt, pace, lich, SEASON_WEEKS, vong.bat ? vong.lich_nha : undefined).filter((e) => !this.known(e.strikeAt) && this.inTime(e, now));
    return [...live, ...planned].sort((a, b) => a.strikeAt - b.strikeAt);
  }
  private known = (strikeAt: number) => this.announced.some((e) => e.strikeAt === strikeAt);
  private inTime = ({ sirenAt, strikeAt }: NatureEvent, now: number) => strikeAt - now >= (strikeAt - sirenAt) / 2;
  /** Đợt đang diễn ra. */
  current = (now: number) => this.events(now).find((e) => e.strikeAt <= now);
  /** Đợt gần nhất chưa ập tới. */
  next = (now: number) => this.events(now).find((e) => e.strikeAt > now);

  view(now = Date.now()): NatureView {
    const { muc, tran_chuyen, tran_linh, mien_ngay, bat } = this.setting;
    return {
      on: bat, week: seasonWeek(serverWeek(now, this.world.openedAt, this.world.pace)), events: this.events(now),
      severity: muc, capTrips: tran_chuyen, capDead: tran_linh, exemptDays: mien_ngay, drowned: this.drowned,
    };
  }
  /** Báo cho mọi người đang chơi khi lịch hoặc biển có gì đổi. */
  private publish(now: number): void {
    const nature = this.view(now);
    const text = JSON.stringify(nature);
    if (text === this.sent) return;
    this.sent = text;
    this.world.broadcast({ t: "nature", nature });
  }

  /** Từ 4 giờ sáng tới lúc thiên tai qua thì không dời trại ra hay vào vùng bị thiên tai. */
  requireCalm(player: Player, x: number, y: number, now: number): void {
    const event = this.events(now).find((e) => e.lockAt <= now);
    for (const [ax, ay] of [[player.camp.x, player.camp.y], [x, y]] as const) {
      const here = event && localEvent(event, regionAt(ax, ay));
      if (moveLocked(here, [zoneOf(ringAt(ax, ay))], now)) throw new CommandError(`${eventName(here!)} đang tới, chưa dời trại được. Hãy chờ thiên tai qua.`);
    }
  }

  // ---------------------------------------------------------------- Từng nhịp

  tick(now: number): void {
    if (this.stepping || now - this.steppedAt < STEP_MS) return;
    this.steppedAt = now;
    this.stepping = true;
    this.step(now).catch(logError).finally(() => { this.stepping = false; });
  }

  private async step(now: number): Promise<void> {
    await this.announce(now);
    await this.turnTide(now);
    this.publish(now);
    const active = this.current(now);
    const due = new Set(this.events(now).map((e) => e.strikeAt));
    const work: Promise<void>[] = [];
    for (const player of this.world.players.values()) {
      const { nature } = player.state;
      const past = this.announced.find((e) => e.endAt <= now && e.strikeAt === nature.struck && nature.closed < e.strikeAt);
      if (past) work.push(this.close(player, past));
      if (active && nature.struck < active.strikeAt && nature.since < active.strikeAt) work.push(this.strike(player, active));
      else if (active?.storm && this.atSea(player, active).length) work.push(this.storm(player, active));
      const { ready } = nature;
      if (ready && ready.at !== nature.struck && !due.has(ready.at)) work.push(this.refund(player, ready.at));
    }
    await Promise.all(work);
  }

  private async announce(now: number): Promise<void> {
    const call = this.world.settings.get("goi_thien_tai");
    const plan = this.events(now).find((e) => e.sirenAt <= now && !this.known(e.strikeAt));
    if (plan) await this.save(plan, null);
    if (call && !this.called.has(call.luc) && !this.announced.some((e) => e.endAt > now)) {
      const strikeAt = now + NATURE.callNotice * MINUTE;
      const { cap } = call;
      await this.save({
        week: 0, kind: call.loai, levels: { nha: cap, bien_vien: cap, day_can: cap, ron_nuoc: cap }, storm: true,
        sirenAt: now, lockAt: strikeAt, strikeAt, endAt: strikeAt + NATURE.callLasts * MINUTE,
      }, call.luc);
    }
  }
  private async save(event: NatureEvent, called: number | null): Promise<void> {
    await this.world.db.insertInto("disasters").values({ strike_at: new Date(event.strikeAt), called, body: JSON.stringify(event) }).execute();
    if (called !== null) this.called.add(called);
    this.announced = [...this.announced, event].sort((a, b) => a.strikeAt - b.strikeAt).slice(-KEEP);
  }

  // ---------------------------------------------------------------- Thiên tai với từng người

  private act(player: Player, why: Why, still: () => boolean, plan: (draft: Draft) => void): Promise<void> {
    return this.world.enqueue(player, async () => { if (still()) await this.world.change(player, plan, { why }); });
  }

  private strike(player: Player, whole: NatureEvent): Promise<void> {
    const event = localEvent(whole, regionAt(player.camp.x, player.camp.y));
    return this.act(player, "thien_tai", () => player.state.nature.struck < event.strikeAt, (draft) => {
      const { camp } = draft;
      const { muc, mien_ngay } = this.setting;
      const zone = zoneAt(player);
      const level = event.levels[zone];
      const spared = exempt(camp, event, mien_ngay, this.world.pace);
      const report = (blow: ReturnType<typeof strikeCamp>, outside: number, why?: string): Report =>
        ({ id: randomUUID(), at: draft.now, ...player.camp, kind: "strike", event, level, blow, outside, ...(why && { exempt: why }) });
      if (event.kind === "dien_tap" || spared) {
        const calm = strikeCamp(camp, { ...event, kind: "dien_tap" }, zone, this.setting, this.world.pace, () => 0);
        if (event.kind === "dien_tap") return;
        camp.nature.closed = event.strikeAt;
        if (level) draft.reports.push(report(calm, 0, spared!));
        return;
      }
      const blow = strikeCamp(camp, event, zone, this.setting, this.world.pace, (r) => safeStock(camp, r));
      let outside = 0;
      for (const unit of player.units.values()) {
        const there = localEvent(whole, regionAt(unit.x, unit.y));
        const hit = there.levels[zoneOf(ringAt(unit.x, unit.y))];
        if (!hit || there.kind === "dien_tap" || !DISASTER[there.kind].outside || !exposed(unit) || isFleet(unit.army.troops)) continue;
        outside += hurt(this.world.draftUnit(draft, player, unit.id).army!, DISASTER[there.kind].sick[1] * NATURE.levels[hit]! * muc);
      }
      // Không ở vùng bị và không có đội nào trúng thì đợt này coi như đã xong với người đó.
      if (!level) camp.nature.closed = event.strikeAt;
      if (level || outside) draft.reports.push(report(blow, outside));
    });
  }

  private close(player: Player, whole: NatureEvent): Promise<void> {
    const event = localEvent(whole, regionAt(player.camp.x, player.camp.y));
    return this.act(player, "sau_thien_tai", () => player.state.nature.closed < event.strikeAt, (draft) => {
      const after = closeEvent(draft.camp, event, zoneAt(player), this.setting, this.world.pace);
      if (after.boon || after.minutes) draft.reports.push({ id: randomUUID(), at: draft.now, ...player.camp, kind: "aftermath", event, after });
    });
  }

  /** Đã phòng cho một đợt mà quản trị viên bỏ hoặc dời đi: trả lại vật liệu. */
  private refund(player: Player, at: number): Promise<void> {
    return this.act(player, "tra_do_phong", () => player.state.nature.ready?.at === at, ({ camp, now, reports }) => {
      pay(camp, camp.nature.ready!.paid, 1);
      camp.nature.ready = null;
      reports.push({ id: randomUUID(), at: now, ...player.camp, kind: "note", text: "Đợt thiên tai bạn đã phòng không còn trong lịch. Vật liệu phòng đã trả lại kho." });
    });
  }

  /** Các đoàn thuyền đang ở ngoài bến và chưa trúng trận bão này. */
  private atSea(player: Player, event: NatureEvent): Unit[] {
    const { struck, stormed } = player.state.nature;
    if (struck !== event.strikeAt || exempt(player.state, event, this.setting.mien_ngay, this.world.pace)) return [];
    return [...player.units.values()].filter((u) => exposed(u) && isFleet(u.army.troops) && !stormed.includes(u.id) && !this.world.atBerth(player, u));
  }
  private storm(player: Player, event: NatureEvent): Promise<void> {
    return this.act(player, "thien_tai", () => this.atSea(player, event).length > 0, (draft) => {
      const { muc } = this.setting;
      for (const { id } of this.atSea(player, event)) {
        const unit = this.world.draftUnit(draft, player, id);
        const army = unit.army!;
        const ships = hurt(army, NATURE.stormShips * muc);
        const crew = army.cargo ? hurt(army.cargo, NATURE.stormCargo * muc) : 0;
        draft.camp.nature.stormed.push(id);
        if (ships + crew) draft.reports.push(this.world.note(draft, unit, `Bão biển đánh trúng đoàn thuyền đang ở ngoài bến: ${ships} thuyền hư${crew ? `, ${crew} lính trên thuyền bị thương` : ""}.`));
      }
    });
  }

  // ---------------------------------------------------------------- Biển rút

  /** Vành nào đang nằm dưới nước: chưa tới ngày mở, và chưa có trại hay cờ nào ở đó để khỏi nhấn chìm ai. */
  private wet(now: number): Ring[] {
    return RINGS.filter((ring) => {
      if (ring === "bien_vien" || this.world.sites.ringOpensAt[ring] <= now) return false;
      const { outer } = RING[ring];
      return ![...this.world.players.values()].some((p) => Math.hypot(p.camp.x, p.camp.y) < outer + FLAG.campGap) && !this.world.alliances.flagNear(0, 0, outer + FLAG.campGap);
    });
  }

  private async turnTide(now: number): Promise<void> {
    // Đang khô thì chỉ ngập lại khi quản trị viên dời ngày mở, không tự ngập khi trại cuối cùng dọn đi.
    const wet = this.wet(now).filter((r) => this.drowned.includes(r) || this.retimed);
    this.retimed = false;
    const changed = RINGS.filter((r) => wet.includes(r) !== this.drowned.includes(r));
    if (!changed.length) return;
    this.drowned = wet;
    this.world.terrain.drown(wet);
    for (const ring of changed) this.world.broadcast({ t: "tide", ring, out: !wet.includes(ring) });
    this.world.redrawMiddle();
    await this.world.clearWater();
  }
  private retimed = false;
  /** Quản trị viên vừa đổi ngày mở vùng. */
  retime(): void { this.retimed = true; }
  isDrowned = (ring: Ring) => this.drowned.includes(ring);
}

const zoneAt = ({ camp }: Player): Zone => zoneOf(ringAt(camp.x, camp.y));

/** Đạo đang ở ngoài trời. Đội giữ rào ở sát trại, còn đạo đang đánh thì trận đã tính xong. */
const exposed = (unit: Unit): unit is Unit & { army: StoredArmy } => {
  const { army } = unit;
  return army !== null && !army.garrison && army.task.kind !== "duel" && !(army.task.kind === "fight" && army.task.until !== null);
};

/** Một phần quân bị thương. Mỗi loại luôn còn lại ít nhất một nửa. */
function hurt(army: Pick<Army, "troops" | "wounded">, share: number): number {
  const down: Troops = {};
  for (const [key, count] of Object.entries(army.troops)) {
    const n = Math.floor(count * Math.min(0.5, share));
    if (n <= 0) continue;
    down[key] = n;
    army.troops[key] = count - n;
    army.wounded[key] = (army.wounded[key] ?? 0) + n;
  }
  return countTroops(down);
}
