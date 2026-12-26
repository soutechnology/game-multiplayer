/**
 * Hẹn ngày mở máy chủ, giờ Việt Nam. Máy chủ game phải đang tắt. Người vận hành gọi qua `bash may-chu.sh mo-cua`.
 *   node src/hen-ngay-mo.ts "2027-01-10 19:00"              chỉ chạy khi chưa có người chơi nào
 *   node src/hen-ngay-mo.ts "2027-01-10 19:00" --xoa-sach   xóa mọi tài khoản và trại chơi thử trước
 *   node src/hen-ngay-mo.ts "2027-01-10 19:00" --xem-truoc  chỉ kiểm tra giờ và in số người chơi đang có, game vẫn chạy
 */
import { config } from "./config.ts";
import { connect } from "./db.ts";
import { migrate } from "./migrate.ts";
import { countPlayers, openServer, readVietnamTime, vietnamTime } from "./opening.ts";
import { holdWorldLock } from "./worldLock.ts";

const [when = "", flag] = process.argv.slice(2);
const db = connect(config.databaseUrl);
try {
  const at = readVietnamTime(when);
  if (at === null) throw new Error('Ngày giờ phải viết dạng "2027-01-10 19:00", theo giờ Việt Nam.');
  if (at < Date.now()) throw new Error("Ngày mở phải ở phía trước.");
  if (flag === "--xem-truoc") {
    console.log(await countPlayers(db));
  } else {
    // Giữ khóa thế giới để chắc chắn game không chạy: nó giữ mọi thứ trong bộ nhớ và sẽ ghi đè lại.
    const lock = await holdWorldLock(config.databaseUrl);
    try {
      await migrate(config.databaseUrl);
      for (const line of await openServer(db, at, flag === "--xoa-sach")) console.log(`  ${vietnamTime(line.at)}  ${line.what}`);
    } finally {
      await lock.release();
    }
  }
} catch (error) {
  console.error((error as Error).message);
  process.exitCode = 1;
} finally {
  await db.destroy();
}
