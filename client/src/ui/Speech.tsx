import { useLayoutEffect, useRef } from "react";
import type { Line } from "../fx/lines.ts";
import type { MapView } from "../game/MapView.ts";
import { placeBubble } from "./bubble.ts";

/** Lời tướng hoặc trùm vừa nói, nổi trên đầu người nói và đi theo họ. Người nói khuất khỏi bản đồ thì ẩn. Chỉ để đọc, bấm xuyên qua được. */
export const Speech = ({ map, line, foe = false }: { map: MapView | null; line: Line; foe?: boolean }) => {
  const box = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const who = line.code.split(".")[0]!;
    let frame = 0;
    const follow = () => {
      frame = requestAnimationFrame(follow);
      const bubble = box.current!;
      const head = map?.headOf(who);
      bubble.style.visibility = head ? "visible" : "hidden";
      if (!head) return;
      const { left, top, tail } = placeBubble(head, { width: bubble.offsetWidth, height: bubble.offsetHeight + 8 }, innerWidth);
      bubble.style.transform = `translate(${left}px, ${top}px)`;
      bubble.style.setProperty("--duoi", `${tail}px`);
    };
    follow();
    return () => cancelAnimationFrame(frame);
  }, [map, line]);
  return (
    <div key={line.code} ref={box} className={`loi-dau ${foe ? "foe" : ""}`} role="status">
      <b>{line.name}</b>{line.text}
    </div>
  );
};
