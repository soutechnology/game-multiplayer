import { useEffect, useRef, useState } from "react";
import { BARRIER, FLAG, PASS, REGION, REGIONS, cssColor, regionCenter, type Ground } from "@game/shared";
import { SECTOR, WORLD_RADIUS, isRegionOpen, outline } from "../game/regions.ts";
import { parseTile, toPixel, toTile } from "../game/worldMap.ts";
import type { GameClient } from "../net.ts";
import { Sheet } from "./common.tsx";

/** Cạnh khung vẽ, tính bằng điểm ảnh thật. Trình duyệt co nó theo màn hình. */
const SIZE = 1440;
const LAND: Record<Ground, string> = {
  rung: "#3b6b3c", doi_nui: "#77756b", ven_nuoc: "#4a7d78", dong_co: "#6f8f43", cat: "#b3944f", dam_bun: "#5c5a41", san_ho: "#8d5f62", ron: "#3f5266",
};
const MARKS = [
  ["#ffffff", "Trại mình"], ["#ffe27a", "Quân mình"], ["#8fe3ff", "Doanh trại, bến"], ["#ff5a4a", "Vực Độc, trùm"], ["#f0b64a", "Cửa ải"],
] as const;

/** Bản đồ toàn thế giới: các vùng, vực, cửa ải và chỗ của mình. Bấm vào đâu hoặc gõ tọa độ thì bản đồ lớn tới đó. */
export function WorldMap({ client, onGo, onClose }: { client: GameClient; onGo: (x: number, y: number) => void; onClose: () => void }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [x, setX] = useState("");
  const [y, setY] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    const draw = () => {
      const g = canvas.current?.getContext("2d");
      const { player, ally, units, outposts, flags, passes, docks, bosses, rings } = client.getSnapshot();
      if (!g || !player) return;
      const now = client.now();
      const at = (x: number, y: number) => toPixel(x, y, SIZE);
      const unit = SIZE / 720;
      const long = (tiles: number) => at(tiles, 0)[0] - SIZE / 2;
      g.fillStyle = "#1c3f5c";
      g.fillRect(0, 0, SIZE, SIZE);
      for (const region of REGIONS) {
        g.beginPath();
        for (const [x, y] of outline(SECTOR[region], 48)) g.lineTo(...at(x, y));
        g.closePath();
        g.fillStyle = LAND[REGION[region].land];
        g.fill();
        if (!isRegionOpen(region, rings, now)) { g.fillStyle = "#0c2036a8"; g.fill(); }
        g.strokeStyle = "#e6eefc59";
        g.lineWidth = 1.5 * unit;
        g.stroke();
      }
      const circle = (x: number, y: number, radius: number) => {
        g.beginPath();
        g.arc(...at(x, y), radius, 0, 2 * Math.PI);
      };
      // Vực chỉ có khi máy chủ bật cửa ải.
      if (passes.length) {
        g.strokeStyle = "#c2321f";
        g.lineWidth = Math.max(2 * unit, long(BARRIER.half * 2));
        for (const radius of Object.values(PASS.radius)) { circle(0, 0, long(radius)); g.stroke(); }
      }
      for (const flag of flags.values()) {
        // Không đánh dấu liên minh khác.
        if (flag.ally.id !== ally?.id || (flag.state !== "live" && flag.state !== "burning")) continue;
        g.fillStyle = `${cssColor(flag.ally.color)}99`;
        circle(flag.x, flag.y, long(FLAG.radius));
        g.fill();
      }
      const dot = (x: number, y: number, size: number, colour: string) => {
        g.fillStyle = colour;
        g.strokeStyle = "#10141f";
        g.lineWidth = 2 * unit;
        circle(x, y, size * unit);
        g.fill();
        g.stroke();
      };
      for (const pass of passes) dot(pass.x, pass.y, 5, "#f0b64a");
      for (const dock of docks) dot(dock.x, dock.y, 4, "#8fe3ff");
      for (const post of outposts) dot(post.x, post.y, 4.5, "#8fe3ff");
      for (const boss of bosses.list) for (const [x, y] of boss.spots) dot(x, y, 7, "#ff5a4a");
      for (const one of units) { const p = client.unitPosition(one); dot(p.x, p.y, 4, "#ffe27a"); }

      g.textAlign = "center";
      g.textBaseline = "middle";
      g.lineJoin = "round";
      // Chữ to hơn trên khung nhỏ, để điện thoại vẫn đọc được.
      const shown = canvas.current!.clientWidth || 720;
      const size = Math.max(14 * unit, (10 * SIZE) / shown);
      g.font = `800 ${size}px Nunito, sans-serif`;
      g.lineWidth = size / 3.5;
      for (const region of REGIONS) {
        const [x, y] = at(...regionCenter(region));
        const words = REGION[region].name.split(" ");
        const cut = Math.ceil(words.length / 2);
        const lines = [words.slice(0, cut).join(" "), words.slice(cut).join(" ")].filter(Boolean);
        lines.forEach((line, i) => {
          const row = y + (i - (lines.length - 1) / 2) * size * 1.05;
          g.strokeStyle = "#101a2bd9";
          g.strokeText(line, x, row);
          g.fillStyle = "#fff6dd";
          g.fillText(line, x, row);
        });
      }
      // Trại mình vẽ sau cùng để tên vùng không che.
      dot(player.camp.x, player.camp.y, 8, "#ffffff");
    };
    draw();
    const timer = setInterval(draw, 1000);
    return () => clearInterval(timer);
  }, [client]);

  return (
    <Sheet title="Bản đồ thế giới" onClose={onClose} wide>
      <form
        className="world-go"
        onSubmit={(e) => {
          e.preventDefault();
          const tile = parseTile(x, y);
          if ("error" in tile) setError(tile.error);
          else onGo(tile.x, tile.y);
        }}
      >
        {/* Không dùng bàn phím số: trên iPhone nó không có dấu trừ. */}
        <label>X<input value={x} onChange={(e) => { setX(e.target.value); setError(""); }} autoComplete="off" enterKeyHint="go" /></label>
        <label>Y<input value={y} onChange={(e) => { setY(e.target.value); setError(""); }} autoComplete="off" enterKeyHint="go" /></label>
        <button className="primary">Bay tới</button>
      </form>
      {error && <p className="warn" role="alert">{error}</p>}
      <canvas
        ref={canvas} className="world-map" width={SIZE} height={SIZE} role="img" aria-label="Bản đồ toàn thế giới, bấm vào chỗ muốn tới"
        onClick={(e) => {
          const box = e.currentTarget.getBoundingClientRect();
          const [x, y] = toTile(((e.clientX - box.left) / box.width) * SIZE, ((e.clientY - box.top) / box.height) * SIZE, SIZE);
          if (Math.hypot(x, y) <= WORLD_RADIUS) onGo(x, y);
        }}
      />
      <ul className="world-marks">{MARKS.map(([colour, name]) => <li key={name}><i style={{ background: colour }} />{name}</li>)}</ul>
      <p>Bấm vào một chỗ hoặc nhập tọa độ để bản đồ lớn tới đó.</p>
    </Sheet>
  );
}
