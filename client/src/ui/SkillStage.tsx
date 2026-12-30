import { useState, type CSSProperties, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { CloseButton, Icon } from "./common.tsx";
import { StageWindow } from "./StageWindow.tsx";
import "./skillStage.css";

export interface SkillNode {
  id: string; icon: string; name: string; level: number; max: number;
  /** Chưa mở: hình xám. busy: đang học. ready: bấm nâng được ngay. */
  locked: boolean; busy?: boolean; ready: boolean;
}

type Spot = readonly [number, number];
/** Chỗ treo từng ô trên vách, tính theo phần trăm: màn ngang xếp vòm, màn dọc xếp so le. Lửa nằm ở FIRE. */
const WIDE: Record<number, readonly Spot[]> = {
  5: [[13, 56], [28, 24], [50, 14], [72, 24], [87, 56]],
  7: [[10, 63], [18, 33], [34, 15], [50, 46], [66, 15], [82, 33], [90, 63]],
};
const TALL: Record<number, readonly Spot[]> = {
  5: [[20, 18], [50, 9], [80, 18], [28, 54], [72, 54]],
  7: [[18, 14], [50, 7], [82, 14], [30, 40], [70, 40], [18, 68], [82, 68]],
};
/** Màn ngang có thẻ đá chiếm bên phải, nên đống lửa giữa màn hình nằm lệch phải so với vách. */
const FIRE = { wide: [70, 89], tall: [50, 88] } as const satisfies Record<string, Spot>;

interface Props<T extends SkillNode> {
  title: string; scene: "hang" | "hoi"; nodes: readonly T[]; onClose: () => void;
  /** Dải trên cùng, dưới tên cảnh: công đang có, việc đang chạy, nút sang chỗ khác. */
  bar: ReactNode; detail: (node: T) => ReactNode;
}

/** Cảnh toàn màn hình: kỹ năng là những vòng đá treo trên vách, dây lửa nối xuống đống lửa. */
export function SkillStage<T extends SkillNode>({ title, scene, nodes, onClose, bar, detail }: Props<T>) {
  const [picked, setPicked] = useState<string>();
  const chosen = nodes.find((n) => n.id === picked) ?? nodes.find((n) => n.busy) ?? nodes.find((n) => n.ready) ?? nodes[0]!;
  const threads = (spots: readonly Spot[], shape: "wide" | "tall") => (
    <svg className={`skill-threads ${shape}`} viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
      {nodes.map((n, i) => {
        const [x, y] = spots[i]!;
        return <path key={n.id} className={n === chosen ? "lit" : n.level ? "on" : ""} d={`M${FIRE[shape][0]} ${FIRE[shape][1]} Q${x} ${FIRE[shape][1] - 6} ${x} ${y}`} />;
      })}
    </svg>
  );
  return createPortal(
    <StageWindow onClose={onClose}>
      <div className={`skill-stage ${scene}`} role="dialog" aria-label={title}>
        <header><h2>{title}</h2><CloseButton onClick={onClose} /></header>
        <div className="skill-bar">{bar}</div>
        <div className="skill-wall">
          {threads(WIDE[nodes.length]!, "wide")}
          {threads(TALL[nodes.length]!, "tall")}
          {nodes.map((n, i) => {
            const [x, y] = WIDE[nodes.length]![i]!, [px, py] = TALL[nodes.length]![i]!;
            return (
              <button
                key={n.id} className={`skill-node${n.locked ? " locked" : ""}${n.busy ? " busy" : ""}${n.ready ? " ready" : ""}`}
                style={{ "--x": `${x}%`, "--y": `${y}%`, "--px": `${px}%`, "--py": `${py}%` } as CSSProperties}
                aria-pressed={n === chosen} aria-label={`${n.name}, cấp ${n.level} trên ${n.max}`} onClick={() => setPicked(n.id)}
              >
                {/* Đổi key theo cấp để mỗi lần lên cấp lại loé sáng một lần. */}
                <span className="medal" key={n.level}><Icon name={n.icon} size={64} /><img className="ring" src="/web/ky_nang_khung.webp" alt="" /></span>
                <b>{n.level}/{n.max}</b>
                <small>{n.name}</small>
              </button>
            );
          })}
        </div>
        <div className="skill-card">{detail(chosen)}</div>
      </div>
    </StageWindow>,
    document.body,
  );
}

/** Tên, hình, mười nấc cấp và mức hiện tại so với cấp sau. */
export function SkillHead({ node, use, now, next }: { node: SkillNode; use: string; now: string; next: string | null }) {
  return (
    <>
      <h3>{node.name}</h3>
      <p className="use">{use}</p>
      <div className="skill-pips" role="img" aria-label={`Cấp ${node.level} trên ${node.max}`}>
        {Array.from({ length: node.max }, (_, i) => <i key={i} className={i < node.level ? "on" : i === node.level ? "next" : ""} />)}
      </div>
      <p className="skill-gain"><strong>+{now}</strong>{next && <><span aria-label="lên">▶</span><strong className="up">+{next}</strong></>}</p>
    </>
  );
}
