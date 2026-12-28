import { createApp } from "./app.ts";
import { config } from "./config.ts";
import { migrate } from "./migrate.ts";

await migrate(config.databaseUrl);
const app = await createApp({ databaseUrl: config.databaseUrl, appOrigins: config.appOrigins, pace: config.pace, maxWorlds: config.maxWorlds, signupGuard: config.signupGuard, supportUrl: config.supportUrl, phonePlay: config.phonePlay, trustProxy: config.trustProxy, gateKey: config.gateKey, adminPassword: config.adminPassword, adminApiKey: config.adminApiKey, logger: true });
await app.listen({ port: config.port, host: "0.0.0.0" });
await app.admin.listen({ port: config.adminPort, host: config.adminHost });

for (const signal of ["SIGINT", "SIGTERM"] as const) {
  process.once(signal, () => void app.close().then(() => process.exit(0)));
}
