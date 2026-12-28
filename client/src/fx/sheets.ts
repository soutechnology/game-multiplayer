import { ImageSource, Spritesheet, Texture, type SpritesheetData } from "pixi.js";
import { quality } from "./quality.ts";

export interface Sheet { textures: Record<string, Texture>; animations: Record<string, Texture[]> }
/** Quân lính chiếm nhiều bộ nhớ nhất mà trên màn hình lại nhỏ, nên được thu nhỏ trước. */
const halved = (src: string): boolean => quality.budget.half === "het" || (quality.budget.half === "quan" && src.startsWith("/quan_khoi/"));

interface Entry { holders: number; idleSince: number; loading: Promise<Sheet>; sheet: Spritesheet | null }
export interface Hold { ready: Promise<Sheet>; free: () => void }

/** Kho hình dùng chung. Mỗi gói đếm số người đang dùng, hết người dùng một lúc thì bỏ khỏi cả bộ nhớ lẫn card đồ họa. */
const entries = new Map<string, Entry>();
const images = new Map<string, Promise<Texture>>();
const SWEEP_MS = 3_000;
let sweeping = 0;

async function decode(src: string): Promise<ImageBitmap> {
  const res = await fetch(src);
  if (!res.ok) throw new Error(`Không tải được ${src}: ${res.status}`);
  return createImageBitmap(await res.blob());
}

async function bitmap(src: string, half: boolean): Promise<{ image: ImageBitmap; shrink: number }> {
  const small = half && typeof __SMALL_TEXTURES__ !== "undefined" && __SMALL_TEXTURES__[src];
  if (small) {
    // Khi máy chủ vừa cập nhật, bản nhỏ của phiên cũ có thể không còn.
    const image = await decode(small[0]).catch(() => null);
    if (image) return { image, shrink: image.width / small[1] };
  }
  const full = await decode(src);
  if (!half) return { image: full, shrink: 1 };
  const image = await createImageBitmap(full, { resizeWidth: Math.ceil(full.width / 2), resizeHeight: Math.ceil(full.height / 2), resizeQuality: "medium" });
  const shrink = image.width / full.width;
  full.close();
  return { image, shrink };
}

async function open(src: string, entry: Entry): Promise<Sheet> {
  const res = await fetch(src);
  if (!res.ok) throw new Error(`Không tải được ${src}: ${res.status}`);
  const data = await res.json() as SpritesheetData;
  const { image, shrink } = await bitmap(src.slice(0, src.lastIndexOf("/") + 1) + data.meta.image, halved(src));
  const source = new ImageSource({ resource: image });
  const sheet = new Spritesheet(new Texture({ source }), data);
  // Hình thu nhỏ nhưng tọa độ các khung vẫn tính theo cỡ gốc.
  source.resolution = sheet.resolution * shrink;
  await sheet.parse();
  entry.sheet = sheet;
  return { textures: sheet.textures as Record<string, Texture>, animations: sheet.animations as Record<string, Texture[]> };
}

/** Mượn một gói hình. Dùng xong phải gọi free, sau đó không được vẽ các hình của gói nữa. */
export function holdSheet(src: string): Hold {
  let entry = entries.get(src);
  if (!entry) {
    const fresh: Entry = { holders: 0, idleSince: 0, sheet: null, loading: Promise.resolve(null!) };
    fresh.loading = open(src, fresh);
    fresh.loading.catch(() => { if (entries.get(src) === fresh) entries.delete(src); });
    entries.set(src, fresh);
    entry = fresh;
  }
  const held = entry;
  held.holders++;
  let freed = false;
  return {
    ready: held.loading,
    free: () => {
      if (freed) return;
      freed = true;
      if (--held.holders > 0) return;
      held.idleSince = performance.now();
      sweeping ||= window.setInterval(sweep, SWEEP_MS);
    },
  };
}

/** Bỏ các gói đã lâu không ai mượn. now: true thì bỏ ngay, khi máy báo thiếu bộ nhớ. */
export function sweep(now = false): void {
  const { keepMs } = quality.budget;
  let waiting = 0;
  for (const [src, entry] of entries) {
    if (entry.holders > 0) continue;
    if (!entry.sheet || (now !== true && performance.now() - entry.idleSince < keepMs)) {
      waiting++;
      continue;
    }
    entries.delete(src);
    const image = entry.sheet.textureSource.resource as ImageBitmap;
    entry.sheet.destroy(true);
    image.close();
  }
  if (waiting || !sweeping) return;
  clearInterval(sweeping);
  sweeping = 0;
}

/** Gói hình cần suốt lúc chơi, không bao giờ bỏ. */
const kept = new Map<string, Promise<Sheet>>();
export function keepSheet(src: string): Promise<Sheet> {
  let sheet = kept.get(src);
  if (!sheet) {
    sheet = holdSheet(src).ready;
    sheet.catch(() => kept.delete(src));
    kept.set(src, sheet);
  }
  return sheet;
}

/** Một tấm hình giữ suốt lúc chơi. repeat: lát kín được. */
export function keepImage(src: string, repeat = false): Promise<Texture> {
  let texture = images.get(src);
  if (!texture) {
    texture = bitmap(src, halved(src)).then(({ image, shrink }) => new Texture({
      source: new ImageSource({ resource: image, resolution: shrink, autoGenerateMipmaps: true, scaleMode: "linear", ...(repeat && { addressMode: "repeat" }) }),
    }));
    texture.catch(() => images.delete(src));
    images.set(src, texture);
  }
  return texture;
}
