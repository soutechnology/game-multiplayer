import { readRig } from "./rig.ts";

/** Đọc tệp lính tốn vài trăm mili giây trên điện thoại, nên làm ở luồng riêng để game không khựng. */
self.onmessage = async ({ data: { id, url } }: MessageEvent<{ id: number; url: string }>) => {
  const port = self as unknown as { postMessage(message: unknown, transfer?: Transferable[]): void };
  try {
    const res = await fetch(url);
    if (!res.ok) throw new Error(`${url}: ${res.status}`);
    const rig = readRig(await res.arrayBuffer());
    const { position, normal, uv, joints, weights, part, index, light, poses } = rig;
    port.postMessage({ id, rig }, [position, normal, uv, joints, weights, part, index, light, poses].map(({ buffer }) => buffer as ArrayBuffer));
  } catch (error) {
    port.postMessage({ id, error: String(error) });
  }
};
