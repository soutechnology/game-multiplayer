import { RING, RINGS, SEASON_ONE, SETTINGS, type Setting, type SettingKey } from "@game/shared";
import { sql } from "kysely";
import type { Db } from "./db.ts";
import { firstLand } from "./world.ts";
import { branchesIn, schemaOf } from "./worlds.ts";

const DAY = 86_400_000;

/** Còn nguyên khi xóa dữ liệu chơi thử: bản đồ, quản trị viên và mọi cấu hình đã chỉnh. */
export const KEPT = ["migrations", "lands", "admins", "admin_sessions", "server_settings", "setting_changes", "tunings", "network_key", "admin_events", "coupons", "invite_gate", "invite_codes"];
/** Bị xóa sạch khi mở máy chủ lại từ đầu: mọi thứ do người chơi và thế giới sinh ra. Thêm bảng mới thì phải ghi vào một trong hai danh sách. */
export const WIPED = [
  "accounts", "sessions", "players", "camps", "units", "explored", "reports", "commands", "gifts", "sites", "mines", "ruins", "regions", "wanderers", "disasters", "passes",
  "alliances", "alliance_members", "alliance_requests", "alliance_offers", "alliance_news", "alliance_income", "flags", "flag_ruins", "aid", "trades", "convoys", "trade_marks", "sieges", "tributes",
  "chat_lines", "chat_groups", "chat_group_members", "chat_blocks", "chat_reports", "rank_weeks", "rank_winners", "season_boards",
  "penalties", "player_acts", "feedback", "bosses", "boss_rewards", "outposts", "wharves", "battle_log", "battle_ends", "boss_log",
  "ad_views", "coupon_uses", "invite_uses", "ledger", "player_days", "economy_days", "wealth_days", "suspicions", "player_networks", "server_loads",
];

/** Lần gọi thử thiên tai và trùm gần nhất, chỉ có nghĩa ở đúng thế giới đã gọi. */
const CALLS = ["goi_thien_tai", "goi_trum"];

const clock = new Intl.DateTimeFormat("vi-VN", { timeZone: "Asia/Ho_Chi_Minh", hour: "2-digit", minute: "2-digit", hourCycle: "h23", day: "2-digit", month: "2-digit", year: "numeric" });
/** Ví dụ "19:00 ngày 10/01/2027", giờ Việt Nam. */
export function vietnamTime(at: number): string {
  const part = Object.fromEntries(clock.formatToParts(at).map((p) => [p.type, p.value]));
  return `${part.hour}:${part.minute} ngày ${part.day}/${part.month}/${part.year}`;
}

/** Đọc giờ Việt Nam dạng "2027-01-10 19:00". Trả về null khi viết sai hoặc ngày không có thật. */
export function readVietnamTime(text: string): number | null {
  if (!/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}$/.test(text)) return null;
  const at = Date.parse(`${text.replace(" ", "T")}:00+07:00`);
  if (Number.isNaN(at)) return null;
  // Date.parse nhận cả ngày 30 tháng 2 rồi tự đẩy sang tháng 3, nên phải so lại.
  return new Date(at + 7 * 3_600_000).toISOString().slice(0, 16).replace("T", " ") === text ? at : null;
}

/** Người chơi ở mọi thế giới. */
export async function countPlayers(db: Db): Promise<number> {
  let total = 0;
  for (const world of [1, ...await branchesIn(db)]) {
    const { count } = await db.withSchema(schemaOf(world)).selectFrom("players").select((eb) => eb.fn.countAll<string>().as("count")).executeTakeFirstOrThrow();
    total += Number(count);
  }
  return total;
}

/** Dựng thế giới phụ ở lần bật đầu: bản đồ riêng, ngày 1 tính từ lúc này, chép cấu hình và chỉ số trận của thế giới 1. Đã dựng rồi thì không đụng tới. */
export async function foundWorld(db: Db): Promise<void> {
  await db.transaction().execute(async (tx) => {
    // Thế giới 1 còn đang chờ giờ mở thì thế giới này cũng chờ cùng giờ.
    const opened_at = sql<Date>`(select greatest(now(), opened_at) from public.lands where id = 0)`;
    const { numInsertedOrUpdatedRows } = await tx.insertInto("lands").values({ ...firstLand(), opened_at }).onConflict((oc) => oc.doNothing()).executeTakeFirst();
    if (!numInsertedOrUpdatedRows) return;
    await sql`insert into server_settings select * from public.server_settings where key <> all(${CALLS})`.execute(tx);
    await sql`insert into tunings (id, admin_name, note, body, at) select id, admin_name, note, body, at from public.tunings order by id desc limit 1`.execute(tx);
  });
}

/**
 * Hẹn giờ mở máy chủ và đưa lịch mùa 1 vào, trừ mục nào quản trị viên đã tự chỉnh. Máy chủ game phải đang tắt.
 * Đã có người chơi thì chỉ làm khi `wipe`, vì dời ngày mở lúc đó sẽ đóng lại những vùng họ đang ở.
 */
export async function openServer(db: Db, opensAt: number, wipe = false): Promise<{ what: string; at: number }[]> {
  return await db.transaction().execute(async (tx) => {
    if (wipe) {
      // Các thế giới mở thêm chỉ có dữ liệu của người chơi, nên bỏ hẳn.
      for (const world of await branchesIn(tx)) await sql`drop schema ${sql.ref(schemaOf(world))} cascade`.execute(tx);
      await sql`truncate ${sql.join(WIPED.map((t) => sql.table(t)))}`.execute(tx);
      // Thiên tai và trùm gọi thử còn ghi trong cấu hình sẽ tới lần nữa, vì sổ các lượt đã qua vừa bị xóa.
      await tx.deleteFrom("server_settings").where("key", "in", CALLS).execute();
    } else if (await countPlayers(tx)) {
      throw new Error("Máy chủ đã có người chơi, không dời ngày mở được nữa.");
    }
    const { numUpdatedRows } = await tx.updateTable("lands").set({ opened_at: new Date(opensAt) }).where("id", "=", 0).executeTakeFirst();
    if (!numUpdatedRows) throw new Error("Máy chủ game chưa chạy lần nào nên chưa có bản đồ. Hãy bật game một lần trước.");
    for (const [key, value] of Object.entries(SEASON_ONE)) {
      await tx.insertInto("server_settings").values({ key, value: JSON.stringify(value), updated_at: new Date() })
        .onConflict((oc) => oc.column("key").doNothing()).execute();
    }
    const read = async <K extends SettingKey>(key: K) =>
      SETTINGS[key].parse((await tx.selectFrom("server_settings").select("value").where("key", "=", key).executeTakeFirstOrThrow()).value) as Setting<K>;
    const on = (day: number) => opensAt + (day - 1) * DAY;
    const rings = await read("ngay_mo_vung");
    return [
      { what: "Mở máy chủ", at: opensAt },
      { what: "Học được quân vùng", at: on((await read("ngay_quan_vung")).ngay) },
      ...RINGS.map((r) => ({ what: `Mở ${RING[r].name}`, at: on(rings[r]) })),
    ];
  });
}
