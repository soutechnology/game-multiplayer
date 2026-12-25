export const config = {
  databaseUrl: process.env.DATABASE_URL ?? "postgres://game:game@localhost:5432/game",
  port: Number(process.env.PORT ?? 8080),
  /** Chơi thử nhanh: 20 nghĩa là xây, luyện, thu thập nhanh gấp 20 lần, đi đường nhanh tối đa 2 lần. Để 1 khi chạy thật. */
  pace: Math.max(1, Number(process.env.GAME_PACE ?? 1) || 1),
  appOrigins: (process.env.APP_ORIGINS ?? "").split(",").map((s) => s.trim()).filter(Boolean),
};
