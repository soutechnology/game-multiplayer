import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

const server = process.env.GAME_SERVER ?? "http://localhost:8080";

export default defineConfig({
  plugins: [react()],
  build: { chunkSizeWarningLimit: 1200 },
  server: { host: true, proxy: { "/api": server, "/ws": { target: server, ws: true } } },
});
