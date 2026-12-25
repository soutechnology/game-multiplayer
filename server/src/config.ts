export const config = {
  databaseUrl: process.env.DATABASE_URL ?? "postgres://game:game@localhost:5432/game",
  port: Number(process.env.PORT ?? 8080),
  /** Cổng cho trang quản trị gọi vào. Mặc định chỉ nghe trên chính máy này, đừng bao giờ mở ra internet. */
  adminPort: Number(process.env.ADMIN_PORT ?? 8090),
  adminHost: process.env.ADMIN_HOST ?? "127.0.0.1",
  /** Chơi thử nhanh: 20 nghĩa là xây, luyện, thu thập nhanh gấp 20 lần, đi đường nhanh tối đa 2 lần. Để 1 khi chạy thật. */
  pace: Math.max(1, Number(process.env.GAME_PACE ?? 1) || 1),
  appOrigins: (process.env.APP_ORIGINS ?? "").split(",").map((s) => s.trim()).filter(Boolean),
};
