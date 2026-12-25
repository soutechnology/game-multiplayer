import {
  RANKS, bracketOf, campPower, isWeekBoard, mainLevel, rankWeek, weekStart,
  type Faction, type RankBoard, type RankRow, type WeekBoard,
} from "@game/shared";
import { sql } from "kysely";
import { logError, type Player, type Viewer, type World } from "./world.ts";

const DAY = 86_400_000;

/** Lực chiến tính cả quân đang ở ngoài trại. */
export const powerOf = (player: Player): number =>
  campPower(player.state, [...player.units.values()].flatMap(({ army }) => (army ? [army.troops, army.wounded, ...(army.cargo ? [army.cargo.troops, army.cargo.wounded] : [])] : [])));

type Unranked = Omit<RankRow, "rank">;
interface Mark { week: number; base: number; peak: number; bracket: number | null }
interface Hunt { level: number; at: number }
interface Winner { board: WeekBoard; bracket: number; place: number; playerId: string; score: number }

const byScore = (a: { id: string; score: number }, b: { id: string; score: number }) => b.score - a.score || (a.id < b.id ? -1 : 1);

/** Bảng đua lực chiến, và hai bảng tuần: tăng trưởng và thợ săn. */
export class Ranks {
  /** Những người từng được ban quản trị tặng quà. */
  readonly gifted = new Set<string>();
  private readonly bornAt = new Map<string, number>();
  private readonly marks = new Map<string, Mark>();
  private hunts = new Map<string, Hunt>();
  private winners: Winner[] = [];
  private week = 0;
  private people: Unranked[] = [];
  private allies: Unranked[] = [];
  private countedAt = -Infinity;
  private stepping = false;
  private readonly world: World;

  constructor(world: World) {
    this.world = world;
  }

  async load(): Promise<void> {
    const { db, pace } = this.world;
    for (const { player_id } of await db.selectFrom("gifts").select("player_id").distinct().execute()) if (player_id) this.gifted.add(player_id);
    for (const r of await db.selectFrom("accounts").select(["id", "created_at"]).execute()) this.bornAt.set(r.id, r.created_at.getTime());
    for (const r of await db.selectFrom("rank_weeks").selectAll().execute()) this.marks.set(r.player_id, { week: r.week, base: r.base, peak: r.peak, bracket: r.bracket });
    // Máy chủ tắt qua giờ chốt thì tuần cũ được chốt ở nhịp đầu tiên sau khi bật lại.
    // Mốc nằm ở tương lai là do vừa giảm tốc độ chơi thử, khi đó bắt đầu lại từ tuần này.
    const current = rankWeek(Date.now(), pace);
    this.week = Math.max(...[...this.marks.values()].map((m) => m.week).filter((w) => w <= current), -Infinity);
    if (this.week === -Infinity) this.week = current;
    this.hunts = await this.huntsOf(this.week);
    await this.loadWinners();
  }

  private async loadWinners(): Promise<void> {
    const rows = await this.world.db.selectFrom("rank_winners").selectAll().where("week", "=", this.week - 1).orderBy("place").execute();
    this.winners = rows.map((r) => ({ board: r.board, bracket: r.bracket, place: r.place, playerId: r.player_id, score: r.score }));
  }

  /** Bầy thú cấp cao nhất mỗi người hạ được trong tuần, và lúc hạ. Đọc từ nhật ký trận nên không phải lưu riêng. */
  private async huntsOf(week: number): Promise<Map<string, Hunt>> {
    const { db, pace } = this.world;
    const level = sql<number>`(body->>'level')::int`;
    const rows = await db.selectFrom("reports").distinctOn("player_id").select(["player_id", "created_at", level.as("level")])
      .where(sql<boolean>`body->>'kind' = 'battle' and (body->>'won')::boolean`)
      .where("created_at", ">=", new Date(weekStart(week, pace))).where("created_at", "<", new Date(weekStart(week + 1, pace)))
      .orderBy("player_id").orderBy(level, "desc").orderBy("created_at").execute();
    return new Map(rows.map((r) => [r.player_id, { level: r.level, at: r.created_at.getTime() }]));
  }

  /** Vừa thắng một bầy thú. */
  hunted(playerId: string, level: number, at: number): void {
    if (rankWeek(at, this.world.pace) === this.week && level > (this.hunts.get(playerId)?.level ?? 0)) this.hunts.set(playerId, { level, at });
  }

  // ---------------------------------------------------------------- Theo tuần

  /** Ghi mốc lực chiến cao nhất, và chốt bảng khi sang tuần mới. */
  async step(): Promise<void> {
    if (this.stepping) return;
    this.stepping = true;
    try {
      const now = Date.now();
      const week = rankWeek(now, this.world.pace);
      if (week > this.week) return await this.close(week);
      await this.save(this.remark((player, mark, power) =>
        mark?.week !== week ? { week, base: power, peak: power, bracket: this.bracketFor(player, now) } : power > mark.peak ? { ...mark, peak: power } : null));
    } finally {
      this.stepping = false;
    }
  }

  private remark(change: (player: Player, mark: Mark | undefined, power: number) => Mark | null): [string, Mark][] {
    return [...this.world.players.values()].flatMap((player): [string, Mark][] => {
      const mark = change(player, this.marks.get(player.id), powerOf(player));
      return mark ? [[player.id, mark]] : [];
    });
  }

  private async save(marks: [string, Mark][], winners: readonly Winner[] = []): Promise<void> {
    if (!marks.length && !winners.length) return;
    await this.world.db.transaction().execute(async (tx) => {
      for (let i = 0; i < marks.length; i += 1_000) {
        await tx.insertInto("rank_weeks").values(marks.slice(i, i + 1_000).map(([player_id, m]) => ({ player_id, ...m })))
          .onConflict((oc) => oc.column("player_id").doUpdateSet((eb) => ({ week: eb.ref("excluded.week"), base: eb.ref("excluded.base"), peak: eb.ref("excluded.peak"), bracket: eb.ref("excluded.bracket") }))).execute();
      }
      if (winners.length) await tx.insertInto("rank_winners").values(winners.map((w) => ({ week: this.week, board: w.board, bracket: w.bracket, place: w.place, player_id: w.playerId, score: w.score }))).execute();
    });
    for (const [id, mark] of marks) this.marks.set(id, mark);
  }

  private bracketFor(player: Player, now: number): number | null {
    const born = this.bornAt.get(player.id) ?? now;
    return now - born >= (RANKS.minDays * DAY) / this.world.pace ? bracketOf(mainLevel(player.state)) : null;
  }

  private async close(next: number): Promise<void> {
    const now = Date.now();
    this.hunts = await this.huntsOf(this.week);
    this.count(true);
    const top = (board: WeekBoard, bracket: number): Winner[] =>
      this.weekly(board, bracket).slice(0, RANKS.places).map((r, i) => ({ board, bracket, place: i + 1, playerId: r.id, score: r.score }));
    const winners = [...RANKS.brackets.flatMap((_, i) => top("tang_truong", i)), ...top("tho_san", 0)];
    await this.save(this.remark((player, mark, power) => {
      const peak = Math.max(mark?.peak ?? 0, power);
      return { week: next, base: peak, peak, bracket: this.bracketFor(player, now) };
    }), winners);
    this.week = next;
    this.hunts = await this.huntsOf(next);
    // Tắt máy quá một tuần thì tuần liền trước không có ai thắng.
    await this.loadWinners();
    this.countedAt = -Infinity;
  }

  private weekly(board: WeekBoard, bracket: number): Unranked[] {
    if (board === "tho_san") {
      return this.people.flatMap((p) => { const hunt = this.hunts.get(p.id); return hunt ? [{ ...p, score: hunt.level, at: hunt.at }] : []; })
        .sort((a, b) => b.score - a.score || a.at - b.at).map(({ at: _, ...row }) => row);
    }
    return this.people.flatMap((p) => {
      const mark = this.marks.get(p.id);
      if (mark?.bracket !== bracket || p.score <= mark.base || mark.base <= 0) return [];
      return [{ ...p, score: Math.round((p.score / mark.base - 1) * 1_000) / 10 }];
    }).sort(byScore);
  }

  // ---------------------------------------------------------------- Gửi cho người chơi

  /** bracket: nhóm cấp nhà của bảng tăng trưởng, null là nhóm của chính người xem. */
  show(viewer: Viewer, board: RankBoard, faction: Faction | null, wanted: number | null): void {
    this.count();
    const own = this.marks.get(viewer.playerId)?.bracket ?? null;
    const bracket = board === "tang_truong" ? wanted ?? own ?? 0 : 0;
    const source = board === "nguoi" ? this.people : board === "lien_minh" ? this.allies : this.weekly(board, bracket);
    const rows = source.filter((r) => !faction || r.faction === faction).map((r, i) => ({ ...r, rank: i + 1 }));
    const me = board === "lien_minh" ? this.world.alliances.of(viewer.playerId)?.id : viewer.playerId;
    viewer.send({
      t: "ranks", board, faction, bracket, own, rows: rows.slice(0, RANKS.rows), mine: rows.find((r) => r.id === me) ?? null, total: rows.length,
      ...(isWeekBoard(board) && {
        closesAt: weekStart(this.week + 1, this.world.pace),
        last: this.winners.filter((w) => w.board === board && w.bracket === bracket).flatMap((w) => {
          const player = this.world.players.get(w.playerId);
          return player ? [{ place: w.place, name: player.name, score: w.score }] : [];
        }),
      }),
    });
  }

  private count(force = false): void {
    const now = performance.now();
    if (!force && now - this.countedAt < RANKS.seconds * 1_000) return;
    this.countedAt = now;
    const titles = new Map<string, string[]>();
    for (const w of this.winners) if (w.place === 1) titles.set(w.playerId, [...(titles.get(w.playerId) ?? []), RANKS.title[w.board]]);
    this.people = [...this.world.players.values()].map((player): Unranked => {
      const { id, name, faction } = player;
      return { id, name, tag: this.world.alliances.of(id)?.tag ?? null, faction, score: powerOf(player), size: mainLevel(player.state), gifted: this.gifted.has(id), titles: titles.get(id) ?? [] };
    }).sort(byScore);
    const allies = new Map<string, Unranked>();
    for (const { id, score, gifted } of this.people) {
      const ally = this.world.alliances.of(id);
      if (!ally) continue;
      const row = allies.get(ally.id) ?? { id: ally.id, name: ally.name, tag: ally.tag, faction: ally.faction, score: 0, size: 0, gifted: false, titles: [] };
      // Người chơi đã xếp từ cao xuống thấp, nên những người đầu tiên là những người cao nhất.
      const counted = row.size < RANKS.allyTop;
      allies.set(ally.id, { ...row, size: row.size + 1, score: row.score + (counted ? score : 0), gifted: row.gifted || (counted && gifted) });
    }
    this.allies = [...allies.values()].sort(byScore);
  }

  start = (): NodeJS.Timeout => setInterval(() => void this.step().catch(logError), RANKS.seconds * 1_000);
}
