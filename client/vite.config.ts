import { readdirSync, readFileSync } from "node:fs";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

const server = process.env.GAME_SERVER ?? "http://localhost:8080";
/** Quân đã có gói hình khối. Thêm gói vào assets/quan_khoi là game tự dùng, không phải sửa mã. */
const modelled = readdirSync(new URL("../assets/quan_khoi", import.meta.url))
  .filter((f) => f.endsWith("@2x.json")).map((f) => f.replace("@2x.json", ""));

/** Biểu tượng đã có bản khối, tự nhận theo tệp trong assets/bieu_tuong. */
const icons = readdirSync(new URL("../assets/bieu_tuong", import.meta.url)).filter((f) => f.endsWith(".webp")).map((f) => f.slice(0, -5));

/** Số bản hiện trong game để biết đang chơi bản nào. Tăng ở package.json gốc mỗi lần đưa bản mới cho người chơi. */
const { version } = JSON.parse(readFileSync(new URL("../package.json", import.meta.url), "utf8")) as { version: string };

export default defineConfig({
  plugins: [react()],
  // Bộ hình dùng chung một chỗ ở thư mục gốc. Mã đóng gói nằm ở /app để không lẫn với hình.
  publicDir: "../assets",
  define: { __VERSION__: JSON.stringify(version), __MODELLED__: JSON.stringify(modelled), __ICONS__: JSON.stringify(icons) },
  build: { chunkSizeWarningLimit: 1200, assetsDir: "app" },
  server: { host: true, proxy: { "/api": server, "/ws": { target: server, ws: true } } },
});
