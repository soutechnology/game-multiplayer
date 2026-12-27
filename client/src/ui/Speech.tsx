import type { Line } from "../fx/lines.ts";

/** Lời tướng hoặc trùm vừa nói, nổi trên thanh dưới. Chỉ để đọc, bấm xuyên qua được. */
export const Speech = ({ line, foe = false, top = false }: { line: Line; foe?: boolean; top?: boolean }) => (
  <div key={line.code} className={`speech ${foe ? "foe" : ""} ${top ? "top" : ""}`} role="status">
    {line.portrait && <img src={line.portrait} alt="" width={64} height={64} />}
    <p><b>{line.name}</b>{line.text}</p>
  </div>
);
