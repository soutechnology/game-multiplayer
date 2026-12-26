import { randomUUID } from "node:crypto";
import {
  AID, AIDS, ALLIANCE, BAND, CAUSE_NAME, DRAINED, FACTIONS, FRONTIER, HOME, NEIGHBORS, REGION, SPIRAL, SPIRAL_REGIONS, TONE_NAME, aidBlocked, aidPrice, aidToday, bandBlocked, bandPrice, banditLevel, bound, createMarch,
  doneToday, earn, exempt, foodCut, gameDay, gaugeHit, herdAt, isHome, localEvent, marchAt, marchPace, pay, plague, regionAt, regionCenter, serverWeek, toneOf, turnDay, welcomeBand, worldDay,
  type Aid, type BandAct, type BandView, type CampState, type Cause, type Command, type Faction, type Gauge, type Gauges, type March, type NatureEvent, type OtherEntity, type Point, type Region, type RegionView, type Ring, type SpiralView, type Tone,
} from "@game/shared";
import type { Transaction } from "kysely";
import type { Database } from "./db.ts";
import { CommandError } from "./errors.ts";
import { siteId } from "./sites.ts";
import { PREDICT_MS, logError, type Draft, type Player, type Viewer, type World } from "./world.ts";

const HOUR = 3_600_000;
const DAY = 24 * HOUR;
const STEP_MS = 1_000;
const FLUSH_MS = 30_000;
/** Máy chủ tắt lâu thì chỉ tính bù tối đa chừng này ngày. */
const CATCH_UP = 7;
/** Đoàn đi từ và tới một chỗ ngẫu nhiên quanh giữa vùng, để không chồng lên nhau. */
const SCATTER = 25;
/** Cướp tìm chỗ đứng trong bán kính này. */
const CAMP_REACH = 60;

export type SpiralCommand = Extract<Command, { t: "aid" | "band" }>;

/** day: ngày gần nhất đã tính. struck: đợt thiên tai gần nhất đã trừ. red: số ngày đỏ liền. taken: số chuyến thức ăn đã lấy trong ngày. got: số chuyến giúp đã nhận trong ngày. told: ngày gần nhất đã báo mỗi thước đổi màu. */
export interface StoredRegion extends Gauges {
  day: number; struck: number; red: number; taken: number;
  why: Partial<Record<Gauge, Cause>>; got: { day: number } & Record<Aid, number>; told: Partial<Record<Gauge, number>>;
}
/** Xe chở lương hoặc xe thuốc đang tới một vùng. */
interface Cart { kind: "cart"; from: string; region: Region; aid: Aid; march: March }
/** Đoàn Chạy Đói. until: hết giờ chờ giúp, hoặc lúc cướp tự tan. site: đã thành cướp và đang đứng ở ô này. */
interface Band { kind: "band"; from: Region; to: Region; sick: boolean; march: March; until: number; site: { x: number; y: number; level: number } | null }
export type StoredWanderer = Cart | Band;

const fresh = (day: number): StoredRegion => ({ ...SPIRAL.start, day, struck: 0, red: 0, taken: 0, why: {}, got: { day, luong: 0, thuoc: 0 }, told: {} });

/**
 * Vòng xoáy thiên tai, đói, dịch, loạn. Mọi thay đổi của một vùng chạy trong World.inCouncil, nên hai việc không ghi đè nhau:
 * tính trên bản sao, ghi vào cơ sở dữ liệu, rồi mới đổi bộ nhớ và báo cho người chơi.
 */
export class Spiral {
  private regions = new Map<Region, StoredRegion>();
  private readonly wanderers = new Map<string, StoredWanderer>();
  private readonly sent = new Map<Viewer, string>();
  private stepping = false;
  private steppedAt = 0;
  private flushedAt = 0;
  private dirty = false;
  private readonly world: World;

  constructor(world: World) {
    this.world = world;
  }

  /** Đọc trước khi đọc các đội quân, vì có đội đang đánh cướp. */
  async load(): Promise<void> {
    const { db, pace } = this.world;
    const day = gameDay(Date.now(), pace);
    for (const r of SPIRAL_REGIONS) this.regions.set(r, fresh(day));
    for (const { region, body } of await db.selectFrom("regions").selectAll().execute()) {
      if (this.regions.has(region)) this.regions.set(region, { ...fresh(day), ...body });
    }
    for (const { id, body } of await db.selectFrom("wanderers").selectAll().execute()) {
      this.wanderers.set(id, body);
      if (body.kind === "band" && body.site) this.world.sites.addBandits(id, body.site.x, body.site.y, body.site.level);
    }
  }

  private get rules() { return this.world.settings.get("vong_xoay"); }
  private span = (ms: number) => ms / this.world.pace;
  private today = (now: number) => gameDay(now, this.world.pace);
  private isOpen(region: Region, now: number): boolean {
    const ring: Ring | null = isHome(region) ? null : FRONTIER.includes(region) ? "bien_vien" : DRAINED.includes(region) ? "day_can" : "ron_nuoc";
    return ring === null || this.world.sites.ringOpensAt[ring] <= now;
  }

  // ---------------------------------------------------------------- Những con số chỗ khác cần

  /** Trại còn trong những ngày được miễn thì vòng xoáy không đụng tới. */
  private spared = (camp: CampState, now: number) => exempt(camp, { strikeAt: now, week: 1 }, this.world.settings.get("thien_tai").mien_ngay, this.world.pace) !== null;
  /** Thu thập thức ăn ở đây ít đi bao nhiêu phần. */
  cut(camp: CampState, x: number, y: number, now: number): number {
    const region = this.regions.get(regionAt(x, y));
    return !this.rules.bat || !region || this.spared(camp, now) ? 0 : foodCut(region.luong);
  }
  /** Có người vừa lấy chừng này chuyến thức ăn ở đây. */
  harvested(x: number, y: number, trips: number): void {
    const region = this.regions.get(regionAt(x, y));
    if (!region || !this.rules.bat) return;
    region.taken += trips;
    this.dirty = true;
  }

  /** Những người còn hay vào chơi, có trại ở vùng này. */
  private active = (now: number) => [...this.world.players.values()].filter((p) => now - p.state.seenAt < this.span(SPIRAL.activeDays * DAY) || this.world.isOnline(p));
  /** Đợt sắp tới nhìn từ một vùng, chỉ khi vùng đó bị. */
  private coming(region: Region, next: NatureEvent | undefined): NatureEvent | null {
    const here = next && localEvent(next, region);
    return here && here.kind !== "dien_tap" && levelAt(here, region) ? here : null;
  }
  /** Bao nhiêu trại tính vào phòng chung, và bao nhiêu trại đã phòng. */
  private shield(people: readonly Player[], region: Region, strikeAt: number, now: number): { camps: number; guarded: number } {
    const here = people.filter((p) => regionAt(p.camp.x, p.camp.y) === region && !this.spared(p.state, now));
    return { camps: here.length, guarded: here.filter((p) => p.state.nature.ready?.at === strikeAt).length };
  }
  /** Mỗi ngày vùng cần bao nhiêu chuyến giúp thì đủ mức. */
  private needed(people: readonly Player[], region: Region): number {
    const owner = ownerOf(region);
    return neededBy(people.filter((p) => p.faction === owner).length);
  }

  // ---------------------------------------------------------------- Ghi

  /** Ghi các vùng, xe và đoàn vừa đổi rồi mới áp dụng vào bộ nhớ. */
  private async save(regions: ReadonlyMap<Region, StoredRegion>, wanderers: ReadonlyMap<string, StoredWanderer | null> = new Map()): Promise<void> {
    await this.world.db.transaction().execute((tx) => this.write(tx, regions, wanderers));
    this.apply(regions, wanderers);
  }
  private async write(tx: Transaction<Database>, regions: ReadonlyMap<Region, StoredRegion>, wanderers: ReadonlyMap<string, StoredWanderer | null>): Promise<void> {
    for (const [region, state] of regions) {
      const body = JSON.stringify(state);
      await tx.insertInto("regions").values({ region, body }).onConflict((oc) => oc.column("region").doUpdateSet({ body })).execute();
    }
    for (const [id, state] of wanderers) {
      if (!state) { await tx.deleteFrom("wanderers").where("id", "=", id).execute(); continue; }
      const body = JSON.stringify(state);
      await tx.insertInto("wanderers").values({ id, body }).onConflict((oc) => oc.column("id").doUpdateSet({ body })).execute();
    }
  }
  private apply(regions: ReadonlyMap<Region, StoredRegion>, wanderers: ReadonlyMap<string, StoredWanderer | null>): void {
    const now = Date.now();
    for (const [region, state] of regions) {
      const before = this.regions.get(region)!;
      // Phần vừa hái trong lúc chờ ghi không được mất.
      this.regions.set(region, before.day === state.day ? { ...state, taken: before.taken } : state);
      this.tell(region, before, now);
    }
    for (const [id, state] of wanderers) {
      if (state) this.wanderers.set(id, state);
      else this.wanderers.delete(id);
    }
  }
  /** Vùng đổi màu thì báo cho người trong vùng, mỗi thước mỗi ngày nhiều nhất một lần. */
  private tell(region: Region, before: StoredRegion, now: number): void {
    const state = this.regions.get(region)!;
    const today = this.today(now);
    const texts = (["luong", "khoe"] as const).flatMap((gauge) => {
      const [was, is] = [toneOf(before[gauge]), toneOf(state[gauge])];
      if (was === is || state.told[gauge] === today) return [];
      state.told[gauge] = today;
      this.dirty = true;
      return [toneText(region, gauge, is, state.why[gauge])];
    });
    if (!texts.length) return;
    for (const player of this.active(now)) if (regionAt(player.camp.x, player.camp.y) === region) this.note(player, texts);
  }
  private note(player: Player, texts: readonly string[]): void {
    this.world.enqueue(player, () => this.world.change(player, (draft) => { for (const text of texts) draft.reports.push(noteOf(draft, player, text)); }, { why: "tin_bao" })).catch(logError);
  }

  async flush(): Promise<void> {
    if (!this.dirty) return;
    this.dirty = false;
    await this.world.db.transaction().execute((tx) => this.write(tx, this.regions, new Map()));
  }

  // ---------------------------------------------------------------- Từng nhịp

  tick(now: number): void {
    if (this.stepping || now - this.steppedAt < STEP_MS) return;
    this.steppedAt = now;
    this.stepping = true;
    this.step(now).catch(logError).finally(() => { this.stepping = false; });
  }

  private async step(now: number): Promise<void> {
    const due: (() => Promise<void>)[] = [];
    for (const [id, w] of this.wanderers) if (w.kind === "cart" && w.march.arriveAt <= now) due.push(() => this.arrive(id, w));
    if (this.rules.bat) {
      const today = this.today(now);
      if ([...this.regions.values()].some((r) => r.day < today)) due.unshift(() => this.dawn(now));
      // Tính theo đợt đang diễn ra; phòng chung lấy đúng lúc nó ập tới.
      const event = this.world.nature.current(now);
      if (event && event.kind !== "dien_tap" && [...this.regions.values()].some((r) => r.struck < event.strikeAt)) due.push(() => this.strike(event, now));
      for (const [id, w] of this.wanderers) if (w.kind === "band" && (w.until <= now || (w.site && !this.world.sites.get(siteId(w.site.x, w.site.y))))) due.push(() => this.giveUp(id, now));
      this.sicken(now);
    }
    if (now - this.flushedAt >= FLUSH_MS) {
      this.flushedAt = now;
      due.push(() => this.flush());
    }
    // Một việc hỏng không được chặn những việc còn lại.
    if (due.length) await this.world.inCouncil(async () => { for (const work of due) await work().catch(logError); });
    this.publish(now);
  }

  /** 5 giờ sáng: tính lại hai thước của mọi vùng, rồi vùng đói có người bỏ đi. */
  private async dawn(now: number): Promise<void> {
    const { pace, openedAt } = this.world;
    const today = this.today(now);
    const people = this.active(now);
    const next = new Map([...this.regions].map(([r, s]) => [r, { ...s, why: { ...s.why }, told: { ...s.told }, got: { ...s.got } }]));
    const first = Math.max(Math.min(...[...next.values()].map((r) => r.day)) + 1, today - CATCH_UP + 1);
    for (let day = first; day <= today; day++) {
      const at = now - this.span((today - day) * DAY);
      const old = new Map([...next].map(([r, { luong, khoe }]) => [r, { luong, khoe }]));
      const herds = new Set(FACTIONS.map((f) => herdAt(f, at, openedAt, pace)));
      for (const [region, state] of next) {
        if (state.day >= day) continue;
        const crew = people.filter((p) => regionAt(p.camp.x, p.camp.y) === region).length;
        const overpick = Math.min(1, state.taken / (Math.max(1, crew) * SPIRAL.overpickTrips));
        const was = old.get(region)!;
        Object.assign(state, { day, taken: 0 });
        if (!this.isOpen(region, now)) continue;
        state.red = Math.min(toneRank(was.luong), toneRank(was.khoe)) === 0 ? state.red + 1 : 0;
        const sickNeighbors = NEIGHBORS[region].filter((r) => this.isOpen(r, now) && toneOf(old.get(r)?.khoe ?? 100) === "do").length;
        Object.assign(state, turnDay(was, { overpick, sickNeighbors, herd: herds.has(region), home: isHome(region), day: worldDay(at, openedAt, pace), red: state.red }, this.rules));
        blame(state, was, { luong: "hai_qua_tay", khoe: toneOf(was.luong) === "do" ? "doi" : "lay" });
      }
    }
    const leaving = new Map<string, StoredWanderer>();
    for (const [region, state] of next) {
      if (toneOf(state.luong) !== "do" || !this.isOpen(region, now)) continue;
      const to = NEIGHBORS[region].filter((r) => this.isOpen(r, now)).sort((a, b) => next.get(b)!.luong - next.get(a)!.luong)[0];
      if (!to) continue;
      for (let i = 0; i < this.rules.doan; i++) {
        const path: Point[] = [scatter(region), scatter(to)];
        const long = Math.max(1, Math.hypot(path[1]![0] - path[0]![0], path[1]![1] - path[0]![1]));
        leaving.set(randomUUID(), {
          kind: "band", from: region, to, sick: toneOf(state.khoe) === "do", site: null, until: now + this.span(BAND.waitHours * HOUR),
          march: createMarch(path, long / (this.span(BAND.walkHours * HOUR) / 1000), now),
        });
      }
    }
    await this.save(next, leaving);
  }

  /** Thiên tai ập tới: vùng nào phòng nhiều thì đỡ nhiều. */
  private async strike(event: NatureEvent, now: number): Promise<void> {
    const people = this.active(now);
    const severity = this.world.settings.get("thien_tai").muc;
    const day = worldDay(now, this.world.openedAt, this.world.pace);
    const changed = new Map<Region, StoredRegion>();
    for (const [region, state] of this.regions) {
      if (state.struck >= event.strikeAt) continue;
      const next: StoredRegion = { ...state, struck: event.strikeAt, why: { ...state.why }, told: { ...state.told } };
      const here = localEvent(event, region);
      const level = levelAt(here, region);
      if (level && here.kind !== "dien_tap" && this.isOpen(region, now)) {
        const { camps, guarded } = this.shield(people, region, event.strikeAt, now);
        const hit = gaugeHit(here.kind, level, camps ? guarded / camps : 0, severity, this.rules);
        Object.assign(next, { luong: bound(state.luong - hit.luong, isHome(region), day), khoe: bound(state.khoe - hit.khoe, isHome(region), day) });
        blame(next, state, { luong: here.kind, khoe: here.kind });
      }
      changed.set(region, next);
    }
    await this.save(changed);
  }

  /** Vùng đang có dịch: mỗi ngày một phần lính trong từng trại ốm. */
  private sicken(now: number): void {
    const today = this.today(now);
    const share = this.rules.om * this.world.settings.get("thien_tai").muc;
    if (!share) return;
    const red = new Set([...this.regions].filter(([r, s]) => toneOf(s.khoe) === "do" && this.isOpen(r, now)).map(([r]) => r));
    if (!red.size) return;
    for (const player of this.world.players.values()) {
      const region = regionAt(player.camp.x, player.camp.y);
      if (!red.has(region) || player.state.nature.plague >= today || this.spared(player.state, now)) continue;
      this.world.enqueue(player, async () => {
        if (player.state.nature.plague >= today) return;
        await this.world.change(player, (draft) => {
          const sick = plague(draft.camp, today, share, this.world.pace);
          if (sick) draft.reports.push(noteOf(draft, player, `${REGION[region].name} đang có dịch, ${sick.toLocaleString("vi-VN")} lính trong trại bị ốm. Mở Mùa để chữa cho lính và đưa thuốc cho vùng.`));
        }, { why: "dich_benh" });
      }).catch(logError);
    }
  }

  // ---------------------------------------------------------------- Người chơi giúp

  run(playerId: string, command: SpiralCommand): Promise<void> {
    return this.world.councilCommand(playerId, command.id, (player) => (command.t === "aid" ? this.aid(player, command.region, command.aid, command.id) : this.help(player, command.band, command.act, command.id)));
  }

  private left(state: StoredRegion, need: number, today: number): Record<Aid, number> {
    const { got } = state;
    return Object.fromEntries(AIDS.map((a) => [a, Math.max(0, need - (got.day === today ? got[a] : 0))])) as Record<Aid, number>;
  }

  /** Cử một xe chở lương hoặc xe thuốc. Phần của vùng được giữ ngay lúc xe đi, nên không ai đi mất công. */
  private async aid(player: Player, region: Region, aid: Aid, commandId: string): Promise<void> {
    const now = Date.now();
    const state = this.regions.get(region);
    if (!this.rules.bat || !state || !this.isOpen(region, now)) throw new CommandError("Vùng này không nhận giúp được.");
    const today = this.today(now);
    const left = this.left(state, this.needed(this.active(now), region), today);
    const got = state.got.day === today ? state.got : { day: today, luong: 0, thuoc: 0 };
    const next: StoredRegion = { ...state, got: { ...got, [aid]: got[aid] + 1 } };
    const cart: Cart = { kind: "cart", from: player.id, region, aid, march: createMarch([[player.camp.x + 0.5, player.camp.y + 0.5], regionCenter(region)], ALLIANCE.aidSpeed * marchPace(this.world.pace), now) };
    const [regions, wanderers] = [new Map([[region, next]]), new Map([[randomUUID(), cart]])];
    await this.world.holding([player], () => this.world.change(player, ({ camp }) => {
      const blocked = aidBlocked(camp, aid, { ...state, left }, today);
      if (blocked) throw new CommandError(blocked);
      pay(camp, aidPrice(camp, aid));
      camp.nature.aid = { ...aidToday(camp, today), [aid]: aidToday(camp, today)[aid] + 1 };
      earn(camp, aid === "luong" ? "cho_luong" : "dua_thuoc", this.world.pace);
    }, { why: "aid", detail: { vung: region, giup: aid }, commandId, write: (tx) => this.write(tx, regions, wanderers) }));
    this.apply(regions, wanderers);
    this.publish(now);
  }

  private async arrive(id: string, { region, aid, from }: Cart): Promise<void> {
    const state = this.regions.get(region)!;
    const { gauge } = AID[aid];
    const gain = this.rules.giup[gauge] / this.needed(this.active(Date.now()), region);
    const next: StoredRegion = { ...state, [gauge]: Math.min(100, state[gauge] + gain), why: { ...state.why }, told: { ...state.told } };
    blame(next, state, {});
    await this.save(new Map([[region, next]]), new Map([[id, null]]));
    const player = this.world.players.get(from);
    if (player) this.note(player, [`${aid === "luong" ? "Xe lương" : "Xe thuốc"} của bạn đã tới ${REGION[region].name}.`]);
  }

  /** Đón đoàn về trại, hoặc cho ăn rồi tiễn về vùng cũ. */
  private async help(player: Player, id: string, act: BandAct, commandId: string): Promise<void> {
    const now = Date.now();
    const band = this.wanderers.get(id);
    if (band?.kind !== "band" || band.site || !this.knows(player, band, now)) throw new CommandError("Đoàn này không còn ở đây nữa.");
    const today = this.today(now);
    const home = this.regions.get(band.from)!;
    const regions = new Map<Region, StoredRegion>();
    if (act === "tien") regions.set(band.from, { ...home, luong: Math.min(100, home.luong + BAND.returns), told: { ...home.told } });
    const gone = new Map([[id, null]]);
    await this.world.holding([player], () => this.world.change(player, (draft) => {
      const { camp } = draft;
      const blocked = bandBlocked(camp, act, today);
      if (blocked) throw new CommandError(blocked);
      if (act === "don") {
        const { people, sick } = welcomeBand(camp, band.sick, this.world.pace);
        draft.reports.push(noteOf(draft, player, `Đã đón ${people.toLocaleString("vi-VN")} người từ ${REGION[band.from].name} về trại.${sick ? ` Đoàn mang bệnh nên ${sick.toLocaleString("vi-VN")} lính bị ốm.` : ""}`));
      } else {
        pay(camp, bandPrice(camp, "tien"));
        draft.reports.push(noteOf(draft, player, `Đoàn Chạy Đói đã ăn no và quay về ${REGION[band.from].name}. Lương ở đó tăng thêm.`));
      }
      camp.nature.aid = { ...aidToday(camp, today), doan: aidToday(camp, today).doan + 1 };
      earn(camp, "giup_doan", this.world.pace);
    }, { why: "band", detail: { lam: act }, commandId, write: (tx) => this.write(tx, regions, gone) }));
    this.apply(regions, gone);
    this.publish(now);
  }

  // ---------------------------------------------------------------- Không ai giúp

  /** Đoàn chờ quá lâu: có đoàn thành cướp, có đoàn ở lại vùng mới làm vùng đó thêm miệng ăn. Cướp hết giờ thì tan. */
  private async giveUp(id: string, now: number): Promise<void> {
    const band = this.wanderers.get(id);
    if (band?.kind !== "band") return;
    if (band.site) {
      const site = this.world.sites.get(siteId(band.site.x, band.site.y));
      // Đang có người đánh thì chờ đánh xong.
      if (site?.holders.size) return;
      await this.save(new Map(), new Map([[id, null]]));
      if (site) this.world.dropSite(site);
      return;
    }
    const spot = Math.random() < this.rules.cuop ? this.world.banditSpot(...this.place(band, now), CAMP_REACH) : null;
    if (spot) {
      const [x, y] = spot;
      const level = banditLevel(regionAt(x, y), serverWeek(now, this.world.openedAt, this.world.pace));
      await this.save(new Map(), new Map([[id, { ...band, until: now + this.span(BAND.banditHours * HOUR), site: { x, y, level } }]]));
      this.world.showSites([this.world.sites.addBandits(id, x, y, level)]);
      return;
    }
    const state = this.regions.get(band.to)!;
    const day = worldDay(now, this.world.openedAt, this.world.pace);
    const next: StoredRegion = {
      ...state, luong: bound(state.luong - BAND.eats, isHome(band.to), day), khoe: bound(state.khoe - (band.sick ? BAND.infects : 0), isHome(band.to), day), why: { ...state.why }, told: { ...state.told },
    };
    blame(next, state, { luong: "doan", khoe: "doan" });
    await this.save(new Map([[band.to, next]]), new Map([[id, null]]));
  }

  /** Cướp vừa bị đánh tan. Dòng trong cơ sở dữ liệu đã xóa cùng giao dịch của trận đánh. */
  routed(id: string): void { this.wanderers.delete(id); }

  /** Những đám cướp đang đứng đâu, để biết đoàn hàng nào đi qua. */
  bandits(): Point[] {
    return !this.rules.bat ? [] : [...this.wanderers.values()].flatMap((w) => (w.kind === "band" && w.site ? [[w.site.x, w.site.y] as Point] : []));
  }

  // ---------------------------------------------------------------- Trinh sát báo tin

  /** Trinh sát vừa tới một vùng đang có chuyện: người chơi thấy các đoàn ở đó trong một ngày. */
  scouted(draft: Draft, player: Player, x: number, y: number): void {
    const region = regionAt(x, y);
    const state = this.regions.get(region);
    if (!this.rules.bat || !state || !this.isOpen(region, draft.now)) return;
    const { camp, now } = draft;
    const bands = this.bandsIn(region, now);
    const calm = toneOf(state.luong) === "xanh" && toneOf(state.khoe) === "xanh";
    const { news } = camp.nature;
    for (const [r, until] of Object.entries(news) as [Region, number][]) if (until <= now) delete news[r];
    if (calm && !bands.length) return;
    const known = (news[region] ?? 0) > now;
    news[region] = now + this.span(DAY);
    if (known || doneToday(camp, `tin:${region}`, this.world.pace)) return;
    earn(camp, "bao_tin", this.world.pace, { once: `tin:${region}` });
    const to = [...new Set(bands.map((b) => REGION[b.to].name))].join(", ");
    draft.reports.push(noteOf(draft, player, `Trinh sát báo tin ${REGION[region].name}: lương ${TONE_NAME.luong[toneOf(state.luong)]}, sức khỏe ${TONE_NAME.khoe[toneOf(state.khoe)]}, ${bands.length ? `${bands.length} Đoàn Chạy Đói đang đi về ${to}` : "chưa có đoàn chạy đói nào"}.`));
  }

  // ---------------------------------------------------------------- Gửi cho người chơi

  private place(band: Band, now: number): Point {
    if (band.site) return [band.site.x, band.site.y];
    const { x, y } = marchAt(band.march, now);
    return [x, y];
  }
  private bandsIn = (region: Region, now: number): Band[] => [...this.wanderers.values()].filter((w): w is Band => w.kind === "band" && !w.site && regionAt(...this.place(w, now)) === region);
  /** Người chơi biết về đoàn này: ở vùng nhà mình, ở vùng vừa được báo tin, hoặc đang nhìn thấy. */
  private knows(player: Player, band: Band, now: number): boolean {
    const [x, y] = this.place(band, now);
    const region = regionAt(x, y);
    return region === regionAt(player.camp.x, player.camp.y) || (player.state.nature.news[region] ?? 0) > now || this.world.seesPoint(player, x, y, now);
  }

  private shown: { at: number; regions: RegionView[] } = { at: -Infinity, regions: [] };
  /** Người vừa vào dùng lại bảng tính trong nhịp này, để cả nghìn người vào cùng lúc không tính lại cả nghìn lần. */
  private recentRegions = (now: number): RegionView[] => (now - this.shown.at < STEP_MS ? this.shown.regions : this.regionsView(now));

  private regionsView(now: number): RegionView[] {
    const people = this.active(now);
    const today = this.today(now);
    const next = this.world.nature.next(now);
    // Đếm mọi vùng trong một lượt, vì số người lớn gấp trăm lần số vùng.
    const [camps, guarded, crew] = [new Map<Region, number>(), new Map<Region, number>(), new Map<Faction, number>()];
    for (const { camp, faction, state } of people) {
      crew.set(faction, (crew.get(faction) ?? 0) + 1);
      if (!next || this.spared(state, now)) continue;
      const region = regionAt(camp.x, camp.y);
      camps.set(region, (camps.get(region) ?? 0) + 1);
      if (state.nature.ready?.at === next.strikeAt) guarded.set(region, (guarded.get(region) ?? 0) + 1);
    }
    const herds = new Map(FACTIONS.map((f) => [herdAt(f, now, this.world.openedAt, this.world.pace), f]));
    const regions = [...this.regions].filter(([r]) => this.isOpen(r, now)).map(([region, state]) => {
      const hit = this.coming(region, next) !== null;
      return {
        region, luong: Math.round(state.luong), khoe: Math.round(state.khoe), why: state.why, left: this.left(state, neededBy(crew.get(ownerOf(region)) ?? 0), today),
        camps: hit ? camps.get(region) ?? 0 : 0, guarded: hit ? guarded.get(region) ?? 0 : 0, herd: herds.get(region) ?? null,
      };
    });
    this.shown = { at: now, regions };
    return regions;
  }

  view(player: Player, now = Date.now(), regions = this.rules.bat ? this.recentRegions(now) : []): SpiralView {
    if (!this.rules.bat) return { on: false, regions: [], bands: [] };
    const bands = [...this.wanderers].flatMap(([id, w]): BandView[] => {
      if (w.kind !== "band" || !this.knows(player, w, now)) return [];
      const [x, y] = this.place(w, now);
      return [{ id, from: w.from, at: regionAt(x, y), sick: w.sick, x: Math.round(x), y: Math.round(y), until: w.until, bandit: w.site !== null }];
    });
    return { on: true, regions, bands };
  }

  private publish(now: number): void {
    const { sessions } = this.world;
    for (const viewer of this.sent.keys()) if (!sessions.has(viewer)) this.sent.delete(viewer);
    if (!sessions.size) return;
    const regions = this.rules.bat ? this.regionsView(now) : [];
    // Bảng các vùng giống nhau với mọi người, nên chỉ chuyển thành chữ một lần.
    const table = JSON.stringify(regions);
    for (const [viewer, { player }] of sessions) {
      const spiral = this.view(player, now, regions);
      const text = `${spiral.on}${JSON.stringify(spiral.bands)}${table}`;
      if (this.sent.get(viewer) === text) continue;
      this.sent.set(viewer, text);
      viewer.send({ t: "spiral", spiral });
    }
  }

  /** Xe và đoàn đang đi, để vẽ lên bản đồ của ai nhìn thấy. */
  onRoad(now: number): { id: string; x: number; y: number; entity: () => OtherEntity }[] {
    return [...this.wanderers].flatMap(([id, w]): { id: string; x: number; y: number; entity: () => OtherEntity }[] => {
      if (w.kind === "band" && w.site) return [];
      const { x, y, vx, vy, segmentEndsAt } = marchAt(w.march, now);
      const until = vx || vy ? Math.min(segmentEndsAt, now + PREDICT_MS) : now;
      const base = { id, tag: null, x, y, vx, vy, at: now, until };
      if (w.kind === "band") return [{ id, x, y, entity: () => ({ ...base, kind: "band" as const, name: "Đoàn Chạy Đói", faction: ownerOf(w.from), band: { from: w.from, sick: w.sick } }) }];
      const sender = this.world.players.get(w.from);
      return sender ? [{ id, x, y, entity: () => ({ ...base, kind: "cart" as const, name: sender.name, faction: sender.faction, cart: { aid: w.aid, region: w.region } }) }] : [];
    });
  }
}

/** Phe đứng tên một vùng. Vùng đáy cạn nằm giữa hai phe thì tính cho phe đứng trước. */
export const ownerOf = (region: Region): Faction =>
  FACTIONS[isHome(region) ? HOME.indexOf(region) : FRONTIER.includes(region) ? Math.floor(FRONTIER.indexOf(region) / 2) : Math.max(0, DRAINED.indexOf(region))]!;

const levelAt = (event: NatureEvent, region: Region): number =>
  event.levels[isHome(region) ? "nha" : FRONTIER.includes(region) ? "bien_vien" : DRAINED.includes(region) ? "day_can" : "ron_nuoc"];
const neededBy = (crew: number) => Math.max(1, Math.ceil(crew * SPIRAL.aidCrew));
const TONES: readonly Tone[] = ["do", "vang", "xanh"];
const toneRank = (value: number) => TONES.indexOf(toneOf(value));

/** Ghi lại vì sao thước giảm. Xanh trở lại thì thôi. */
function blame(next: StoredRegion, before: Gauges, causes: Partial<Record<Gauge, Cause>>): void {
  for (const gauge of ["luong", "khoe"] as const) {
    if (toneOf(next[gauge]) === "xanh") delete next.why[gauge];
    else if (next[gauge] < before[gauge] && causes[gauge]) next.why[gauge] = causes[gauge];
  }
}

function toneText(region: Region, gauge: Gauge, tone: Tone, why: Cause | undefined): string {
  const { name } = REGION[region];
  const reason = why ? ` Lý do: ${CAUSE_NAME[why]}.` : "";
  if (gauge === "luong") {
    if (tone === "xanh") return `${name} đã no trở lại.`;
    return tone === "vang" ? `${name} đang thiếu lương, thu thập thức ăn ở đây được ít hơn.${reason} Mở Mùa để chở lương.` : `${name} đang đói, có người bỏ đi.${reason} Mở Mùa để chở lương.`;
  }
  if (tone === "xanh") return `${name} đã lành bệnh.`;
  return tone === "vang" ? `${name} có bệnh, chưa hại tới trại.${reason} Đưa thuốc lúc này là kịp.` : `${name} đang có dịch, mỗi ngày một phần lính bị ốm.${reason} Mở Mùa để đưa thuốc.`;
}

const noteOf = (draft: Draft, { camp }: Player, text: string) => ({ id: randomUUID(), at: draft.now, ...camp, kind: "note" as const, text });

function scatter(region: Region): Point {
  const [x, y] = regionCenter(region);
  const [angle, far] = [Math.random() * 2 * Math.PI, Math.random() * SCATTER];
  return [x + Math.cos(angle) * far, y + Math.sin(angle) * far];
}
