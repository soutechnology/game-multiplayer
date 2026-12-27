import { useEffect, useState } from "react";
import { GENERAL, type BattleOrder } from "@game/shared";
import { battleAt, fightLeft } from "../game/battleClock.ts";
import { num } from "./common.tsx";

/** Một lần xem lại dài chừng này, bằng trận ngắn nhất ngoài bản đồ. */
const MS = 6_000;

interface Side { name: string; start: number }

/** Xem lại trận từ đúng số từng nhịp đã ghi trong nhật ký, không hỏi máy chủ và không đổi gì. */
export function Replay({ beats, ours, theirs, orders = [] }: { beats: readonly (readonly [number, number])[]; ours: Side; theirs: Side; orders?: BattleOrder[] | undefined }) {
  /** null: chưa bấm xem. */
  const [at, setAt] = useState<number | null>(null);
  const [speed, setSpeed] = useState(1);
  const playing = at !== null && at < MS;
  useEffect(() => {
    if (!playing) return;
    let last = performance.now();
    let frame = requestAnimationFrame(function step(now) {
      const passed = Math.max(0, now - last) * speed;
      last = now;
      setAt((t) => (t === null ? t : Math.min(MS, t + passed)));
      frame = requestAnimationFrame(step);
    });
    return () => cancelAnimationFrame(frame);
  }, [playing, speed]);

  if (at === null) return <button onClick={() => setAt(0)}>Xem lại trận</button>;
  const start: [number, number] = [ours.start, theirs.start];
  const { counts, flow } = battleAt({ start, history: beats.map(([a, b]): [number, number] => [a, b]) }, 0, MS, at);
  const beat = Math.min(beats.length, Math.floor((at / MS) * beats.length) + 1);
  const shout = orders.find((o) => beat >= o.beat && beat <= o.beat + 1 && at < MS);
  return (
    <div className="replay">
      {([ours, theirs] as const).map((side, i) => (
        <div key={i} className="replay-side">
          <b className={i ? "theirs-text" : "ours-text"}>{side.name}</b>
          <span className="replay-bar"><i className={i ? "theirs" : "ours"} style={{ width: `${fightLeft(flow[i]!, side.start) * 100}%` }} /></span>
          <b>{num(counts[i]!)}</b>
        </div>
      ))}
      <p className="muted" aria-live="polite">{at >= MS ? "Hết trận." : `Nhịp ${beat} / ${beats.length}`}{shout && ` · ${GENERAL[shout.general].name} ra lệnh ${GENERAL[shout.general].order}!`}</p>
      <div className="row">
        <button onClick={() => setAt(0)}>Xem từ đầu</button>
        <button aria-pressed={speed === 2} onClick={() => setSpeed(speed === 1 ? 2 : 1)}>Tốc độ x{speed}</button>
        {playing && <button onClick={() => setAt(MS)}>Bỏ qua</button>}
      </div>
    </div>
  );
}
