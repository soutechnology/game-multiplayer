import { sql } from "kysely";
import { LOAD_NAME, LOG_KEEP_DAYS, type Notice, type NoticeKind, type Notices } from "@game/shared";
import type { Db } from "./db.ts";
import { loadStats } from "./serverLoad.ts";

const HOUR = 3_600_000;
const KEEP_MS = LOG_KEEP_DAYS * 24 * HOUR;
/** Chuông chỉ nhìn lại chừng này, và hiện nhiều nhất chừng này dòng. */
const BACK_MS = 14 * 24 * HOUR;
const MOST = 60;

/** Ghi một chuyện cho chuông báo. Chuyện y hệt trong vòng một giờ thì cộng dồn, để một lỗi lặp lại không lấp hết chuông. */
export async function noteEvent(db: Db, kind: "he_thong" | "bao_mat" | "dang_nhap", level: 1 | 2 | 3, title: string, detail = "", now = Date.now()): Promise<void> {
  const at = new Date(now);
  const same = await db.updateTable("admin_events").set({ at, times: sql`times + 1` })
    .where("kind", "=", kind).where("title", "=", title).where("detail", "=", detail).where("at", ">", new Date(now - HOUR)).executeTakeFirst();
  if (same.numUpdatedRows) return;
  await db.deleteFrom("admin_events").where("at", "<", new Date(now - KEEP_MS)).execute();
  await db.insertInto("admin_events").values({ at, kind, level, title, detail }).execute();
}

/** Mọi chuyện đáng biết, mới nhất đứng đầu: nhật ký hệ thống, máy quá tải, dấu hiệu nặng và việc quản trị viên đã làm. */
export async function notices(db: Db, adminId: string, now = Date.now()): Promise<Notices> {
  const since = new Date(now - BACK_MS);
  const [admin, events, gifts, acts, settings, tunings, signs, stats] = await Promise.all([
    db.selectFrom("admins").select("notices_seen_at").where("id", "=", adminId).executeTakeFirstOrThrow(),
    db.selectFrom("admin_events").selectAll().where("at", ">", new Date(now - KEEP_MS)).orderBy("at", "desc").limit(MOST).execute(),
    db.selectFrom("gifts").selectAll().where("at", ">", since).orderBy("at", "desc").limit(MOST).execute(),
    db.selectFrom("player_acts").selectAll().where("at", ">", since).orderBy("at", "desc").limit(MOST).execute(),
    db.selectFrom("setting_changes").selectAll().where("at", ">", since).orderBy("at", "desc").limit(MOST).execute(),
    db.selectFrom("tunings").selectAll().where("at", ">", since).orderBy("at", "desc").limit(MOST).execute(),
    db.selectFrom("suspicions as s").innerJoin("accounts as a", "a.id", "s.player_id").select(["s.id", "s.player_id", "s.first_at", "a.name"]).where("s.level", "=", 3).where("s.closed_at", "is", null).limit(MOST).execute(),
    loadStats(db, 1, now),
  ]);
  const row = (id: string, kind: NoticeKind, level: Notice["level"], at: number, title: string, detail: string, to: string): Notice => ({ id, kind, level, at, title, detail, to });
  const done = (id: string, at: Date, admin: string, what: string, why: string, to: string) => row(id, "quan_tri", 1, at.getTime(), `${admin} ${what}`, why, to);
  const rows = [
    ...events.map((e) => row(`e${e.id}`, e.kind, e.level, e.at.getTime(), e.times > 1 ? `${e.title} (${e.times} lần)` : e.title, e.detail, "/nhat-ky-he-thong")),
    // Một phần quá tải chỉ là một dòng, giờ ghi là lúc nặng nhất nên mở chuông xong không báo lại cho tới khi lại có đỉnh mới.
    ...stats.upgrades.map((u) => row(`u${u.kind}`, "qua_tai", u.level, u.at, `${LOAD_NAME[u.kind]} ${u.level === 3 ? "sắp quá sức" : "bắt đầu nặng"}`, `Cao nhất ${Math.round(u.top * 100)}%. Xem có cần nâng máy không.`, "/suc-may")),
    ...signs.map((s) => row(`s${s.id}`, "bao_mat", 3, s.first_at.getTime(), `Dấu hiệu gian lận nặng: ${s.name}`, "", `/nguoi-choi/${s.player_id}/so`)),
    ...gifts.map((g) => done(`g${g.id}`, g.at, g.admin_name, `tặng quà cho ${g.player_name}`, g.reason, "/nhat-ky")),
    ...acts.map((a) => done(`a${a.id}`, a.at, a.admin_name, "xử lý một tài khoản", a.reason, `/nguoi-choi/${a.player_id}`)),
    ...settings.map((c) => done(`c${c.key}${c.version}`, c.at, c.admin_name, "đổi cài đặt máy chủ", c.note, `/may-chu/${c.key.replace("goi_", "")}`)),
    ...tunings.map((t) => done(`t${t.id}`, t.at, t.admin_name, "đổi chỉ số trận", t.note, "/chi-so?nhom=ban_cu")),
  ].sort((a, b) => b.at - a.at).slice(0, MOST);
  const seenAt = admin.notices_seen_at.getTime();
  return { seenAt, unread: rows.filter((r) => r.at > seenAt).length, rows };
}

export async function markSeen(db: Db, adminId: string): Promise<void> {
  await db.updateTable("admins").set({ notices_seen_at: new Date() }).where("id", "=", adminId).execute();
}
