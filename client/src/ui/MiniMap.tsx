import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { FLAG, Tile, barrierAt, type FlagView, type OwnUnit, type PlayerInfo, cssColor } from "@game/shared";
import type { MapView } from "../game/MapView.ts";
import { TILE_H, TILE_W } from "../game/ground.ts";
import type { GameClient } from "../net.ts";
import { Icon } from "./common.tsx";
import { WorldMap } from "./WorldMap.tsx";

/** Bề ngang khung nhìn của bản đồ nhỏ, tính bằng ô. */
const SPAN = 220;
const WIDTH = 180;
const HEIGHT = 132;
const LAND: Record<number, string> = {
  [Tile.Water]: "#2c5f86", [Tile.Shore]: "#b9a56f", [Tile.Grass]: "#4f7a45", [Tile.Forest]: "#2f5836", [Tile.Stone]: "#7c7d75",
  [Tile.Sand]: "#c2a262", [Tile.Frontier]: "#806b4e", [Tile.Drained]: "#7d6f55", [Tile.Basin]: "#4d5a5a", [Tile.Mountain]: "#5a5550", [Tile.Bridge]: "#9a7444",
};

/** Bản đồ nhỏ: phần đất đã tải quanh chỗ đang nhìn, trại và quân của mình. Bấm vào là mở bản đồ toàn thế giới. */
export function MiniMap({ client, map, player, units, flags, children }: { children?: React.ReactNode; client: GameClient; map: MapView | null; player: PlayerInfo; units: readonly OwnUnit[]; flags: ReadonlyMap<string, FlagView> }) {
  const [open, setOpen] = useState(() => innerWidth >= 900 && innerHeight > 600);
  const canvas = useRef<HTMLCanvasElement>(null);
  const [world, setWorld] = useState(false);
  const scale = WIDTH / SPAN;
  const squash = TILE_H / TILE_W;
  const data = useRef({ units, flags });
  data.current = { units, flags };

  useEffect(() => {
    if (!open || !map) return;
    const draw = () => {
      const g = canvas.current?.getContext("2d");
      const seen = map.seen;
      if (!g || !seen) return;
      const at = { x: seen.x + seen.width / 2, y: seen.y + seen.height / 2 };
      const toX = (x: number) => (x - at.x) * scale + WIDTH / 2;
      const toY = (y: number) => (y - at.y) * scale * squash + HEIGHT / 2;
      g.fillStyle = "#141c2b";
      g.fillRect(0, 0, WIDTH, HEIGHT);
      // Mỗi ô 2x2 điểm lấy một mẫu: đủ thấy bờ biển và vùng đã mở mà vẫn nhẹ.
      for (let py = 0; py < HEIGHT; py += 2) {
        for (let px = 0; px < WIDTH; px += 2) {
          const [x, y] = [Math.floor(at.x + (px - WIDTH / 2) / scale), Math.floor(at.y + (py - HEIGHT / 2) / (scale * squash))];
          // Vực hiện cả ở chỗ còn mây, để biết đường vào trong bị chắn ở đâu.
          const chasm = client.getSnapshot().passes.length ? barrierAt(x, y) : null;
          const tile = client.tile(x, y);
          if (tile === undefined && !(chasm && !chasm.gate)) continue;
          g.fillStyle = chasm && !chasm.gate ? "#a5301f" : LAND[tile!] ?? "#4f7a45";
          g.fillRect(px, py, 2, 2);
        }
      }
      const dot = (x: number, y: number, size: number, colour: string) => {
        g.fillStyle = colour;
        g.strokeStyle = "#10141f";
        g.beginPath();
        g.arc(toX(x), toY(y), size, 0, 7);
        g.fill();
        g.stroke();
      };
      // Không đánh dấu liên minh khác, để khỏi bị lần theo mà săn. Vẽ cột cắm sau trước để cột cắm trước đè lên.
      const own = client.getSnapshot().ally?.id;
      const flags = [...data.current.flags.values()].filter((f) => f.ally.id === own);
      for (const flag of flags.filter((f) => f.state === "live" || f.state === "burning").sort((a, b) => b.since - a.since)) {
        g.fillStyle = `${cssColor(flag.ally.color)}99`;
        g.beginPath();
        g.ellipse(toX(flag.x), toY(flag.y), FLAG.radius * scale, FLAG.radius * scale * squash, 0, 0, 7);
        g.fill();
      }
      for (const flag of flags) dot(flag.x, flag.y, 2.5, cssColor(flag.ally.color));
      for (const unit of data.current.units) { const p = client.unitPosition(unit); dot(p.x, p.y, 2.5, "#ffe27a"); }
      dot(player.camp.x, player.camp.y, 4, "#ffffff");
      g.strokeStyle = "#ffffff";
      g.strokeRect(toX(seen.x), toY(seen.y), seen.width * scale, seen.height * scale * squash);
    };
    draw();
    const timer = setInterval(draw, 500);
    return () => clearInterval(timer);
  }, [open, map, client, player.camp.x, player.camp.y]);

  return (
    <div className="mini">
      <div className="map-tools">
        <button aria-pressed={open} onClick={() => setOpen(!open)} aria-label={open ? "Ẩn bản đồ nhỏ" : "Bản đồ nhỏ"} title={open ? "Ẩn bản đồ nhỏ" : "Bản đồ nhỏ"}><Icon name="ban_do" size={28} /></button>
        {children}
      </div>
      {open && <canvas
        ref={canvas} width={WIDTH} height={HEIGHT} role="button" tabIndex={0} aria-label="Bản đồ nhỏ, bấm để xem toàn thế giới"
        onClick={() => setWorld(true)}
        onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); setWorld(true); } }}
      />}
      {world && createPortal(<WorldMap client={client} onClose={() => setWorld(false)} onGo={(x, y) => { setWorld(false); map?.focus(x, y); }} />, document.body)}
    </div>
  );
}
