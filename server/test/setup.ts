import { vi } from "vitest";
import type { Land } from "../src/terrain.ts";

/**
 * Dựng bản đồ mất gần một giây và kết quả chỉ phụ thuộc vào `lands`, mà mỗi bài kiểm thử bật lại máy chủ vài lần trên cùng một bản đồ.
 * Nhớ bản đồ vừa dựng rồi đưa ra bản chép riêng, nên máy chủ này làm ngập vành nào cũng không lan sang máy chủ sau.
 * Tệp nào cần dựng thật mọi lần thì gọi vi.unmock("../src/terrain.ts").
 */
vi.mock(import("../src/terrain.ts"), async (original) => {
  const real = await original();
  let kept: { key: string; terrain: object } | undefined;
  const copy = (terrain: object) => Object.assign(Object.create(real.Terrain.prototype), structuredClone({ ...terrain, sway: undefined }), { sway: (terrain as { sway: unknown }).sway });
  function Terrain(lands: readonly Land[]) {
    const key = JSON.stringify(lands);
    if (kept?.key !== key) kept = { key, terrain: new real.Terrain(lands) };
    return copy(kept.terrain);
  }
  return { ...real, Terrain: Terrain as unknown as typeof real.Terrain };
});
