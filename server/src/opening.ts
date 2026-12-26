import { RING, RINGS, SEASON_ONE, SETTINGS, type Setting, type SettingKey } from "@game/shared";
import { sql } from "kysely";
import type { Db } from "./db.ts";

const DAY = 86_400_000;

/** Còn nguyên khi xóa dữ liệu chơi thử: bản đồ, quản trị viên và mọi cấu hình đã chỉnh. */
export const KEPT = ["migrations", "lands", "admins", "admin_sessions", "server_settings", "setting_changes", "tunings"];
/** Bị xóa sạch khi mở máy chủ lại từ đầu: mọi thứ do người chơi và thế giới sinh ra. Thêm bảng mới thì phải ghi vào một trong hai danh sách. */
export const WIPED = [
  "accounts", "sessions", "players", "camps", "units", "explored", "reports", "commands", "gifts", "sites", "mines", "ruins", "regions", "wanderers", "disasters",
  "alliances", "alliance_members", "alliance_requests", "alliance_news", "flags", "flag_ruins", "aid", "trades", "convoys", "trade_marks", "sieges", "tributes",
  "chat_lines", "chat_groups", "chat_group_members", "chat_blocks", "chat_reports", "rank_weeks", "rank_winners",
  "penalties", "player_acts", "feedback", "bosses", "boss_rewards", "outposts",
];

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

export async function countPlayers(db: Db): Promise<number> {
  const { count } = await db.selectFrom("players").select((eb) => eb.fn.countAll<string>().as("count")).executeTakeFirstOrThrow();
  return Number(count);
}

/**
 * Hẹn giờ mở máy chủ và đưa lịch mùa 1 vào, trừ mục nào quản trị viên đã tự chỉnh. Máy chủ game phải đang tắt.
 * Đã có người chơi thì chỉ làm khi `wipe`, vì dời ngày mở lúc đó sẽ đóng lại những vùng họ đang ở.
 */
export async function openServer(db: Db, opensAt: number, wipe = false): Promise<{ what: string; at: number }[]> {
  return await db.transaction().execute(async (tx) => {
    if (wipe) {
      await sql`truncate ${sql.join(WIPED.map((t) => sql.table(t)))}`.execute(tx);
      // Thiên tai và trùm gọi thử còn ghi trong cấu hình sẽ tới lần nữa, vì sổ các lượt đã qua vừa bị xóa.
      await tx.deleteFrom("server_settings").where("key", "in", ["goi_thien_tai", "goi_trum"]).execute();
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
