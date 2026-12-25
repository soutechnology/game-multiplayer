export const config = {
  databaseUrl: process.env.DATABASE_URL ?? "postgres://game:game@localhost:5432/game",
  port: Number(process.env.PORT ?? 8080),
  appOrigins: (process.env.APP_ORIGINS ?? "").split(",").map((s) => s.trim()).filter(Boolean),
};
