"use client";

import { useTransition } from "react";
import type { WorldRow } from "@game/shared";
import { chooseWorld } from "./actions.ts";

/** Mỗi thế giới có người chơi, báo cáo và cấu hình riêng, nên luôn thấy mình đang xem thế giới nào. */
export function WorldPicker({ worlds, chosen }: { worlds: readonly WorldRow[]; chosen: number }) {
  const [pending, start] = useTransition();
  return (
    <div className="worlds">
      <label htmlFor="the-gioi">Đang xem</label>
      <select id="the-gioi" value={chosen} disabled={pending} onChange={(e) => { const world = Number(e.target.value); start(() => chooseWorld(world)); }}>
        {worlds.map((w) => <option key={w.world} value={w.world}>Thế giới {w.world}{!w.up ? " (đang ngừng)" : w.waiting ? ` (${w.waiting} việc chờ)` : ""}</option>)}
      </select>
    </div>
  );
}
