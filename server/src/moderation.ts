import { randomUUID } from "node:crypto";
import type { Transaction } from "kysely";
import {
  FEEDBACK, type ActLine, type Command, type FeedbackAnswer, type FeedbackLine, type Inbox, type Listing, type Penalty, type PenaltyKind, type PlayerAct, type ReportAnswer, type ReportLine,
} from "@game/shared";
import type { Admin } from "./adminAuth.ts";
import { issueRecovery } from "./auth.ts";
import type { Database } from "./db.ts";
import { CommandError } from "./errors.ts";
import { FEEDBACK_RATE } from "./sendLimit.ts";
import type { Player, Viewer, World } from "./world.ts";

const DAY = 86_400_000;
const PAGE = 100;
const clock = new Intl.DateTimeFormat("vi-VN", { hour: "2-digit", minute: "2-digit", day: "2-digit", month: "2-digit", year: "numeric", timeZone: "Asia/Ho_Chi_Minh" });
const term = (until: number | null) => (until === null ? "không có hạn" : `tới ${clock.format(until)}`);

/** Khóa tài khoản, cấm chat, báo cáo chat và góp ý. Hình phạt nằm sẵn trong bộ nhớ, nên mỗi dòng chat không phải hỏi cơ sở dữ liệu. */
export class Moderation {
  private readonly penalties = new Map<string, Map<PenaltyKind, Penalty>>();
  private readonly world: World;

  constructor(world: World) {
    this.world = world;
  }

  async load(): Promise<void> {
    const recent = await this.world.db.selectFrom("feedback").select(["id", "player_id", "at"])
      .where("at", ">", new Date(Date.now() - FEEDBACK_RATE.window)).orderBy("at").execute();
    for (const row of recent) this.world.players.get(row.player_id)?.feedbackLimit.sent(row.id, row.at.getTime());
    for (const row of await this.world.db.selectFrom("penalties").selectAll().execute()) this.remember(row.player_id, { kind: row.kind, until: row.until?.getTime() ?? null, reason: row.reason });
  }

  // ---------------------------------------------------------------- Hình phạt

  private remember(playerId: string, penalty: Penalty): void {
    const all = this.penalties.get(playerId) ?? new Map<PenaltyKind, Penalty>();
    this.penalties.set(playerId, all.set(penalty.kind, penalty));
  }

  private penalty(playerId: string, kind: PenaltyKind): Penalty | null {
    const found = this.penalties.get(playerId)?.get(kind);
    return found && (found.until === null || found.until > Date.now()) ? found : null;
  }

  penaltiesOf = (playerId: string): Penalty[] => (["khoa", "cam_chat"] as const).flatMap((kind) => this.penalty(playerId, kind) ?? []);

  /** Lời báo cho người bị khóa, null khi tài khoản dùng được. */
  lockText(playerId: string): string | null {
    const lock = this.penalty(playerId, "khoa");
    return lock && `Tài khoản này đang bị khóa, ${term(lock.until)}. Lý do: ${lock.reason}`;
  }

  requireVoice(playerId: string): void {
    const mute = this.penalty(playerId, "cam_chat");
    if (mute) throw new CommandError(`Bạn đang bị cấm chat, ${term(mute.until)}. Lý do: ${mute.reason}`);
  }

  /** Trả về mã khôi phục khi việc cần làm là cấp mã. */
  async act(admin: Admin, player: Player, order: PlayerAct): Promise<string | null> {
    if (order.act === "khoa" || order.act === "cam_chat") {
      await this.punish(admin, player, order.act, order.days, order.reason);
      return null;
    }
    return this.world.db.transaction().execute(async (tx) => {
      await this.log(tx, admin, player, order.act, null, order.reason);
      if (order.act === "cap_ma") return issueRecovery(tx, player.id);
      await tx.deleteFrom("penalties").where("player_id", "=", player.id).where("kind", "=", order.act === "mo_khoa" ? "khoa" : "cam_chat").execute();
      return null;
    }).then((code) => {
      if (order.act !== "cap_ma") this.penalties.get(player.id)?.delete(order.act === "mo_khoa" ? "khoa" : "cam_chat");
      return code;
    });
  }

  private async punish(admin: Admin, player: Player, kind: PenaltyKind, days: number | null, reason: string, write?: (tx: Transaction<Database>) => Promise<void>): Promise<void> {
    const until = days === null ? null : Date.now() + days * DAY;
    const values = { until: until === null ? null : new Date(until), reason };
    const save = async (tx: Transaction<Database>) => {
      await write?.(tx);
      await tx.insertInto("penalties").values({ player_id: player.id, kind, ...values }).onConflict((oc) => oc.columns(["player_id", "kind"]).doUpdateSet(values)).execute();
      if (kind === "khoa") await tx.deleteFrom("sessions").where("account_id", "=", player.id).execute();
      await this.log(tx, admin, player, kind, until, reason);
    };
    if (kind === "cam_chat") await this.tell(player, `Bạn bị cấm chat, ${term(until)}. Lý do: ${reason}`, save);
    else await this.world.db.transaction().execute(save);
    this.remember(player.id, { kind, until, reason });
    if (kind === "khoa") this.world.kick(player.id, this.lockText(player.id)!);
  }

  private async log(tx: Transaction<Database>, admin: Admin, player: Player, act: PlayerAct["act"], until: number | null, reason: string): Promise<void> {
    await tx.insertInto("player_acts").values({
      id: randomUUID(), admin_id: admin.id, admin_name: admin.name, player_id: player.id, act, until: until === null ? null : new Date(until), reason, at: new Date(),
    }).execute();
  }

  async actsOn(playerId: string): Promise<ActLine[]> {
    const rows = await this.world.db.selectFrom("player_acts").selectAll().where("player_id", "=", playerId).orderBy("at", "desc").limit(50).execute();
    return rows.map((r) => ({ id: r.id, at: r.at.getTime(), admin: r.admin_name, act: r.act, until: r.until?.getTime() ?? null, reason: r.reason }));
  }

  /** Ghi một dòng vào nhật ký trong game của người chơi, cùng giao dịch với việc đang làm. */
  private tell(player: Player, text: string, write: (tx: Transaction<Database>) => Promise<void>): Promise<void> {
    return this.world.enqueue(player, () => this.world.change(player, (draft) => {
      draft.reports.push({ id: randomUUID(), at: draft.now, ...player.camp, kind: "note", text, showOnMap: false });
    }, { why: "tin_bao", write }));
  }

  // ---------------------------------------------------------------- Báo cáo chat

  async inbox(): Promise<Omit<Inbox, "signs">> {
    const { db } = this.world;
    const [reports, feedback] = await Promise.all([
      db.selectFrom("chat_reports").select((eb) => eb.fn.count("line_id").distinct().as("n")).where("closed_at", "is", null).executeTakeFirstOrThrow(),
      db.selectFrom("feedback").select((eb) => eb.fn.countAll().as("n")).where("closed_at", "is", null).executeTakeFirstOrThrow(),
    ]);
    return { reports: Number(reports.n), feedback: Number(feedback.n) };
  }

  async reports(closed: boolean): Promise<Listing<ReportLine>> {
    const { db } = this.world;
    const lines = await db.selectFrom("chat_reports").select((eb) => ["line_id", eb.fn.max("at").as("last")])
      .where("closed_at", closed ? "is not" : "is", null).groupBy("line_id").orderBy("last", "desc").limit(PAGE).execute();
    if (!lines.length) return { total: 0, rows: [] };
    const { n } = await db.selectFrom("chat_reports").select((eb) => eb.fn.count("line_id").distinct().as("n")).where("closed_at", closed ? "is not" : "is", null).executeTakeFirstOrThrow();
    const rows = await db.selectFrom("chat_reports").selectAll().where("line_id", "in", lines.map((l) => l.line_id)).orderBy("at").execute();
    const guilty = await db.selectFrom("chat_reports").select(["player_id", "line_id"]).distinct()
      .where("player_id", "in", [...new Set(rows.map((r) => r.player_id))]).where("verdict", "in", ["xoa", "cam_chat"]).execute();
    const name = (id: string) => this.world.players.get(id)!.name;
    return {
      total: Number(n),
      rows: lines.map(({ line_id, last }) => {
        const same = rows.filter((r) => r.line_id === line_id);
        const { text, scope, player_id, closed_at, closed_by, verdict } = same[0]!;
        return {
          line: line_id, text, at: new Date(last).getTime(), playerId: player_id, player: name(player_id),
          channel: !scope ? null : scope === "the_gioi" ? "the_gioi" : scope.startsWith("lm:") ? "lien_minh" : "nhom",
          reporters: same.map((r) => name(r.reporter_id)),
          before: guilty.filter((g) => g.player_id === player_id && g.line_id !== line_id).length,
          closed: closed_at && { at: closed_at.getTime(), admin: closed_by!, verdict: verdict! },
        };
      }),
    };
  }

  async answerReport(admin: Admin, lineId: string, answer: ReportAnswer): Promise<void> {
    const { db } = this.world;
    const report = await db.selectFrom("chat_reports").select("player_id").where("line_id", "=", lineId).executeTakeFirst();
    if (!report) throw new CommandError("Không tìm thấy báo cáo này.");
    const close = async (tx: Transaction<Database>) => {
      const closed = await tx.updateTable("chat_reports").set({ closed_at: new Date(), closed_by: admin.name, verdict: answer.verdict })
        .where("line_id", "=", lineId).where("closed_at", "is", null).returning("line_id").execute();
      if (!closed.length) throw new CommandError("Báo cáo này đã được xử lý rồi. Hãy tải lại trang.");
    };
    if (answer.verdict === "cam_chat") await this.punish(admin, this.world.players.get(report.player_id)!, "cam_chat", answer.days, answer.reason, close);
    else await db.transaction().execute(close);
    if (answer.verdict !== "bo_qua") await this.world.chat.erase(lineId);
  }

  // ---------------------------------------------------------------- Góp ý và báo lỗi

  private async mailbox(playerId: string) {
    const rows = await this.world.db.selectFrom("feedback").select(["id", "at", "kind", "text", "closed_at", "reply"])
      .where("player_id", "=", playerId).orderBy((eb) => eb.fn.coalesce("closed_at", "at"), "desc").limit(FEEDBACK.history).execute();
    return rows.map(({ id, kind, text, at, closed_at, reply }) => ({
      id, kind, text, at: at.getTime(), closedAt: closed_at?.getTime() ?? null, reply,
    }));
  }

  async greet(viewer: Viewer): Promise<void> {
    viewer.send({ t: "myFeedback", items: await this.mailbox(viewer.playerId) });
  }

  private async refreshMailbox(playerId: string): Promise<void> {
    if (!this.world.players.get(playerId)?.sessions.size) return;
    this.world.sendTo(playerId, { t: "myFeedback", items: await this.mailbox(playerId) });
  }

  async feedback(playerId: string, { id, kind, text, device }: Extract<Command, { t: "feedback" }>): Promise<void> {
    const player = this.world.players.get(playerId)!;
    await this.world.enqueue(player, async () => {
      const now = Date.now();
      if (!player.feedbackLimit.check(id, now)) return;
      const saved = await this.world.db.insertInto("feedback").values({ id, player_id: playerId, kind, text, device, at: new Date(now) })
        .onConflict((oc) => oc.column("id").doNothing()).returning("id").executeTakeFirst();
      if (!saved) return;
      player.feedbackLimit.sent(id, now);
      await this.refreshMailbox(playerId);
    });
  }

  async feedbacks(closed: boolean): Promise<Listing<FeedbackLine>> {
    const { db } = this.world;
    const [{ n }, rows] = await Promise.all([
      db.selectFrom("feedback").select((eb) => eb.fn.countAll().as("n")).where("closed_at", closed ? "is not" : "is", null).executeTakeFirstOrThrow(),
      db.selectFrom("feedback").selectAll().where("closed_at", closed ? "is not" : "is", null).orderBy("at", "desc").limit(PAGE).execute(),
    ]);
    return {
      total: Number(n),
      rows: rows.map((r) => ({
        id: r.id, at: r.at.getTime(), kind: r.kind, text: r.text, device: r.device, playerId: r.player_id, player: this.world.players.get(r.player_id)!.name,
        closed: r.closed_at && { at: r.closed_at.getTime(), admin: r.closed_by!, reply: r.reply },
      })),
    };
  }

  /** Đóng một góp ý. Có lời trả lời thì người gửi đọc được trong Nhật ký của game. */
  async answerFeedback(admin: Admin, id: string, { reply }: FeedbackAnswer): Promise<void> {
    const row = await this.world.db.selectFrom("feedback").select("player_id").where("id", "=", id).executeTakeFirst();
    if (!row) throw new CommandError("Không tìm thấy góp ý này.");
    const close = async (tx: Transaction<Database>) => {
      const closed = await tx.updateTable("feedback").set({ closed_at: new Date(), closed_by: admin.name, reply })
        .where("id", "=", id).where("closed_at", "is", null).returning("id").executeTakeFirst();
      if (!closed) throw new CommandError("Góp ý này đã được xử lý rồi. Hãy tải lại trang.");
    };
    if (reply) await this.tell(this.world.players.get(row.player_id)!, `Ban quản trị trả lời góp ý của bạn: ${reply}`, close);
    else await this.world.db.transaction().execute(close);
    await this.refreshMailbox(row.player_id);
  }
}
