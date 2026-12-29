import { useState, type CSSProperties, type ReactNode } from "react";
import { Icon } from "./common.tsx";
import "./skillRing.css";

export interface SkillNode {
  id: string; icon: string; name: string; level: number; max: number;
  /** Chưa mở: hình xám. busy: đang học. ready: bấm nâng được ngay. */
  locked: boolean; busy?: boolean; ready: boolean;
}

/** Các kỹ năng xếp vòng tròn quanh đống lửa, bấm một cái thì bảng bên cạnh cho nâng cái đó. */
export function SkillRing<T extends SkillNode>({ nodes, core, detail }: { nodes: readonly T[]; core: ReactNode; detail: (node: T) => ReactNode }) {
  const [picked, setPicked] = useState<string>();
  const chosen = nodes.find((n) => n.id === picked) ?? nodes.find((n) => n.busy) ?? nodes.find((n) => n.ready) ?? nodes[0]!;
  return (
    <div className="skill-hall">
      <div className="skill-ring">
        <div className="skill-core">{core}</div>
        {nodes.map((n, i) => {
          const turn = (i / nodes.length) * 2 * Math.PI - Math.PI / 2;
          return (
            <button
              key={n.id} className={`skill-node${n.locked ? " locked" : ""}${n.busy ? " busy" : ""}${n.ready ? " ready" : ""}`}
              style={{ left: `${50 + 37 * Math.cos(turn)}%`, top: `${48 + 37 * Math.sin(turn)}%`, "--fill": `${(n.level / n.max) * 360}deg` } as CSSProperties}
              aria-pressed={n === chosen} aria-label={`${n.name}, cấp ${n.level} trên ${n.max}`} onClick={() => setPicked(n.id)}
            >
              <span><Icon name={n.icon} size={52} /></span>
              <b>{n.level}</b>
            </button>
          );
        })}
      </div>
      <div className="skill-card">{detail(chosen)}</div>
    </div>
  );
}

/** Tên, hình, mười nấc cấp và mức hiện tại so với cấp sau. */
export function SkillHead({ node, use, now, next }: { node: SkillNode; use: string; now: string; next: string | null }) {
  return (
    <>
      <header><Icon name={node.icon} size={64} /><div><h3>{node.name}</h3><p>{use}</p></div></header>
      <div className="skill-pips" role="img" aria-label={`Cấp ${node.level} trên ${node.max}`}>
        {Array.from({ length: node.max }, (_, i) => <i key={i} className={i < node.level ? "on" : i === node.level ? "next" : ""} />)}
      </div>
      <p className="skill-gain"><strong>+{now}</strong>{next && <><span aria-label="lên">▶</span><strong className="up">+{next}</strong></>}</p>
    </>
  );
}
