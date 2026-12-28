import { readdirSync, readFileSync } from "node:fs";
import { createHash } from "node:crypto";
import type { Plugin } from "vite";

/** Chỉ tạo bản nhỏ cho những ảnh mà game đã thu nhỏ sau khi tải. */
export function smallTextures(): Plugin {
  const files = new Map<string, Buffer>();
  return {
    name: "anh-game-nhe",
    apply: "build",
    async config() {
      const { default: sharp } = await import("sharp");
      const variants: Record<string, [string, number]> = {};
      for (const dir of ["quan_khoi", "canh", "nen", "cong_trinh", "hieu_ung", "hinh", "tuong"]) {
        const root = new URL(`../assets/${dir}/`, import.meta.url);
        for (const name of readdirSync(root)) {
          if (!name.endsWith(".webp")) continue;
          const input = readFileSync(new URL(name, root));
          if (input.length < 16384) continue;
          const image = sharp(input);
          const { width, height, pages } = await image.metadata();
          if (pages && pages > 1) continue;
          const small = await image.resize(Math.ceil(width / 2), Math.ceil(height / 2), { fit: "fill" })
            .webp({ quality: 86, alphaQuality: 100, effort: 3 }).toBuffer();
          if (small.length >= input.length) continue;
          const hash = createHash("sha256").update(small).digest("hex").slice(0, 16);
          const path = `app/low/${hash}.webp`;
          files.set(path, small);
          variants[`/${dir}/${name}`] = [`/${path}`, width];
        }
      }
      return { define: { __SMALL_TEXTURES__: JSON.stringify(variants) } };
    },
    generateBundle() {
      for (const [fileName, source] of files) this.emitFile({ type: "asset", fileName, source });
    },
  };
}
