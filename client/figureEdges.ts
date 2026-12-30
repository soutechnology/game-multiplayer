/** Giảm độ phủ của viền sáng bị trộn nền trắng. Chỉ xét mép sát vùng
 * trong suốt có màu tối phía trong, giữ nguyên xương, tóc và bọt nước. */
export function edgeAlpha(pixels: Uint8Array, width: number, height: number) {
  const out = Buffer.from(pixels);
  const radius = Math.max(2, Math.round(Math.max(width, height) / 210));
  for (let i = 0; i < pixels.length; i += 4) {
    const a = pixels[i + 3]!;
    if (!a) continue;
    const r = pixels[i]!, g = pixels[i+1]!, b = pixels[i+2]!;
    const low = Math.min(r, g, b);
    const chroma = Math.max(r, g, b) - low;
    if (low < 105 || chroma > 67) continue;
    const x = i / 4 % width, y = Math.floor(i / 4 / width);
    let edge = false, dark = 0, solid = 0;
    for (let v = Math.max(0, y-radius); v <= Math.min(height-1, y+radius); v++) {
      for (let u = Math.max(0, x-radius); u <= Math.min(width-1, x+radius); u++) {
        const j = (v*width+u)*4;
        if (pixels[j+3]! < 16) edge = true;
        if (pixels[j+3]! > 190) {
          solid++;
          if (pixels[j+1]! < 130) dark++;
        }
      }
    }
    if (!edge || dark < 3) continue;
    // Ảnh đã tách nền vẫn có thể còn một lớp trắng bán trong suốt quanh tóc, lông và vũ khí.
    if (a < 235 && low >= 155 && chroma <= 38) {
      out[i + 3] = Math.round(a * (1 - Math.min(1, (low - 130) / 100)));
    }
    if (dark < solid * 0.48) continue;
    const white = Math.min(1, (low - 105) / 100);
    out[i + 3] = Math.min(out[i + 3]!, Math.round(a * (1 - white * (a < 225 ? 1 : 0.9))));
  }
  return out;
}

// WebP của bộ nhân vật lưu màu và độ trong suốt riêng. Thay duy nhất
// khối ALPH để không nén lại phần màu khi xuất ảnh cho game.
function chunk(file: Buffer, tag: string) {
  for (let i = 12; i + 8 <= file.length;) {
    const size = file.readUInt32LE(i + 4);
    const end = i + 8 + size + (size & 1);
    if (file.toString("ascii", i, i + 4) === tag) return file.subarray(i, end);
    i = end;
  }
  return undefined;
}

export async function renderFigure(file: Buffer) {
  const original = chunk(file, "ALPH");
  if (!original) return file;
  const { default: sharp } = await import("sharp");
  const { data, info } = await sharp(file).raw().toBuffer({ resolveWithObject: true });
  const { width, height, channels } = info;
  if (channels !== 4) return file;
  const pixels = edgeAlpha(data, width, height);
  if (pixels.equals(data)) return file;
  const encoded = await sharp(pixels, { raw: { width, height, channels } })
    .webp({ quality: 15, effort: 1, alphaQuality: 100 }).toBuffer();
  const alpha = chunk(encoded, "ALPH");
  if (!alpha) return file;
  const start = original.byteOffset - file.byteOffset;
  const output = Buffer.concat([file.subarray(0, start), alpha, file.subarray(start + original.length)]);
  output.writeUInt32LE(output.length - 8, 4);
  return output;
}

/** Dùng chung một bản cho web và phòng tướng. Không xử lý ảnh trên điện thoại. */
export function figureEdges(): import("vite").Plugin {
  return {
    name: "vien-nhan-vat",
    apply: "build",
    async writeBundle({ dir }) {
      const { readdir, readFile, writeFile } = await import("node:fs/promises");
      const { join } = await import("node:path");
      const root = join(dir!, "web", "nv");
      for (const name of await readdir(root)) {
        if (!name.endsWith(".webp")) continue;
        const path = join(root, name);
        const file = await readFile(path);
        const rendered = await renderFigure(file);
        if (rendered !== file) await writeFile(path, rendered);
      }
    },
  };
}
