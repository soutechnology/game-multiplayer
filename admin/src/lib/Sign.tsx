import { SIDE_NAME, SUSPICIONS, type SuspicionLine } from "@game/shared";
import { compare, evidence } from "./evidence.ts";

/** Một dấu hiệu: chuyện gì, bằng chứng, hai thanh đặt cạnh nhau, và nên làm gì. */
export function Sign({ s }: { s: SuspicionLine }) {
  const { name, cause, todo } = SUSPICIONS[s.kind];
  const pair = compare(s);
  const top = Math.max(1, ...pair.map((m) => m.value));
  return (
    <div className="sign" data-level={s.level}>
      <div>
        <h3>{name}</h3>
        <p>{evidence(s)}</p>
        <p className="muted"><b>{SIDE_NAME[cause]}.</b> {todo}</p>
      </div>
      <dl className="marks">
        {pair.map((m) => <div key={m.label}><dt>{m.label}</dt><dd>{m.text}</dd><i style={{ width: `${(m.value / top) * 100}%` }} /></div>)}
      </dl>
    </div>
  );
}
