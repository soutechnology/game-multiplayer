import { readdirSync } from "node:fs";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

const server = process.env.GAME_SERVER ?? "http://localhost:8080";
/** Quân đã có gói hình khối. Thêm gói vào assets/quan_khoi là game tự dùng, không phải sửa mã. */
const modelled = readdirSync(new URL("../assets/quan_khoi", import.meta.url))
  .filter((f) => f.endsWith("@2x.json") && !f.includes("_mau@")).map((f) => f.replace("@2x.json", ""));

export default defineConfig({
  plugins: [react()],
  // Bộ hình dùng chung một chỗ ở thư mục gốc. Mã đóng gói nằm ở /app để không lẫn với hình.
  publicDir: "../assets",
  define: { __MODELLED__: JSON.stringify(modelled) },
  build: { chunkSizeWarningLimit: 1200, assetsDir: "app" },
  server: { host: true, proxy: { "/api": server, "/ws": { target: server, ws: true } } },
});
