import { useEffect, useRef } from "react";
import { reducedMotion } from "./gl.ts";
import { startMotion } from "./keyArtMotion.ts";

/** Tranh bìa: hai tướng gườm nhau hai bên, hai tướng giành Ngọc Triều trên bệ đá. `still`: phim mở màn đang che nên chưa cần cử động. Cách vẽ ở art/HUONG-DAN-DEM.md. */
export function KeyArt({ charge, still = false }: { charge: boolean; still?: boolean }) {
  const image = useRef<HTMLImageElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  useEffect(() => (still || reducedMotion() ? undefined : startMotion(canvas.current!, image.current!)), [still]);
  return (
    <div className={`key-art ${charge ? "charge" : ""}`} aria-hidden="true">
      <picture>
        <source media="(min-aspect-ratio: 19/10)" srcSet="/web/bia_ngang.webp" />
        <source media="(max-aspect-ratio: 1/1)" srcSet="/web/bia_doc.webp" />
        <img ref={image} src="/web/bia_chinh.webp" alt="" width={2560} height={1440} fetchPriority="high" />
      </picture>
      <canvas ref={canvas} />
    </div>
  );
}
