/**
 * Tra sổ của cải và dấu hiệu gian lận, in ra JSON để người hoặc AI đọc. Chỉ đọc, không sửa được gì.
 *   npm run tra-cuu -- bat-thuong               các dấu hiệu đang chờ xem
 *   npm run tra-cuu -- nguoi "<tên>" [số ngày]  toàn bộ hồ sơ của một người
 *   npm run tra-cuu -- thong-ke [số ngày]       của cải cả máy chủ
 *   npm run tra-cuu -- can-bang [số ngày]       quân, tướng, phe nào quá mạnh hay quá yếu, tính từ sổ trận
 *   npm run tra-cuu -- sql "<câu select>"       hỏi thẳng, các bảng giải thích trong docs/so-cua-cai.md
 * Thêm --the-gioi=2 ở cuối để tra thế giới khác.
 */
import { sql } from "kysely";
import { battleVerdict } from "@game/shared";
import { battleStats } from "./battleStats.ts";
import { config } from "./config.ts";
import { connect } from "./db.ts";
import { economy, fullStory, readableEconomy, readableSuspicion, suspicions } from "./ledgerRead.ts";

const args = process.argv.slice(2).filter((a) => !a.startsWith("--the-gioi="));
const world = Number(process.argv.find((a) => a.startsWith("--the-gioi="))?.split("=")[1] ?? 1);
const [what = "", ask = "", more] = args;
const db = connect(config.databaseUrl, world);

async function answer(): Promise<unknown> {
  switch (what) {
    case "bat-thuong": return (await suspicions(db)).rows.map(readableSuspicion);
    case "nguoi": {
      const found = await db.selectFrom("accounts").select("id").where(sql`lower(name)`, "=", ask.toLowerCase()).executeTakeFirst();
      if (!found) throw new Error(`Không có ai tên "${ask}".`);
      return fullStory(db, found.id, more ? Date.now() - Number(more) * 86_400_000 : undefined);
    }
    case "thong-ke": return readableEconomy(await economy(db, Math.min(120, Math.max(1, Number(ask) || 7))));
    case "can-bang": {
      const { total, rows } = await battleStats(db, "nguoi", Math.min(100, Math.max(1, Number(ask) || 30)));
      return { so_tran: total, ket_qua: rows.map((r) => ({ ...r, danh_gia: battleVerdict(r) })) };
    }
    case "sql": return db.transaction().setAccessMode("read only").execute(async (tx) => {
      await sql`set local statement_timeout = '30s'`.execute(tx);
      return (await sql.raw(ask).execute(tx)).rows;
    });
    default: throw new Error('Dùng: npm run tra-cuu -- bat-thuong | nguoi "<tên>" [số ngày] | thong-ke [số ngày] | can-bang [số ngày] | sql "<câu select>"');
  }
}

try {
  console.log(JSON.stringify(await answer(), null, 2));
} catch (error) {
  console.error((error as Error).message);
  process.exitCode = 1;
} finally {
  await db.destroy();
}
