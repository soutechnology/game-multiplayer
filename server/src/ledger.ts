import { createHmac, randomUUID } from "node:crypto";
import { sql, type Insertable, type Transaction } from "kysely";
import {
  SUSPICIONS, WATCH, WHY, campRow, campScale, changesOf, holdings, isFlowing, leftOf, pointsOf, ratesPerHour, strayGains,
  type CampState, type Facts, type Holdings, type Item, type Left, type Level, type PlayerDay, type SuspicionKind, type Why,
} from "@game/shared";
import type { Database, Db } from "./db.ts";
import { networkOf } from "./signup.ts";
import type { Draft, Player, World } from "./world.ts";

const HOUR = 3_600_000;
const DAY = 24 * HOUR;
const HALF_HOUR = HOUR / 2;
const FLUSH_MS = 60_000;
const SCAN_MS = 10 * 60_000;
const RECENT = 150;
const NIGHT = "0".repeat(48);

/** Vì sao và nhờ ai mà có thay đổi này. Mọi thay đổi trong trại đều phải nói rõ, nên chỗ nào thêm mới cũng không quên được. */
export interface Reason {
  why: Why;
  /** Người ở đầu bên kia. Bỏ trống thì tự hiểu khi thay đổi đụng tới hai người trở lên. */
  other?: string | undefined;
  /** Nội dung lệnh, hoặc điều cần biết thêm. */
  detail?: Record<string, unknown> | undefined;
}

type Row = Insertable<Database["ledger"]>;
interface Day extends Omit<PlayerDay, "halfHours"> { halfHours: string; dirty: boolean }
interface Open { id: string; player: string; other: string | null; kind: SuspicionKind; level: Level; facts: Facts[SuspicionKind]; firstAt: number; lastAt: number; times: number; dirty: boolean }

/** Ngày theo giờ Việt Nam, ví dụ "2027-01-10". */
export const dayOf = (at: number): string => new Date(at + 7 * HOUR).toISOString().slice(0, 10);
const slotOf = (at: number): number => Math.floor(((at + 7 * HOUR) % DAY) / HALF_HOUR);
const newDay = (day: string): Day => ({ day, up: {}, down: {}, soldiersUp: 0, soldiersDown: 0, commands: 0, refused: 0, broken: 0, halfHours: NIGHT, dirty: false });
const keyOf = (player: string, kind: SuspicionKind, other: string | null) => `${player}|${kind}|${other ?? ""}`;
const median = (sorted: readonly number[]): number => sorted[Math.floor(sorted.length / 2)] ?? 0;
/** Những món phải khớp tuyệt đối giữa hai dòng sổ. */
const EXACT = ["ngoc", "phut", "linh", "tuong"] as const;

/**
 * Ghi sổ mọi thay đổi của cải và tự dò dấu hiệu bất thường.
 * Dòng sổ ghi cùng giao dịch với chính thay đổi đó, nên không bao giờ có của mà thiếu sổ. Phần tổng kết theo ngày thì đếm trong bộ nhớ rồi ghi mỗi phút.
 */
export class Ledger {
  private readonly last = new Map<string, { left: Left; at: number }>();
  private readonly days = new Map<string, Day>();
  /** Các nửa giờ của ngày hôm trước, để tính đủ 24 giờ gần nhất. */
  private readonly before = new Map<string, { day: string; halfHours: string }>();
  private readonly economy = new Map<string, { day: string; why: Why; item: Item; up: number; down: number }>();
  private readonly recent = new Map<string, number[]>();
  private readonly open = new Map<string, Open>();
  private readonly closed = new Map<string, number>();
  private secret = "";
  private writing: Promise<void> = Promise.resolve();
  private readonly world: World;

  constructor(world: World) {
    this.world = world;
  }

  private get db(): Db { return this.world.db; }

  async load(): Promise<void> {
    const { db } = this;
    const now = Date.now();
    this.secret = (await db.selectFrom("network_key").select("secret").executeTakeFirstOrThrow()).secret;
    const last = await db.selectFrom("ledger").distinctOn("player_id").select(["player_id", "at", "remains"]).orderBy("player_id").orderBy("id", "desc").execute();
    for (const row of last) this.last.set(row.player_id, { left: row.remains, at: row.at.getTime() });
    const [today, yesterday] = [dayOf(now), dayOf(now - DAY)];
    for (const row of await db.selectFrom("player_days").selectAll().select(sql<string>`day::text`.as("day")).where("day", ">=", yesterday).execute()) {
      if (row.day === yesterday) this.before.set(row.player_id, { day: row.day, halfHours: row.half_hours });
      if (row.day === today) {
        this.days.set(row.player_id, {
          day: today, up: row.up, down: row.down, soldiersUp: row.soldiers_up, soldiersDown: row.soldiers_down,
          commands: row.commands, refused: row.refused, broken: row.broken, halfHours: row.half_hours, dirty: false,
        });
      }
    }
    for (const row of await db.selectFrom("suspicions").selectAll().where((eb) => eb.or([eb("closed_at", "is", null), eb("closed_at", ">", new Date(now - WATCH.funnel.days * DAY))])).execute()) {
      const key = keyOf(row.player_id, row.kind, row.other_id);
      if (row.closed_at) this.closed.set(key, Math.max(this.closed.get(key) ?? 0, row.closed_at.getTime()));
      else {
        this.open.set(key, {
          id: row.id, player: row.player_id, other: row.other_id, kind: row.kind, level: row.level, facts: row.facts,
          firstAt: row.first_at.getTime(), lastAt: row.last_at.getTime(), times: row.times, dirty: false,
        });
      }
    }
  }

  start(onError: (error: unknown) => void): NodeJS.Timeout[] {
    return [
      setInterval(() => void this.flush().catch(onError), FLUSH_MS),
      setInterval(() => void this.scan().catch(onError), SCAN_MS),
      setInterval(() => void this.prune().catch(onError), HOUR),
    ];
  }

  // ---------------------------------------------------------------- Ghi sổ

  /** Chụp lại mọi thứ đang có, tính cả các đạo ở ngoài. */
  count(player: Player, camp: CampState, draft?: Draft): Holdings {
    const armies = [];
    for (const unit of player.units.values()) if (unit.army && !draft?.units.has(unit.id) && !draft?.removed.has(unit.id)) armies.push(unit.army);
    if (draft) for (const unit of draft.units.values()) if (unit.army && !draft.removed.has(unit.id)) armies.push(unit.army);
    return holdings(camp, armies);
  }

  /**
   * So trước và sau rồi viết các dòng sổ. `write` chạy trong giao dịch, `done` chạy khi giao dịch đã xong.
   * old: trước mọi thứ. settled: sau khi tính phần tự nhiên tới lúc này, trước khi làm việc `reason`.
   */
  entries(players: readonly Player[], drafts: readonly Draft[], old: readonly Holdings[], settled: readonly Holdings[], { why, other, detail }: Reason, commandId?: string): { write: (tx: Transaction<Database>) => Promise<void>; done: () => void } {
    const now = drafts[0]?.now ?? Date.now();
    const rows: Row[] = [];
    const after = players.map((player, i) => this.count(player, drafts[i]!.camp, drafts[i]!));
    const add = (player: Player, why: Why, changes: Holdings, left: Holdings, more: Partial<Row>) => {
      const { up, down } = pointsOf(changes);
      rows.push({ player_id: player.id, at: new Date(now), why, up: Math.round(up), down: Math.round(down), changes: JSON.stringify(changes), remains: JSON.stringify(leftOf(left)), other_id: null, command_id: null, detail: null, ...more });
    };
    const parts = players.map((player, i) => {
      const done = changesOf(old[i]!, settled[i]!, (item) => !isFlowing(item));
      const made = changesOf(settled[i]!, after[i]!);
      if (Object.keys(done).length) add(player, "viec_xong", done, settled[i]!, {});
      if (Object.keys(made).length) {
        const across = other ?? (i > 0 ? players[0]!.id : players.length === 2 ? players[1]!.id : null);
        add(player, why, made, after[i]!, { other_id: across, command_id: commandId ?? null, detail: detail ? JSON.stringify(detail) : null });
      }
      return { player, done, made, wrote: Object.keys(done).length > 0 || Object.keys(made).length > 0 };
    });
    return {
      write: async (tx) => { if (rows.length) await tx.insertInto("ledger").values(rows).execute(); },
      done: () => {
        // Phần đếm và dò chỉ để theo dõi, hỏng cũng không được làm hỏng lệnh đã ghi xong của người chơi.
        try {
          parts.forEach(({ player, done, made, wrote }, i) => {
            this.match(player, old[i]!, now);
            this.tally(player.id, "tu_nhien", flow(old[i]!, settled[i]!), now);
            this.tally(player.id, "viec_xong", done, now);
            this.tally(player.id, why, made, now);
            this.judge(player, why, made, drafts[i]!.camp, now);
            this.judge(player, "viec_xong", done, drafts[i]!.camp, now);
            if (wrote || !this.last.has(player.id)) this.last.set(player.id, { left: leftOf(after[i]!), at: now });
          });
          if (commandId && players[0]) this.commanded(players[0].id, now);
        } catch (error) {
          console.error("Sổ của cải đếm hỏng:", error);
        }
      },
    };
  }

  /** Số đang có phải nối tiếp được từ dòng sổ trước. Lệch là có người sửa thẳng dữ liệu, hoặc có chỗ trong game thay đổi mà không qua sổ. */
  private match(player: Player, old: Holdings, now: number): void {
    const last = this.last.get(player.id);
    if (!last) return;
    const left = leftOf(old);
    const wrong: Facts["so_khong_khop"]["lech"] = {};
    for (const key of EXACT) if (Math.abs(left[key] - last.left[key]) > 1) wrong[key] = { theo_so: last.left[key], thuc_te: left[key] };
    const { income } = ratesPerHour(player.state, player.state.seenAt);
    const hours = Math.max(0, now - last.at) / HOUR;
    for (const key of ["luong", "go", "da", "quang"] as const) {
      const by = left[key] - last.left[key];
      if (by > income[key] * hours * WATCH.naturalSlack + 500 || (key !== "luong" && by < -5)) wrong[key] = { theo_so: last.left[key], thuc_te: left[key] };
    }
    if (!Object.keys(wrong).length) return;
    this.raise("so_khong_khop", player.id, null, { lech: wrong, dong_so_truoc: new Date(last.at).toISOString() }, now);
    this.last.set(player.id, { left, at: now });
  }

  private judge(player: Player, why: Why, changes: Holdings, camp: CampState, now: number): void {
    const stray = strayGains(why, changes);
    if (Object.keys(stray).length) this.raise("tang_sai_cho", player.id, null, { viec: why, tang: stray }, now);
    const { up } = pointsOf(changes);
    const trips = up / campRow(camp).trip;
    if (trips > WATCH.trips && !WHY[why]?.free) this.raise("tang_qua_lon", player.id, null, { viec: why, diem: up, so_chuyen: Math.round(trips), tang: changes }, now);
  }

  private tally(playerId: string, why: Why, changes: Holdings, now: number): void {
    const items = Object.entries(changes) as [Item, number][];
    if (!items.length) return;
    const day = this.today(playerId, now);
    const { up, down } = pointsOf(changes);
    if (up) day.up[why] = (day.up[why] ?? 0) + up;
    if (down) day.down[why] = (day.down[why] ?? 0) + down;
    day.dirty = true;
    for (const [item, by] of items) {
      if (item.startsWith("linh:")) { if (by > 0) day.soldiersUp += by; else day.soldiersDown -= by; }
      const key = `${day.day}|${why}|${item}`;
      const row = this.economy.get(key) ?? { day: day.day, why, item, up: 0, down: 0 };
      if (by > 0) row.up += by; else row.down -= by;
      this.economy.set(key, row);
    }
  }

  // ---------------------------------------------------------------- Cách chơi

  private commanded(playerId: string, now: number): void {
    const day = this.today(playerId, now);
    const slot = slotOf(now);
    day.commands++;
    day.halfHours = `${day.halfHours.slice(0, slot)}1${day.halfHours.slice(slot + 1)}`;
    day.dirty = true;
    const recent = this.recent.get(playerId) ?? [];
    recent.push(now);
    if (recent.length > RECENT) recent.shift();
    this.recent.set(playerId, recent);
  }

  refused(playerId: string): void { this.note(playerId, "refused"); }
  /** Tin sai dạng, hoặc gửi dồn quá nhanh. */
  broken(playerId: string): void { this.note(playerId, "broken"); }
  private note(playerId: string, what: "refused" | "broken"): void {
    const day = this.today(playerId, Date.now());
    day[what]++;
    day.dirty = true;
  }

  /** Nhớ người này vào từ mạng nào, chỉ bằng mã băm. */
  async seen(playerId: string, ip: string): Promise<void> {
    const network = createHmac("sha256", this.secret).update(networkOf(ip)).digest("hex").slice(0, 16);
    await this.db.insertInto("player_networks").values({ player_id: playerId, network })
      .onConflict((oc) => oc.columns(["player_id", "network"]).doUpdateSet({ last_at: new Date() })).execute();
  }

  private today(playerId: string, now: number): Day {
    const today = dayOf(now);
    const day = this.days.get(playerId);
    if (day?.day === today) return day;
    if (day) {
      this.before.set(playerId, day);
      if (day.dirty) this.late.push([playerId, day]);
    }
    const fresh = newDay(today);
    this.days.set(playerId, fresh);
    return fresh;
  }
  /** Ngày vừa qua mà chưa kịp ghi. */
  private readonly late: [string, Day][] = [];

  // ---------------------------------------------------------------- Dò

  private raise<K extends SuspicionKind>(kind: K, player: string, other: string | null, facts: Facts[K], now: number, level: Level = SUSPICIONS[kind].level): void {
    const key = keyOf(player, kind, other);
    const open = this.open.get(key);
    if (open) {
      Object.assign(open, { facts, lastAt: now, times: open.times + 1, level, dirty: true });
      return;
    }
    // Quản trị viên vừa xem và bỏ qua thì đừng báo lại ngay. Dấu hiệu nặng thì lần nào cũng báo.
    if (SUSPICIONS[kind].level < 3 && (this.closed.get(key) ?? 0) > now - WATCH.funnel.days * DAY) return;
    this.open.set(key, { id: randomUUID(), player, other, kind, level, facts, firstAt: now, lastAt: now, times: 1, dirty: true });
  }

  get waiting(): number { return this.open.size; }

  /** Xem lại tất cả người chơi. Chạy mỗi 10 phút, và mỗi khi quản trị viên bấm dò lại. */
  async scan(now = Date.now()): Promise<void> {
    await this.scanFunnels(now);
    const today = dayOf(now);
    const slot = slotOf(now);
    const peers = new Map<number, { player: Player; gained: number }[]>();
    for (const player of this.world.players.values()) {
      const day = this.days.get(player.id);
      if (day?.day !== today) continue;
      const { id } = player;
      if (day.broken >= WATCH.broken) this.raise("goi_tin_hong", id, null, { so_tin_hong_hom_nay: day.broken }, now);
      if (day.refused >= WATCH.refused) this.raise("lenh_bi_tu_choi", id, null, { bi_tu_choi_hom_nay: day.refused, lenh_hom_nay: day.commands }, now);
      const before = this.before.get(id);
      const full = (before?.day === dayOf(now - DAY) ? before.halfHours : NIGHT).slice(slot + 1) + day.halfHours.slice(0, slot + 1);
      const busy = full.split("1").length - 1;
      if (busy >= WATCH.halfHours) this.raise("choi_lien_tuc", id, null, { so_nua_gio_co_bam_lenh: busy }, now);
      const steady = steadiness(this.recent.get(id) ?? []);
      if (steady) this.raise("bam_deu", id, null, steady, now);
      const gained = (Object.entries(day.up) as [Why, number][]).reduce((n, [why, up]) => n + (WHY[why]?.free ? 0 : up), 0);
      const scale = campScale(player.state);
      peers.set(scale, [...(peers.get(scale) ?? []), { player, gained }]);
    }
    for (const group of peers.values()) {
      if (group.length < WATCH.rich.peers) continue;
      const usual = median(group.map((p) => p.gained).sort((a, b) => a - b));
      for (const { player, gained } of group) {
        if (gained > usual * WATCH.rich.times && gained > campRow(player.state).trip * WATCH.rich.trips) {
          this.raise("giau_nhanh", player.id, null, { diem_hom_nay: gained, nguoi_o_giua: usual, so_nguoi_so_sanh: group.length }, now);
        }
      }
    }
    await this.weigh(now);
    await this.flush();
  }

  /** Ai dồn của cho ai trong tuần qua. Chỉ tính viện trợ và đổi hàng, vì cống nộp và chia của là luật chiến tranh. */
  private async scanFunnels(now: number): Promise<void> {
    const flows = await this.db.selectFrom("ledger").select(["player_id", "other_id", sql<number>`sum(up)`.as("points"), sql<number>`count(*)::int`.as("times")])
      .where("other_id", "is not", null).where("up", ">", 0).where("why", "in", ["nhan_vien_tro", "nhan_hang", "tradeAccept", "giao_hang"]).where("at", ">", new Date(now - WATCH.funnel.days * DAY))
      .groupBy(["player_id", "other_id"]).execute();
    const passed = new Map(flows.map((f) => [`${f.other_id}>${f.player_id}`, f]));
    const shared = await this.sharedNetworks();
    for (const { player_id: to, other_id, points, times } of flows) {
      const from = other_id!;
      const receiver = this.world.players.get(to);
      if (!receiver || !this.world.players.has(from)) continue;
      const back = passed.get(`${to}>${from}`)?.points ?? 0;
      const trips = (points - back) / campRow(receiver.state).trip;
      if (trips < WATCH.funnel.trips || back > points * WATCH.funnel.back) continue;
      const same = shared.has(pair(from, to));
      this.raise("don_cua", from, to, { da_dua: Math.round(points), nhan_lai: Math.round(back), so_lan: times, bang_so_chuyen: Math.round(trips), chung_mang: same }, now, same ? 3 : 2);
    }
  }

  /** Những cặp tài khoản từng vào từ cùng một mạng nhỏ. */
  private async sharedNetworks(): Promise<Set<string>> {
    const rows = await this.db.selectFrom("player_networks").select(["network", sql<string[]>`array_agg(player_id::text)`.as("ids")]).groupBy("network")
      .having(sql<boolean>`count(*) between 2 and ${WATCH.crowd}`).execute();
    return new Set(rows.flatMap(({ ids }) => ids.flatMap((a, i) => ids.slice(i + 1).map((b) => pair(a, b)))));
  }

  /** Chụp tổng của cải cả máy chủ trong ngày. */
  private async weigh(now: number): Promise<void> {
    const held = leftOf({});
    const points: number[] = [];
    const today = dayOf(now);
    let [active, commands] = [0, 0];
    for (const player of this.world.players.values()) {
      const all = this.count(player, player.state);
      const left = leftOf(all);
      for (const key of Object.keys(held) as (keyof Left)[]) held[key] += left[key];
      points.push(pointsOf(all).up);
      const day = this.days.get(player.id);
      if (day?.day === today && day.commands) { active++; commands += day.commands; }
    }
    points.sort((a, b) => a - b);
    const sum = points.reduce((n, p) => n + p, 0);
    const top = points.slice(points.length - Math.ceil(points.length / 10)).reduce((n, p) => n + p, 0);
    const row = { players: points.length, active, commands, held: JSON.stringify(held), median: median(points), top_share: sum ? top / sum : 0 };
    await this.db.insertInto("wealth_days").values({ day: today, ...row }).onConflict((oc) => oc.column("day").doUpdateSet(row)).execute();
  }

  // ---------------------------------------------------------------- Lưu

  /** Ghi phần đếm trong bộ nhớ xuống. Các lần gọi xếp hàng nhau. */
  flush(): Promise<void> {
    const run = this.writing.then(() => this.save());
    this.writing = run.catch(() => {});
    return run;
  }

  private async save(): Promise<void> {
    const { db } = this;
    const days = [...this.late.splice(0), ...[...this.days].filter(([, d]) => d.dirty)];
    for (const [, d] of days) d.dirty = false;
    const economy = [...this.economy.values()];
    this.economy.clear();
    const open = [...this.open.values()].filter((s) => s.dirty);
    for (const s of open) s.dirty = false;
    if (!days.length && !economy.length && !open.length) return;
    try {
      await db.transaction().execute(async (tx) => {
        for (const part of chunks(days)) {
          await tx.insertInto("player_days").values(part.map(([player_id, d]) => ({
            day: d.day, player_id, up: JSON.stringify(d.up), down: JSON.stringify(d.down), soldiers_up: d.soldiersUp, soldiers_down: d.soldiersDown,
            commands: d.commands, refused: d.refused, broken: d.broken, half_hours: d.halfHours,
          }))).onConflict((oc) => oc.columns(["player_id", "day"]).doUpdateSet((eb) => ({
            up: eb.ref("excluded.up"), down: eb.ref("excluded.down"), soldiers_up: eb.ref("excluded.soldiers_up"), soldiers_down: eb.ref("excluded.soldiers_down"),
            commands: eb.ref("excluded.commands"), refused: eb.ref("excluded.refused"), broken: eb.ref("excluded.broken"), half_hours: eb.ref("excluded.half_hours"),
          }))).execute();
        }
        for (const part of chunks(economy)) {
          await tx.insertInto("economy_days").values(part).onConflict((oc) => oc.columns(["day", "why", "item"]).doUpdateSet({
            up: sql`economy_days.up + excluded.up`, down: sql`economy_days.down + excluded.down`,
          })).execute();
        }
        for (const s of open) {
          const live = { level: s.level, facts: JSON.stringify(s.facts), last_at: new Date(s.lastAt), times: s.times };
          await tx.insertInto("suspicions").values({ id: s.id, player_id: s.player, other_id: s.other, kind: s.kind, first_at: new Date(s.firstAt), closed_at: null, closed_by: null, ...live })
            .onConflict((oc) => oc.column("id").doUpdateSet(live)).execute();
        }
      });
    } catch (error) {
      // Ghi hỏng thì giữ lại để lần sau ghi tiếp.
      for (const [, d] of days) d.dirty = true;
      for (const [id, d] of days) if (this.days.get(id) !== d) this.late.push([id, d]);
      for (const row of economy) {
        const key = `${row.day}|${row.why}|${row.item}`;
        const newer = this.economy.get(key);
        this.economy.set(key, newer ? { ...row, up: row.up + newer.up, down: row.down + newer.down } : row);
      }
      for (const s of open) s.dirty = true;
      throw error;
    }
  }

  /** Quản trị viên đã xem xong một dấu hiệu. Trả về false khi dấu hiệu này không còn chờ. */
  async close(id: string, admin: string, note: string): Promise<boolean> {
    await this.flush();
    const entry = [...this.open].find(([, s]) => s.id === id);
    if (!entry) return false;
    const now = new Date();
    await this.db.updateTable("suspicions").set({ closed_at: now, closed_by: admin, note }).where("id", "=", id).execute();
    this.open.delete(entry[0]);
    this.closed.set(entry[0], now.getTime());
    return true;
  }

  private async prune(now = Date.now()): Promise<void> {
    const old = new Date(now - WATCH.keepDays * DAY);
    const watched = [...new Set([...this.open.values()].flatMap((s) => (s.other ? [s.player, s.other] : [s.player])))];
    await this.db.deleteFrom("ledger").where("at", "<", old).$if(watched.length > 0, (q) => q.where("player_id", "not in", watched)).execute();
    await this.db.deleteFrom("player_networks").where("last_at", "<", new Date(now - 30 * DAY)).execute();
    for (const [id, times] of this.recent) if (times.at(-1)! < now - DAY) this.recent.delete(id);
  }
}

/** Phần tự tăng giảm theo thời gian, giữ cả số lẻ để cộng dồn nhiều lần vẫn đúng. */
function flow(before: Holdings, after: Holdings): Holdings {
  const changes: Holdings = {};
  for (const item of new Set([...Object.keys(before), ...Object.keys(after)]) as Set<Item>) {
    const by = (after[item] ?? 0) - (before[item] ?? 0);
    if (by && isFlowing(item)) changes[item] = by;
  }
  return changes;
}

/** Các lệnh cách nhau đều tới mức người thật không làm được thì trả về bằng chứng. */
export function steadiness(times: readonly number[]): Facts["bam_deu"] | null {
  const gaps = times.slice(1).map((t, i) => t - times[i]!).filter((gap) => gap < HALF_HOUR);
  if (gaps.length < WATCH.steady.least) return null;
  const usual = median([...gaps].sort((a, b) => a - b));
  const same = gaps.filter((gap) => Math.abs(gap - usual) <= usual * WATCH.steady.within).length;
  return same / gaps.length < WATCH.steady.share ? null : { so_lenh: gaps.length + 1, cach_nhau_giay: usual / 1_000, phan_tram_deu: Math.round((same / gaps.length) * 100) };
}

const pair = (a: string, b: string): string => (a < b ? `${a}|${b}` : `${b}|${a}`);
function chunks<T>(all: readonly T[], size = 500): T[][] {
  return Array.from({ length: Math.ceil(all.length / size) }, (_, i) => all.slice(i * size, (i + 1) * size));
}
