/** Tiến trình của một thế giới phụ. Chỉ thế giới 1 bật nó lên, xem worlds.ts. */
import type { AddressInfo, Socket } from "node:net";
import type { FastifyInstance } from "fastify";
import { createApp } from "./app.ts";
import { connect } from "./db.ts";
import { migrate } from "./migrate.ts";
import { foundWorld } from "./opening.ts";
import { acceptSocket, type BranchReady, type ToBranch } from "./worlds.ts";

let app: FastifyInstance | null = null;

async function start({ world, options }: Extract<ToBranch, { t: "start" }>): Promise<void> {
  await migrate(options.databaseUrl, world);
  const db = connect(options.databaseUrl, world);
  await foundWorld(db).finally(() => db.destroy());
  // Cổng chỉ nghe trên chính máy này và chỉ thế giới 1 gọi vào. Bài toán đăng ký đã được kiểm ở đó.
  app = await createApp({ ...options, world, trustProxy: [...options.trustProxy, "loopback"], signupGuard: false });
  await app.listen({ port: 0, host: "127.0.0.1" });
  await app.admin.listen({ port: 0, host: "127.0.0.1" });
  const portOf = (server: FastifyInstance) => (server.server.address() as AddressInfo).port;
  process.send!({ t: "ready", port: portOf(app), adminPort: portOf(app.admin) } satisfies BranchReady);
}

async function stop(): Promise<void> {
  // Đang bật dở thì chưa có gì để ghi.
  await app?.close();
  process.exit(0);
}

process.on("message", (message: ToBranch, socket?: Socket) => {
  if (message.t === "start") start(message).catch((error) => { console.error(error); process.exit(1); });
  else if (message.t === "stop") void stop();
  else if (socket && app) acceptSocket(app, socket, message);
  else socket?.destroy();
});
// Thế giới 1 mất thì dừng theo, để lần bật sau không gặp thế giới này còn chạy.
process.on("disconnect", () => void stop());
// Bấm Ctrl+C thì cả nhóm tiến trình cùng nhận tín hiệu. Thế giới 1 sẽ bảo dừng.
for (const signal of ["SIGINT", "SIGTERM"] as const) process.on(signal, () => {});
