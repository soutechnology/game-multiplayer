/**
 * Tạo hoặc cấp lại tài khoản quản trị. Chạy trên chính máy chủ, vì chỉ người có quyền vào máy chủ mới được làm việc này.
 *   node src/tao-quan-tri.ts <tên>             tạo mới, hoặc cấp lại mật khẩu và khóa xác thực cho tên đã có
 *   node src/tao-quan-tri.ts --neu-chua-co     chỉ tạo tài khoản "admin" khi chưa có quản trị viên nào
 */
import { renderUnicodeCompact } from "uqr";
import { issueAdmin } from "./adminAuth.ts";
import { config } from "./config.ts";
import { connect } from "./db.ts";
import { migrate } from "./migrate.ts";

const [argument = "admin"] = process.argv.slice(2);
const onlyFirst = argument === "--neu-chua-co";
const wanted = onlyFirst ? "admin" : argument.trim();
if (!wanted || wanted.length > 40 || wanted.startsWith("-")) {
  console.error("Tên quản trị viên dài từ 1 đến 40 ký tự và không bắt đầu bằng dấu gạch.");
  process.exit(1);
}

/** Hai hàng ô gộp vào một dòng chữ để vừa cửa sổ Terminal 80 cột. Tự đặt màu, nên nền Terminal sáng hay tối đều quét được. */
const qr = (text: string) => renderUnicodeCompact(text, { border: 2 }).split("\n").map((line) => `\x1b[97;40m${line}\x1b[0m`).join("\n");

await migrate(config.databaseUrl);
const db = connect(config.databaseUrl);
try {
  const names = (await db.selectFrom("admins").select("name").orderBy("created_at").execute()).map((a) => a.name);
  if (onlyFirst && names.length) {
    console.log(`Đăng nhập bằng tài khoản quản trị đã tạo: ${names.join(", ")}.`);
  } else {
    const { name, password, key, uri } = await issueAdmin(db, wanted);
    console.log(`
Tài khoản quản trị (chỉ hiện một lần, hãy lưu lại ngay):
  Tên:       ${name}
  Mật khẩu:  ${password}

Mở Google Authenticator hoặc ứng dụng tương tự trên điện thoại, quét mã này:

${qr(uri)}
Không quét được thì chọn nhập khóa thiết lập và gõ: ${key.match(/.{1,4}/g)!.join(" ")}
Mỗi lần đăng nhập, gõ mã 6 số đang hiện trong ứng dụng đó.`);
  }
} finally {
  await db.destroy();
}
