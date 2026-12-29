import { readdirSync, readFileSync, rmSync } from "node:fs";
import { join } from "node:path";
import react from "@vitejs/plugin-react";
import { defineConfig, type Plugin } from "vite";
import { smallTextures } from "./smallTextures.ts";
import { figureEdges } from "./figureEdges.ts";

const server = process.env.GAME_SERVER ?? "http://localhost:8080";
/** Quân đã có gói hình khối. Thêm gói vào assets/quan_khoi là game tự dùng, không phải sửa mã. */
const modelled = readdirSync(new URL("../assets/quan_khoi", import.meta.url))
  .filter((f) => f.endsWith("@2x.json")).map((f) => f.replace("@2x.json", ""));

/** Quân đã có mô hình 3D có xương, tự nhận theo tệp trong assets/quan_3d. */
const rigged = readdirSync(new URL("../assets/quan_3d", import.meta.url)).filter((f) => f.endsWith(".glb")).map((f) => f.slice(0, -4));

/** Biểu tượng đã có bản khối, tự nhận theo tệp trong assets/bieu_tuong. */
const icons = readdirSync(new URL("../assets/bieu_tuong", import.meta.url)).filter((f) => f.endsWith(".webp")).map((f) => f.slice(0, -5));

/** Hình vẽ phẳng đã có trong assets/hinh. */
const pictures = readdirSync(new URL("../assets/hinh", import.meta.url)).filter((f) => f.endsWith(".webp")).map((f) => f.slice(0, -5));

/** Số bản hiện trong game để biết đang chơi bản nào. Tăng ở package.json gốc mỗi lần đưa bản mới cho người chơi. */
const { version } = JSON.parse(readFileSync(new URL("../package.json", import.meta.url), "utf8")) as { version: string };

/** assets/goc là file gốc để sửa hình, không phải thứ người chơi cần tải. */
const leaveOutSources: Plugin = {
  name: "bo-file-goc", apply: "build",
  writeBundle({ dir }) { rmSync(join(dir!, "goc"), { recursive: true, force: true }); },
};

export default defineConfig({
  plugins: [react(), leaveOutSources, smallTextures(), figureEdges()],
  // Bộ hình dùng chung một chỗ ở thư mục gốc. Mã đóng gói nằm ở /app để không lẫn với hình.
  publicDir: "../assets",
  define: { __VERSION__: JSON.stringify(version), __MODELLED__: JSON.stringify(modelled), __RIGGED__: JSON.stringify(rigged), __ICONS__: JSON.stringify(icons), __PICTURES__: JSON.stringify(pictures) },
  build: { chunkSizeWarningLimit: 1200, assetsDir: "app" },
  server: { host: true, proxy: { "/api": server, "/ws": { target: server, ws: true } } },
});
