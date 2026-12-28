import type { Army } from "@game/shared";

/** Từ mức này trở lên thì coi là sắp đầy, thanh đổi màu. */
export const NEARLY_FULL = 0.8;

/** Chuyến thu thập đã đầy tới đâu, từ 0 đến 1. null khi đạo không đang thu thập tại bãi. */
export function gathered({ task }: Army, now: number): number | null {
  if (task.kind !== "gather" || task.since === null || task.until === null) return null;
  return Math.max(0, Math.min(1, (now - task.since) / Math.max(1, task.until - task.since)));
}
