import { availableParallelism } from "node:os";

const list = (text = "") => text.split(",").map((s) => s.trim()).filter(Boolean);

export const config = {
  databaseUrl: process.env.DATABASE_URL ?? "postgres://game:game@localhost:5432/game",
  port: Number(process.env.PORT ?? 8080),
  /** Cổng cho trang quản trị gọi vào. Mặc định chỉ nghe trên chính máy này, đừng bao giờ mở ra internet. */
  adminPort: Number(process.env.ADMIN_PORT ?? 8090),
  adminHost: process.env.ADMIN_HOST ?? "127.0.0.1",
  /** Đặt thì trang quản trị đăng nhập chỉ bằng mật khẩu này. */
  adminPassword: process.env.ADMIN_PASSWORD || null,
  /** Khóa trang quản trị đặt ở nơi khác (Vercel) phải kèm. Bỏ trống thì cổng quản trị không mở ra internet. */
  adminApiKey: process.env.ADMIN_API_KEY || null,
  /** Chơi thử nhanh: 20 nghĩa là xây, luyện, thu thập nhanh gấp 20 lần, đi đường nhanh tối đa 2 lần. Để 1 khi chạy thật. */
  pace: Math.max(1, Number(process.env.GAME_PACE ?? 1) || 1),
  /** Thế giới đang chơi đầy thì tự mở thế giới kế tiếp, tối đa từng này. Mỗi thế giới dùng riêng một nhân CPU. */
  maxWorlds: Math.max(1, Math.floor(Number(process.env.MAX_WORLDS)) || Math.max(2, availableParallelism())),
  appOrigins: list(process.env.APP_ORIGINS),
  /** Máy đứng trước được tin khi nó nói người chơi ở địa chỉ nào, ví dụ `loopback,uniquelocal`. Bỏ trống khi người chơi nối thẳng vào đây. */
  trustProxy: list(process.env.TRUST_PROXY),
  /** Khóa bí mật giữa máy đứng trước và máy chủ này. Bỏ trống thì không kiểm, dùng khi chơi thử trên máy mình. */
  gateKey: gateKey(process.env.GATE_KEY),
  /** Đặt off khi thử tải bằng máy. Chạy thật thì để nguyên. */
  signupGuard: process.env.SIGNUP_GUARD !== "off",
  /** Đặt app thì app điện thoại vào chơi được. Bỏ trống thì điện thoại chỉ thấy lời báo sẽ mở sau. */
  phonePlay: process.env.PHONE_PLAY === "app",
  /** Trang hoặc nhóm chat của ban quản trị, hiện cho người quên cả mật khẩu lẫn mã khôi phục. */
  supportUrl: supportUrl(process.env.SUPPORT_URL),
};

function gateKey(given: string | undefined): string | null {
  if (!given) return null;
  if (given.length < 32) throw new Error("GATE_KEY phải dài ít nhất 32 ký tự.");
  return given;
}

function supportUrl(given: string | undefined): string | null {
  if (!given) return null;
  if (!/^https?:$/.test(URL.parse(given)?.protocol ?? "")) throw new Error("SUPPORT_URL phải là một địa chỉ web đầy đủ, bắt đầu bằng https://");
  return given;
}
