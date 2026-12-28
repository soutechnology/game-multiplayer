import { sql, type RawBuilder, type SqlBool } from "kysely";
import {
  SIDE_NAME, LEFT_NAME, POINTS, SUSPICIONS, WATCH, WHY, itemName, whyName,
  type Dossier, type Economy, type Gainer, type Holdings, type ItemGroup, type Left, type LedgerLine, type LedgerPage, type Listing, type PlayerDay, type SuspicionKind, type SuspicionLine, type Why,
} from "@game/shared";
import type { Db } from "./db.ts";
import { dayOf } from "./ledger.ts";

/** Đọc sổ của cải. Chỉ đọc cơ sở dữ liệu nên trang quản trị và lệnh tra cứu dùng chung được. */

const DAY = 86_400_000;
const MAX_SUSPICIONS = 100;
const HEADS: Record<Exclude<ItemGroup, "cua_cai">, readonly string[]> = { linh: ["linh"], tuong: ["tuong", "ky_nang", "manh"], trai: ["nha", "nghe", "cap_linh"] };

/** Dòng sổ nào là bằng chứng của dấu hiệu này. Dấu hiệu về cách bấm lệnh thì không nằm ở dòng nào. */
function proofOf(s: SuspicionLine, playerId: string): RawBuilder<SqlBool> | null {
  const between = sql`l.at >= ${new Date(s.firstAt)} and l.at < ${new Date(s.lastAt + 1)}`;
  switch (s.kind) {
    case "don_cua": {
      const partner = s.playerId === playerId ? s.other?.id : s.playerId;
      return sql`(l.other_id = ${partner ?? null} and l.why = any(${HANDED}) and l.at > ${new Date(s.lastAt - WATCH.funnel.days * DAY)})`;
    }
    case "so_khong_khop": return sql`(l.at >= ${new Date(s.lastAt)} and l.at < ${new Date(s.lastAt + 1)})`;
    case "tang_sai_cho": return sql`(l.why = ${s.facts.viec} and ${between} and exists (select from jsonb_each_text(l.changes) as c where c.key = any(${Object.keys(s.facts.tang)}) and c.value::float8 > 0))`;
    case "tang_qua_lon": return sql`(l.why = ${s.facts.viec} and ${between} and l.up >= ${Math.floor((s.facts.diem / s.facts.so_chuyen) * WATCH.trips)})`;
    case "giau_nhanh": return sql`(l.at between ${new Date(`${dayOf(s.lastAt)}T00:00:00+07:00`)} and ${new Date(s.lastAt)} and l.up >= ${Math.round(s.facts.diem_hom_nay * BIG_PART)} and l.why <> all(${FREE}))`;
    default: return null;
  }
}
/** Một dòng đem về từ chừng này phần của cả ngày thì đáng chỉ ra khi giàu nhanh bất thường. */
const BIG_PART = 0.1;

export async function ledgerPage(db: Db, playerId: string, { group, before, limit = 50, since, odd = false }: { group?: ItemGroup | undefined; before?: string | undefined; limit?: number; since?: number; /** Chỉ lấy dòng đáng ngờ. */ odd?: boolean }): Promise<LedgerPage> {
  const proofs = (await suspicions(db, { playerId })).rows.filter((s) => s.closedAt === null && (s.playerId === playerId || s.kind === "don_cua"))
    .flatMap((s) => { const proof = proofOf(s, playerId); return proof ? [{ kind: s.kind, proof }] : []; });
  if (odd && !proofs.length) return { lines: [], more: false };
  const kinds = proofs.length ? sql<SuspicionKind[]>`array_remove(array[${sql.join(proofs.map(({ kind, proof }) => sql`case when ${proof} then ${kind}::text end`))}], null)` : sql<SuspicionKind[]>`array[]::text[]`;
  let query = db.selectFrom("ledger as l").leftJoin("accounts as a", "a.id", "l.other_id").selectAll("l").select(["a.name as other_name", kinds.as("odd")]).where("l.player_id", "=", playerId);
  if (odd) query = query.where(sql<SqlBool>`(${sql.join(proofs.map((p) => p.proof), sql` or `)})`);
  if (before) query = query.where("l.id", "<", before);
  if (since) query = query.where("l.at", ">=", new Date(since));
  if (group) {
    const others = Object.values(HEADS).flat();
    const heads = group === "cua_cai" ? others : HEADS[group];
    const match = sql`split_part(k, ':', 1) = any(${heads})`;
    query = query.where(sql<SqlBool>`exists (select from jsonb_object_keys(l.changes) as k where ${group === "cua_cai" ? sql`not (${match})` : match})`);
  }
  const rows = await query.orderBy("l.id", "desc").limit(limit + 1).execute();
  return {
    more: rows.length > limit,
    lines: rows.slice(0, limit).map((r): LedgerLine => ({
      id: r.id, at: r.at.getTime(), playerId: r.player_id, why: r.why, other: r.other_id ? { id: r.other_id, name: r.other_name ?? "Tài khoản đã xóa" } : null,
      changes: r.changes, left: r.remains, commandId: r.command_id, detail: r.detail, odd: [...new Set(r.odd)],
    })),
  };
}

export async function suspicions(db: Db, { closed = false, playerId }: { closed?: boolean; playerId?: string } = {}): Promise<Listing<SuspicionLine>> {
  let query = db.selectFrom("suspicions as s").innerJoin("accounts as a", "a.id", "s.player_id").leftJoin("accounts as b", "b.id", "s.other_id")
    .selectAll("s").select(["a.name as player", "b.name as other_name", sql<number>`(count(*) over ())::int`.as("total")]);
  query = playerId ? query.where((eb) => eb.or([eb("s.player_id", "=", playerId), eb("s.other_id", "=", playerId)])) : query.where("s.closed_at", closed ? "is not" : "is", null);
  const rows = await (closed ? query.orderBy("s.closed_at", "desc") : query.orderBy("s.level", "desc").orderBy("s.last_at", "desc")).limit(MAX_SUSPICIONS).execute();
  return {
    total: rows[0]?.total ?? 0,
    rows: rows.map((r) => ({
      id: r.id, kind: r.kind, facts: r.facts, level: r.level, playerId: r.player_id, player: r.player, other: r.other_id ? { id: r.other_id, name: r.other_name! } : null,
      firstAt: r.first_at.getTime(), lastAt: r.last_at.getTime(), times: r.times, closedAt: r.closed_at?.getTime() ?? null, closedBy: r.closed_by, note: r.note,
    }) as SuspicionLine),
  };
}

export async function dossier(db: Db, playerId: string, now = Date.now()): Promise<Dossier> {
  const since = new Date(now - WATCH.keepDays * DAY);
  const flows = (mine: "player_id" | "other_id", theirs: "player_id" | "other_id") => db.selectFrom("ledger").select([`${theirs} as id`, sql<number>`sum(up)`.as("points")])
    .where(mine, "=", playerId).where("other_id", "is not", null).where("up", ">", 0).where("why", "in", PASSED).where("at", ">", since).groupBy(theirs).execute();
  const [signs, days, got, given, near] = await Promise.all([
    suspicions(db, { playerId }),
    db.selectFrom("player_days").selectAll().select(sql<string>`day::text`.as("day")).where("player_id", "=", playerId).orderBy("player_days.day", "desc").limit(WATCH.keepDays).execute(),
    flows("player_id", "other_id"), flows("other_id", "player_id"),
    db.selectFrom("player_networks as mine").innerJoin("player_networks as theirs", "theirs.network", "mine.network").innerJoin("accounts as a", "a.id", "theirs.player_id")
      .select(["a.id", "a.name", sql<Date>`max(theirs.last_at)`.as("last")]).where("mine.player_id", "=", playerId).where("theirs.player_id", "!=", playerId)
      .where(sql<SqlBool>`(select count(*) from player_networks as n where n.network = mine.network) <= ${WATCH.crowd}`).groupBy(["a.id", "a.name"]).orderBy("last", "desc").execute(),
  ]);
  const sums = new Map<string, { given: number; got: number }>();
  const add = (id: string | null, what: "given" | "got", points: number) => { if (id) { const s = sums.get(id) ?? { given: 0, got: 0 }; s[what] += points; sums.set(id, s); } };
  for (const f of got) add(f.id, "got", f.points);
  for (const f of given) add(f.id, "given", f.points);
  const names = sums.size ? await db.selectFrom("accounts").select(["id", "name"]).where("id", "in", [...sums.keys()]).execute() : [];
  const neighbours = near.map((n) => ({ id: n.id, name: n.name, lastAt: n.last.getTime() }));
  return {
    suspicions: signs.rows, neighbours,
    days: days.map((d): PlayerDay => ({
      day: d.day, up: d.up, down: d.down, soldiersUp: d.soldiers_up, soldiersDown: d.soldiers_down, commands: d.commands, refused: d.refused, broken: d.broken, halfHours: d.half_hours.split("1").length - 1,
    })),
    partners: names.map(({ id, name }) => ({ id, name, ...sums.get(id)!, sameNetwork: neighbours.some((n) => n.id === id) })).sort((a, b) => b.given + b.got - a.given - a.got).slice(0, 20),
  };
}
/** Mọi việc đưa của qua lại, nhìn từ cả hai bên. */
const HANDED = (Object.keys(WHY) as Why[]).filter((why) => WHY[why]!.passes);
/** Việc vốn có thể đem về rất nhiều. */
const FREE = (Object.keys(WHY) as Why[]).filter((why) => WHY[why]!.free);
/** Các việc đưa của từ người này sang người kia, nhìn từ bên nhận. */
const PASSED = (Object.keys(WHY) as Why[]).filter((why) => WHY[why]!.passes && WHY[why]!.gains);

export async function economy(db: Db, count: number, now = Date.now()): Promise<Economy> {
  const days = Array.from({ length: count }, (_, i) => dayOf(now - (count - 1 - i) * DAY));
  const points = sql<number>`c.food * ${POINTS.luong}::float8 + c.wood * ${POINTS.go}::float8 + c.stone * ${POINTS.da}::float8 + c.flint * ${POINTS.quang}::float8`;
  const soldiers = sql<number>`c.away + (select coalesce(sum(value::float8), 0) from (select * from jsonb_each_text(c.troops) union all select * from jsonb_each_text(c.wounded)) as t)`;
  const gained = sql<number>`(select coalesce(sum(value::float8), 0) from jsonb_each_text(d.up) where key <> 'tu_nhien')`;
  const [rows, wealth, richest, fastest] = await Promise.all([
    db.selectFrom("economy_days").select(["why", "item", "up", "down", sql<string>`day::text`.as("day")]).where("day", ">=", days[0]!).orderBy("economy_days.day").execute(),
    db.selectFrom("wealth_days").selectAll().select(sql<string>`day::text`.as("day")).where("day", ">=", days[0]!).orderBy("wealth_days.day").execute(),
    db.selectFrom("camps as c").innerJoin("accounts as a", "a.id", "c.player_id").select(["a.id", "a.name", points.as("points"), soldiers.as("soldiers")]).orderBy("points", "desc").limit(10).execute(),
    db.selectFrom("player_days as d").innerJoin("accounts as a", "a.id", "d.player_id").select(["a.id", "a.name", gained.as("gained"), "d.soldiers_up as soldiers"]).where("d.day", "=", days.at(-1)!).orderBy("gained", "desc").limit(10).execute(),
  ]);
  return { days, rows, wealth: wealth.map(({ top_share: topShare, ...w }) => ({ ...w, topShare })), richest, fastest };
}

/** Ai được nhiều nhất nhờ một việc trong một ngày, để lần ra người khi việc đó tăng vọt. */
export async function gainers(db: Db, day: string, why: Why): Promise<Gainer[]> {
  const gained = sql<number>`(d.up ->> ${why})::float8`;
  return db.selectFrom("player_days as d").innerJoin("accounts as a", "a.id", "d.player_id").select(["a.id", "a.name", gained.as("gained")])
    .where(sql<SqlBool>`d.day = ${day}::date`).where(gained, ">", 0).orderBy("gained", "desc").limit(3).execute();
}

// ------------------------------------------------------------------ Bản dễ đọc, để giao cho người hoặc AI tra

const clock = new Intl.DateTimeFormat("sv-SE", { dateStyle: "short", timeStyle: "medium", timeZone: "Asia/Ho_Chi_Minh" });
const LEFT_KEYS = Object.keys(LEFT_NAME) as (keyof Left)[];
/** "2027-01-10 19:00:05", giờ Việt Nam. */
export const at = (time: number) => clock.format(time);
const named = (changes: Holdings) => Object.fromEntries(Object.entries(changes).map(([item, by]) => [itemName(item), by]));
const byWhy = (sums: Partial<Record<Why, number>>) => Object.fromEntries(Object.entries(sums).sort((a, b) => b[1] - a[1]).map(([why, points]) => [whyName(why), Math.round(points)]));
export const readableLine = (l: LedgerLine) => ({
  so: Number(l.id), luc: at(l.at), viec: whyName(l.why), ma_viec: l.why, ...(l.other && { ben_kia: l.other.name }), tang_giam: named(l.changes),
  con_lai: Object.fromEntries(LEFT_KEYS.map((key) => [LEFT_NAME[key], l.left[key]])), ...(l.commandId && { ma_lenh: l.commandId }), ...(l.detail && { chi_tiet: l.detail }), ...(l.odd.length && { dang_ngo: l.odd.map((kind) => SUSPICIONS[kind].name) }),
});
export const readableSuspicion = (s: SuspicionLine) => ({
  nguoi_choi: s.player, ...(s.other && { ben_kia: s.other.name }), dau_hieu: SUSPICIONS[s.kind].name, ma: s.kind, muc: s.level, nghieng_ve: SIDE_NAME[SUSPICIONS[s.kind].cause], nghia_la: SUSPICIONS[s.kind].about, nen_lam: SUSPICIONS[s.kind].todo, bang_chung: s.facts,
  lan_dau: at(s.firstAt), gan_nhat: at(s.lastAt), so_lan: s.times, ...(s.closedAt && { da_xem: { luc: at(s.closedAt), ai: s.closedBy, ghi_chu: s.note } }),
});

const GUIDE = [
  "Hồ sơ này do máy chủ game ghi, giờ là giờ Việt Nam. Mỗi dòng trong so_cua_cai là một lần của cải thay đổi vì một việc, mới nhất đứng đầu.",
  "tang_giam: số dương là được thêm, số âm là mất đi. con_lai: số còn lại ngay sau dòng đó.",
  "Đối chiếu hai dòng liền nhau: Tổng số lính, Tổng cấp tướng, Ngọc Triều và Phút rút ngắn phải bằng dòng trước cộng tang_giam. Thức ăn, gỗ, đá và đá lửa còn tự tăng theo thời gian nhờ bãi sản xuất, và thức ăn tự giảm vì người ăn.",
  "Điểm là cách quy mọi loại tài nguyên ra một số chung để so sánh.",
  "dang_ngo: dòng này là bằng chứng của một dấu hiệu chưa xem. Dòng không có mục đó là dòng bình thường.",
  "Dấu hiệu chỉ là gợi ý để người xem lại. Chung mạng có thể là người một nhà hoặc quán net, không đủ để kết tội.",
];
const EXPORT_LINES = 20_000;

/** Toàn bộ hồ sơ của một người, tự giải thích nên đưa thẳng cho AI đọc được. */
export async function fullStory(db: Db, playerId: string, since?: number) {
  const { name, created_at } = await db.selectFrom("accounts").select(["name", "created_at"]).where("id", "=", playerId).executeTakeFirstOrThrow();
  const [file, book, acts, gifts] = await Promise.all([
    dossier(db, playerId), ledgerPage(db, playerId, { limit: EXPORT_LINES, ...(since && { since }) }),
    db.selectFrom("player_acts").select(["act", "reason", "admin_name", "at"]).where("player_id", "=", playerId).orderBy("at", "desc").execute(),
    db.selectFrom("gifts").select(["bag", "minutes", "items", "reason", "admin_name", "at"]).where("player_id", "=", playerId).orderBy("at", "desc").execute(),
  ]);
  return {
    cach_doc: GUIDE, nguoi_choi: { ten: name, ma: playerId, tao_luc: at(created_at.getTime()) },
    dau_hieu: file.suspicions.map(readableSuspicion),
    tung_ngay: file.days.map((d) => ({ ngay: d.day, diem_tang: byWhy(d.up), diem_giam: byWhy(d.down), linh_tang: d.soldiersUp, linh_giam: d.soldiersDown, so_lenh: d.commands, lenh_bi_tu_choi: d.refused, tin_hong: d.broken, so_nua_gio_co_choi: d.halfHours })),
    qua_lai_voi: file.partners.map((p) => ({ ten: p.name, diem_da_dua: Math.round(p.given), diem_da_nhan: Math.round(p.got), chung_mang: p.sameNetwork })),
    chung_mang_voi: file.neighbours.map((n) => ({ ten: n.name, gan_nhat: at(n.lastAt) })),
    quan_tri_da_lam: acts.map((a) => ({ luc: at(a.at.getTime()), viec: a.act, ly_do: a.reason, ai: a.admin_name })),
    qua_da_nhan: gifts.map((g) => ({ luc: at(g.at.getTime()), qua: g.bag, phut: g.minutes, vat_pham: g.items, ly_do: g.reason, ai: g.admin_name })),
    con_dong_cu_hon: book.more, so_cua_cai: book.lines.map(readableLine),
  };
}

export function readableEconomy({ rows, wealth, richest, fastest }: Economy) {
  return {
    cach_doc: ["Cả máy chủ, theo ngày Việt Nam. tang và giam là tổng của mọi người chơi vì cùng một việc.", "Muốn tìm lạm phát thì xem việc nào tăng vọt so với các ngày khác."],
    tong_dang_giu: wealth.map((w) => ({ ngay: w.day, so_nguoi: w.players, nguoi_co_choi: w.active, so_lenh: w.commands, dang_giu: Object.fromEntries(LEFT_KEYS.map((k) => [LEFT_NAME[k], w.held[k]])), diem_nguoi_o_giua: Math.round(w.median), phan_cua_10_phan_tram_giau_nhat: Math.round(w.topShare * 100) })),
    giau_nhat: richest.map((r) => ({ ten: r.name, diem: Math.round(r.points), linh: r.soldiers })), duoc_nhieu_nhat_hom_nay: fastest.map((f) => ({ ten: f.name, diem: Math.round(f.gained), linh_moi: f.soldiers })),
    tung_viec: rows.map((r) => ({ ngay: r.day, viec: whyName(r.why), mon: itemName(r.item), tang: Math.round(r.up), giam: Math.round(r.down) })),
  };
}
