import { SimpleGrid, Text } from "@mantine/core";
import type { Metadata } from "next";
import { LEVEL_NAME, SUSPICIONS, type Level, type Listing, type SuspicionLine } from "@game/shared";
import { OpenTabs } from "../../../lib/OpenTabs.tsx";
import { Sign } from "../../../lib/Sign.tsx";
import { load } from "../../../lib/api.ts";
import { evidence } from "../../../lib/evidence.ts";
import { ago, num, when } from "../../../lib/format.ts";
import { Empty, PageHead, Panel, Say, Tag, TextLink } from "../../../lib/ui.tsx";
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
    <Panel level={level} title={<><TextLink href={`/nguoi-choi/${playerId}/so`}>{player}</TextLink> <Tag level={level}>{LEVEL_NAME[level]}</Tag></>} aside={<Text c="dimmed">Gần nhất {ago(Math.max(...signs.map((s) => s.lastAt)))}</Text>}>
      {signs.map((s) => <Sign key={s.id} s={s} />)}
      <footer className="panel-foot"><CloseForm ids={signs.map((s) => s.id)} playerId={playerId} other={signs.find((s) => s.other)?.other ?? null} /></footer>
    </Panel>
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
      <PageHead title="Điều tra gian lận" lead="Máy tự dò 10 phút một lần, chuyện nặng nhất đứng đầu. Máy chỉ báo, không tự phạt ai."><ScanButton /></PageHead>
      <OpenTabs path="/dieu-tra" closed={closed} />
      {error && <Say tone="bad">{error}</Say>}
      {data && !closed && (people.length === 0 ? <Say tone="good">Không thấy gì bất thường.</Say> : (
        <SimpleGrid cols={3} spacing="sm">
          <div className="stat" data-level={urgent.length ? 3 : undefined}><b>{num(urgent.length)}</b><span>người cần xem ngay</span></div>
          <div className="stat" data-level={other.length ? 2 : undefined}><b>{num(other.length)}</b><span>người nên xem</span></div>
          <div className="stat"><b>{num(minor.length)}</b><span>người chỉ cần để ý</span></div>
        </SimpleGrid>
      ))}
      {[...urgent, ...other].map((p) => <Person key={p.signs[0]!.playerId} {...p} />)}
      {minor.length > 0 && (
        <details className="fold">
          <summary>{num(minor.length)} người chỉ cần để ý <span>Chưa phải việc gấp</span></summary>
          <div className="fold-body">{minor.map((p) => <Person key={p.signs[0]!.playerId} {...p} />)}</div>
        </details>
      )}
      {closed && data && (
        <Panel>
          {rows.length === 0 ? <Empty>Chưa xem dấu hiệu nào.</Empty> : (
            <ul className="list">
              {rows.map((s) => <li key={s.id} className="row"><div><b>{s.player}: {SUSPICIONS[s.kind].name.toLowerCase()}</b><Text c="dimmed">{evidence(s)}</Text><Text>{s.note || "Không ghi chú."}</Text></div><Text c="dimmed" className="meta">{s.closedBy}, {when(s.closedAt!)}</Text></li>)}
            </ul>
          )}
        </Panel>
      )}
      {data && data.total > rows.length && <Text c="dimmed">Đang hiện {num(rows.length)} trên {num(data.total)} dấu hiệu.</Text>}
    </>
  );
}
