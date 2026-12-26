import type { Metadata } from "next";
import Link from "next/link";
import { LEVEL_NAME, SUSPICIONS, type Level, type Listing, type SuspicionLine } from "@game/shared";
import { OpenTabs } from "../../../lib/OpenTabs.tsx";
import { Sign } from "../../../lib/Sign.tsx";
import { load } from "../../../lib/api.ts";
import { evidence } from "../../../lib/evidence.ts";
import { ago, num, when } from "../../../lib/format.ts";
import { CloseForm, ScanButton } from "./SignForms.tsx";

export const metadata: Metadata = { title: "Điều tra gian lận" };

/** Gom dấu hiệu theo người. Máy chủ trả dấu hiệu nặng trước, nên người nặng nhất cũng đứng đầu. */
function byPlayer(signs: SuspicionLine[]): { level: Level; signs: SuspicionLine[] }[] {
  const people = Map.groupBy(signs, (s) => s.playerId);
  return [...people.values()].map((all) => ({ level: Math.max(...all.map((s) => s.level)) as Level, signs: all }));
}

function Person({ level, signs }: { level: Level; signs: SuspicionLine[] }) {
  const { playerId, player } = signs[0]!;
  return (
    <li className="panel suspect" data-level={level}>
      <header><h2><Link href={`/nguoi-choi/${playerId}/so`}>{player}</Link><span className="tag" data-level={level}>{LEVEL_NAME[level]}</span></h2><span className="muted">Gần nhất {ago(Math.max(...signs.map((s) => s.lastAt)))}</span></header>
      {signs.map((s) => <Sign key={s.id} s={s} />)}
      <footer><CloseForm ids={signs.map((s) => s.id)} playerId={playerId} other={signs.find((s) => s.other)?.other ?? null} /></footer>
    </li>
  );
}

export default async function Page({ searchParams }: PageProps<"/dieu-tra">) {
  const closed = (await searchParams).xong === "1";
  const { data, error } = await load<Listing<SuspicionLine>>(`/signs${closed ? "?xong=1" : ""}`);
  const rows = data?.rows ?? [];
  const people = closed ? [] : byPlayer(rows);
  const [urgent, other, minor] = [3, 2, 1].map((level) => people.filter((p) => p.level === level)) as [typeof people, typeof people, typeof people];
  return (
    <>
      <div className="head">
        <div>
          <h1>Điều tra gian lận</h1>
          <p className="lead">Máy tự dò 10 phút một lần, chuyện nặng nhất đứng đầu. Máy chỉ báo, không tự phạt ai.</p>
        </div>
        <ScanButton />
      </div>
      <OpenTabs path="/dieu-tra" closed={closed} />
      {error && <p className="error" role="alert">{error}</p>}
      {data && !closed && (people.length === 0 ? <p className="good">Không thấy gì bất thường.</p> : (
        <ul className="tally">
          <li data-level={urgent.length ? 3 : undefined}><b>{num(urgent.length)}</b> người cần xem ngay</li>
          <li data-level={other.length ? 2 : undefined}><b>{num(other.length)}</b> người nên xem</li>
          <li><b>{num(minor.length)}</b> người chỉ cần để ý</li>
        </ul>
      ))}
      <ul className="items">{[...urgent, ...other].map((p) => <Person key={p.signs[0]!.playerId} {...p} />)}</ul>
      {minor.length > 0 && (
        <details className="panel fold">
          <summary>{num(minor.length)} người chỉ cần để ý <span className="muted">Chưa phải việc gấp</span></summary>
          <ul className="items">{minor.map((p) => <Person key={p.signs[0]!.playerId} {...p} />)}</ul>
        </details>
      )}
      {closed && data && (rows.length === 0 ? <p className="panel empty">Chưa xem dấu hiệu nào.</p> : (
        <ul className="panel log">
          {rows.map((s) => <li key={s.id}><div><b>{s.player}: {SUSPICIONS[s.kind].name.toLowerCase()}</b><span className="muted">{evidence(s)}</span><span>{s.note || "Không ghi chú."}</span></div><span className="muted">{s.closedBy}, {when(s.closedAt!)}</span></li>)}
        </ul>
      ))}
      {data && data.total > rows.length && <p className="muted">Đang hiện {num(rows.length)} trên {num(data.total)} dấu hiệu.</p>}
    </>
  );
}
