import { useEffect, useRef } from "react";
import type { Faction } from "@game/shared";
import { animate, drawnByCpu, reducedMotion } from "./gl.ts";
import { Motes } from "./motes.ts";

/** Riêng lớp hạt bay, đặt trên một cảnh đã có sẵn. */
export function Air({ faction }: { faction: Faction }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    if (reducedMotion() || drawnByCpu()) return;
    const motes = new Motes(canvas.current!);
    motes.become(faction);
    let before = performance.now();
    return animate(canvas.current!, () => {
      const now = performance.now();
      motes.draw(Math.min(0.1, (now - before) / 1000), 0);
      before = now;
    }, (w, h) => motes.resize(w, h));
  }, [faction]);
  return <canvas ref={canvas} className="air" aria-hidden="true" />;
}
