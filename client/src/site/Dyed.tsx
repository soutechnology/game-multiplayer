import { useEffect, useState, type ImgHTMLAttributes } from "react";
import { dye } from "./dye.ts";

/** Hình đã nhuộm, giữ lại để đổi qua đổi lại giữa các phe không phải nhuộm lần nữa. */
const done = new Map<string, Promise<string>>();

function dyed(src: string, color: number): Promise<string> {
  const key = `${color} ${src}`;
  let url = done.get(key);
  if (!url) {
    url = (async () => {
      const image = new Image();
      image.src = src;
      await image.decode();
      const canvas = Object.assign(document.createElement("canvas"), { width: image.naturalWidth, height: image.naturalHeight });
      const ctx = canvas.getContext("2d", { willReadFrequently: true })!;
      ctx.drawImage(image, 0, 0);
      const pixels = ctx.getImageData(0, 0, canvas.width, canvas.height);
      dye(pixels.data, color);
      ctx.putImageData(pixels, 0, 0);
      return canvas.toDataURL("image/webp", 0.9);
    })().catch(() => src); // Máy không nhuộm được thì dùng hình gốc.
    done.set(key, url);
  }
  return url;
}

/** Hình nhân vật mặc áo màu `color`, bỏ trống thì giữ nguyên hình. */
export function Dyed({ src, color, style, ...rest }: Omit<ImgHTMLAttributes<HTMLImageElement>, "color"> & { src: string; color?: number | undefined }) {
  const [ready, setReady] = useState<{ key: string; url: string } | null>(null);
  const key = `${color} ${src}`;
  useEffect(() => {
    if (color === undefined) return;
    let gone = false;
    void dyed(src, color).then((url) => { if (!gone) setReady({ key, url }); });
    return () => { gone = true; };
  }, [src, color, key]);
  // Đang nhuộm hình khác thì ẩn đi, để không lóe màu xanh gốc.
  const url = color === undefined ? src : ready?.key === key ? ready.url : null;
  return <img {...rest} src={url ?? src} style={url ? style : { ...style, visibility: "hidden" }} />;
}
