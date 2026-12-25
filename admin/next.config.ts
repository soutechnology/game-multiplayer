import { fileURLToPath } from "node:url";
import type { NextConfig } from "next";

const root = fileURLToPath(new URL("..", import.meta.url));

export default {
  // Ảnh Docker chỉ chép phần mã thật sự dùng tới.
  ...(process.env.ADMIN_STANDALONE && { output: "standalone" as const }),
  // Trang dùng chung luật và bộ hình với game, đều nằm ngoài thư mục này.
  outputFileTracingRoot: root,
  turbopack: { root },
  transpilePackages: ["@game/shared"],
  poweredByHeader: false,
  // Kiểu được kiểm tra bằng `npm run typecheck` cùng cả kho.
  typescript: { ignoreBuildErrors: true },
  headers: async () => [{
    source: "/:path*",
    headers: [
      { key: "x-frame-options", value: "DENY" },
      { key: "content-security-policy", value: "frame-ancestors 'none'; base-uri 'none'; form-action 'self'; object-src 'none'" },
      { key: "referrer-policy", value: "no-referrer" },
      { key: "x-content-type-options", value: "nosniff" },
      { key: "x-robots-tag", value: "noindex, nofollow" },
    ],
  }],
} satisfies NextConfig;
