import { Text, Title } from "@mantine/core";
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
        <Title order={3}>{name}</Title>
        <Text>{evidence(s)}</Text>
        <Text c="dimmed"><b>{SIDE_NAME[cause]}.</b> {todo}</Text>
      </div>
      <dl className="marks">
        {pair.map((m) => <div key={m.label}><dt>{m.label}</dt><dd>{m.text}</dd><i style={{ width: `${(m.value / top) * 100}%`, ...(!m.value && { minWidth: 0 }) }} /></div>)}
      </dl>
    </div>
  );
}
