import { SimpleGrid, Table, TableScrollContainer, TableTbody, TableTd, TableTh, TableThead, TableTr, Text } from "@mantine/core";
import type { Metadata } from "next";
import { Fragment } from "react";
import { GOODS, LEFT_NAME, RESOURCES, goodPoints, spikesOf, whyName, type Economy, type Gainer, type Good, type Left, type Why } from "@game/shared";
import { load } from "../../../lib/api.ts";
import { num } from "../../../lib/format.ts";
import { Bars } from "../../../lib/Bars.tsx";
import { Empty, LinkTabs, PageHead, Panel, Say, Tag, TextLink } from "../../../lib/ui.tsx";

export const metadata: Metadata = { title: "Thống kê của cải" };

const VIEWS = ["tat_ca", ...RESOURCES, "ngoc", "phut", "linh"] as const;
type View = (typeof VIEWS)[number];
const VIEW_NAME: Record<View, string> = { tat_ca: "Mọi tài nguyên", ...LEFT_NAME, linh: "Lính" };
/** Một việc phải chiếm từ chừng này phần của cả ngày mới đáng báo. */
const WORTH = 0.05;
const MOST = 5;
/** Số việc hiện sẵn, còn lại gập xuống. */
const MAIN = 6;
const SPANS = [7, 14, 30];
const dayName = (day: string) => day.slice(5).split("-").reverse().join("/");

/** Món này tính bao nhiêu trong mục đang xem. Mọi tài nguyên thì quy ra điểm, còn lại đếm số thật. */
function weight(view: View, item: string): number {
  if (view === "tat_ca") return (GOODS as readonly string[]).includes(item) ? goodPoints(item as Good) : 0;
  return view === "linh" ? Number(item.startsWith("linh:")) : Number(item === view);
}

function Reasons({ rows, widest }: { rows: [Why, { up: number; down: number }][]; widest: number }) {
  return (
    <TableScrollContainer minWidth={360}>
      <Table className="reasons" horizontalSpacing="md" tabularNums>
        <TableThead><TableTr><TableTh w="34%">Việc</TableTh><TableTh w="33%">Sinh ra</TableTh><TableTh w="33%">Mất đi</TableTh></TableTr></TableThead>
        <TableTbody>{rows.map(([why, r]) => <TableTr key={why}><TableTd>{whyName(why)}</TableTd>{(["up", "down"] as const).map((side) => <TableTd key={side}>{r[side] >= 1 && <><i className={side} style={{ width: `${(r[side] / widest) * 100}%` }} /><span>{num(r[side])}</span></>}</TableTd>)}</TableTr>)}</TableTbody>
      </Table>
    </TableScrollContainer>
  );
}

export default async function Page({ searchParams }: PageProps<"/thong-ke">) {
  const { mon, ngay } = await searchParams;
  const view = VIEWS.find((v) => v === mon) ?? "tat_ca";
  const span = SPANS.find((s) => String(s) === ngay) ?? 7;
  const path = (v: View, s: number) => `/thong-ke?${new URLSearchParams({ mon: v, ngay: String(s) })}`;
  const { data, error } = await load<Economy>(`/economy?ngay=${span}`);
  if (!data) return <><PageHead title="Thống kê của cải" /><Say tone="bad">{error}</Say></>;

  const days = new Map(data.days.map((day) => [day, { up: 0, down: 0 }]));
  const whys = new Map<Why, { up: number; down: number }>();
  const byDay = new Map<Why, number[]>();
  for (const { day, why, item, up, down } of data.rows) {
    const w = weight(view, item);
    if (!w) continue;
    const row = whys.get(why) ?? { up: 0, down: 0 };
    for (const sum of [row, days.get(day)!]) { sum.up += up * w; sum.down += down * w; }
    whys.set(why, row);
    const ups = byDay.get(why) ?? data.days.map(() => 0);
    ups[data.days.indexOf(day)]! += up * w;
    byDay.set(why, ups);
  }
  // Việc nhỏ lẻ có cao vọt cũng không đáng báo, nên chỉ xét việc chiếm phần đáng kể của ngày hôm đó.
  const daily = [...days.values()].map((d) => d.up);
  const odd = [...byDay].flatMap(([why, ups]) => spikesOf(ups).filter(({ at, value }) => value > daily[at]! * WORTH).map((spike) => ({ why, ...spike }))).sort((a, b) => b.at - a.at || b.value - a.value);
  const shown = await Promise.all(odd.slice(0, MOST).map(async (o) => ({ ...o, by: (await load<Gainer[]>(`/economy/gainers?${new URLSearchParams({ ngay: data.days[o.at]!, viec: o.why })}`)).data ?? [] })));
  const oddDays = new Set(odd.map((o) => o.at));
  const reasons = [...whys].filter(([, r]) => r.up >= 1 || r.down >= 1).sort((a, b) => b[1].up + b[1].down - a[1].up - a[1].down);
  const widest = Math.max(1, ...reasons.flatMap(([, r]) => [r.up, r.down]));
  const unit = view === "tat_ca" ? "điểm" : VIEW_NAME[view].toLowerCase();
  const today = data.wealth.at(-1);
  return (
    <>
      <PageHead title="Thống kê của cải" lead="Tài nguyên và lính cả máy chủ sinh ra từ đâu, mất vào đâu. Chỗ bỗng tăng vọt được báo trên cùng.">
        <LinkTabs label="Khoảng thời gian" items={SPANS.map((s) => ({ href: path(view, s), name: `${s} ngày`, active: s === span }))} />
      </PageHead>
      <LinkTabs label="Xem món nào" items={VIEWS.map((v) => ({ href: path(v, span), name: VIEW_NAME[v], active: v === view }))} />

      {odd.length === 0 ? <Say tone="good">Không có gì tăng vọt trong {span} ngày này.</Say> : (
        <Panel title={`${num(odd.length)} chỗ tăng vọt`} aside={<Text c="dimmed">So với ngày thường</Text>}>
          <ul className="alerts">
            {shown.map((o) => (
              <li key={`${o.why}${o.at}`} data-level="2"><Tag level={2}>Nên xem</Tag><div><b>“{whyName(o.why)}” ngày {dayName(data.days[o.at]!)} gấp {num(o.value / o.usual)} lần ngày thường</b><Text c="dimmed">Sinh ra {num(o.value)} {unit}, ngày thường khoảng {num(o.usual)}. Hôm đó có sự kiện hay phát quà thì là bình thường.</Text>{o.by.length > 0 && <Text>Được nhiều nhất: {o.by.map((g, i) => <Fragment key={g.id}>{i > 0 && ", "}<TextLink href={`/nguoi-choi/${g.id}/so`}>{g.name}</TextLink></Fragment>)}</Text>}</div></li>
            ))}
          </ul>
        </Panel>
      )}

      <Panel title="Từng ngày" aside={oddDays.size > 0 ? <Text c="dimmed">Vạch đỏ là ngày tăng vọt</Text> : undefined}>
        <Bars unit={unit} names={{ up: "Sinh ra", down: "Mất đi" }} days={[...days].map(([day, d], i) => ({ day: dayName(day), up: d.up, down: d.down, odd: oddDays.has(i) }))} />
      </Panel>

      <Panel title={`Vì việc gì, trong ${span} ngày`} aside={<Text c="dimmed">{view === "tat_ca" ? "Mọi loại quy ra điểm cho dễ so" : `Đếm số ${unit}`}</Text>}>
        {reasons.length === 0 ? <Empty>Chưa có gì trong khoảng này.</Empty> : (
          <>
            <Reasons rows={reasons.slice(0, MAIN)} widest={widest} />
            {reasons.length > MAIN && <details className="inner"><summary>{num(reasons.length - MAIN)} việc nhỏ hơn</summary><Reasons rows={reasons.slice(MAIN)} widest={widest} /></details>}
          </>
        )}
      </Panel>

      {today && (
        <Panel title="Cả máy chủ đang giữ" aside={<Text c="dimmed">{num(today.active)} người có chơi hôm nay, {num(today.commands)} lệnh</Text>}>
          <dl className="facts grid">
            {(Object.keys(LEFT_NAME) as (keyof Left)[]).map((key) => <div key={key}><dt>{LEFT_NAME[key]}</dt><dd>{num(today.held[key])}</dd></div>)}
            <div><dt>10% người giàu nhất giữ</dt><dd>{num(today.topShare * 100)}%</dd></div>
          </dl>
        </Panel>
      )}

      <SimpleGrid cols={{ base: 1, md: 2 }} spacing="md">
        {([["Giàu nhất lúc này", data.richest.map((r) => ({ ...r, n: r.points }))], ["Được nhiều nhất hôm nay", data.fastest.filter((f) => f.gained > 0).map((f) => ({ ...f, n: f.gained }))]] as const).map(([title, people]) => (
          <Panel key={title} title={title} aside={<Text c="dimmed">Điểm tài nguyên</Text>}>
            {people.length === 0 ? <Empty>Chưa có ai.</Empty> : <ul className="list">{people.map((r) => <li key={r.id} className="row"><div><TextLink href={`/nguoi-choi/${r.id}/so`}>{r.name}</TextLink></div><Text className="meta">{num(r.n)}</Text></li>)}</ul>}
          </Panel>
        ))}
      </SimpleGrid>
    </>
  );
}
