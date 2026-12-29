import type { FerryTransfer } from "@game/shared";

/** Lính hiện ở đầu nhịp lên thuyền và khuất ở cuối. Xuống bến thì làm ngược lại. */
export function ferryTransferFrame(transfer: FerryTransfer, fraction: number) {
  const t = Math.min(1, Math.max(0, fraction));
  const step = t * t * (3 - 2 * t);
  const { from, to } = transfer;
  const alpha = transfer.kind === "board" ? Math.min(1, (1 - t) / .38) : Math.min(1, t / .38);
  return {
    x: from.x + (to.x - from.x) * step,
    y: from.y + (to.y - from.y) * step,
    alpha,
    scale: .74 + .26 * alpha,
  };
}
