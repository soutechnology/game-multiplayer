const list = (text = "") => text.split(",").map((s) => s.trim()).filter(Boolean);

export const config = {
  databaseUrl: process.env.DATABASE_URL ?? "postgres://game:game@localhost:5432/game",
  port: Number(process.env.PORT ?? 8080),
  /** Cổng cho trang quản trị gọi vào. Mặc định chỉ nghe trên chính máy này, đừng bao giờ mở ra internet. */
  adminPort: Number(process.env.ADMIN_PORT ?? 8090),
  adminHost: process.env.ADMIN_HOST ?? "127.0.0.1",
  /** Chơi thử nhanh: 20 nghĩa là xây, luyện, thu thập nhanh gấp 20 lần, đi đường nhanh tối đa 2 lần. Để 1 khi chạy thật. */
  pace: Math.max(1, Number(process.env.GAME_PACE ?? 1) || 1),
  appOrigins: list(process.env.APP_ORIGINS),
  /** Máy đứng trước được tin khi nó nói người chơi ở địa chỉ nào, ví dụ `loopback,uniquelocal`. Bỏ trống khi người chơi nối thẳng vào đây. */
  trustProxy: list(process.env.TRUST_PROXY),
};
