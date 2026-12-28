import { FACTIONS, type Faction } from "./constants.ts";
import { RINGS, type Ring } from "./war.ts";
import { PASS, passAim } from "./pass.ts";

/**
 * Vực Độc: dải đất chết chắn ngang trước mỗi vành trong. Bộ, thuyền, quân bay và trinh sát đều không qua được,
 * trừ ở cửa của các ải. half: nửa bề rộng dải. door: nửa bề rộng cửa, tính bằng ô dọc theo vòng.
 */
export const BARRIER = { half: 4, door: 5 } as const;

export interface BarrierTile {
  ring: Ring;
  /** Ô nằm trong cửa của ải cụm phe này, null là giữa vực. */
  gate: Faction | null;
  /** Nửa phía ngoài của cửa, tính cả chỗ ải đứng: ai cũng tới được để công ải. */
  outer: boolean;
}

/** Ô này có nằm trên vực không. */
export function barrierAt(x: number, y: number): BarrierTile | null {
  const radius = Math.hypot(x, y);
  const ring = RINGS.find((r) => Math.abs(radius - PASS.radius[r]) <= BARRIER.half);
  if (!ring) return null;
  const gate = FACTIONS.find((faction) => {
    const [gx, gy] = passAim(faction, ring);
    return (x - gx) * (x - gx) + (y - gy) * (y - gy) <= BARRIER.door * BARRIER.door;
  });
  return { ring, gate: gate ?? null, outer: radius >= PASS.radius[ring] - 1 };
}
