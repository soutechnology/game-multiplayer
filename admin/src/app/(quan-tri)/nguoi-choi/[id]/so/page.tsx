import { Button, Group, Table, TableScrollContainer, TableTbody, TableTd, TableTh, TableThead, TableTr, Text } from "@mantine/core";
import type { Metadata } from "next";
import { GOODS, ITEM_GROUPS, LEFT_NAME, groupOf, itemName, whyName, type Dossier, type Item, type ItemGroup, type Left, type LedgerLine, type LedgerPage, type PlayerDay, type PlayerDetail, type Why } from "@game/shared";
import { load } from "../../../../../lib/api.ts";
import { num, when } from "../../../../../lib/format.ts";
import { Bars } from "../../../../../lib/Bars.tsx";
import { Back, Empty, LinkButton, LinkTabs, PageHead, Panel, Say, TextLink } from "../../../../../lib/ui.tsx";

export const metadata: Metadata = { title: "Sổ của cải" };

const GROUPS = Object.keys(ITEM_GROUPS) as ItemGroup[];
/** Tài nguyên đứng trước, theo đúng thứ tự trong game. */
const orderOf = (item: string) => { const i = (GOODS as readonly string[]).indexOf(item); return i < 0 ? GOODS.length : i; };
const dayName = (day: string) => day.slice(5).split("-").reverse().join("/");
const signed = (n: number) => `${n > 0 ? "+" : "−"}${num(Math.abs(n))}`;
const sum = (sums: Partial<Record<Why, number>>) => Object.values(sums).reduce((n, v) => n + v, 0);
const most = (sums: Partial<Record<Why, number>>) => (Object.entries(sums) as [Why, number][]).sort((a, b) => b[1] - a[1]).slice(0, 3).map(([why, n]) => `${whyName(why).toLowerCase()} ${num(n)}`).join(", ");

function Changes({ line, group }: { line: LedgerLine; group: ItemGroup | undefined }) {
  const items = (Object.entries(line.changes) as [Item, number][]).filter(([item]) => !group || groupOf(item) === group).sort((a, b) => orderOf(a[0]) - orderOf(b[0]));
  const soldiers = items.some(([item]) => item.startsWith("linh:"));
  return (
    <ul className="changes">
      {items.map(([item, by]) => <li key={item}><b data-up={by > 0 || undefined}>{signed(by)}</b> {itemName(item)}{item in LEFT_NAME && <Text span c="dimmed">, còn {num(line.left[item as keyof Left])}</Text>}</li>)}
      {soldiers && <li className="total">Tổng còn {num(line.left.linh)} lính</li>}
    </ul>
  );
}

/** Sổ dạng bảng, mới nhất đứng đầu. */
function Book({ lines, group }: { lines: LedgerLine[]; group?: ItemGroup | undefined }) {
  return (
    <TableScrollContainer minWidth={0}>
      <Table className="book" horizontalSpacing="md" tabularNums>
        <TableThead><TableTr><TableTh w={120}>Lúc</TableTh><TableTh>Vì việc gì</TableTh><TableTh>Tăng giảm</TableTh></TableTr></TableThead>
        <TableTbody>
          {lines.map((l) => (
            <TableTr key={l.id}>
              <TableTd c="dimmed">{when(l.at)}</TableTd>
              <TableTd><b>{whyName(l.why)}</b>{l.other && <Text span c="dimmed"> với <TextLink href={`/nguoi-choi/${l.other.id}/so`}>{l.other.name}</TextLink></Text>}</TableTd>
              <TableTd><Changes line={l} group={group} /></TableTd>
            </TableTr>
          ))}
        </TableTbody>
      </Table>
    </TableScrollContainer>
  );
}

/** Mỗi ngày một cột. Ngày cao vọt hay chơi gần suốt ngày đêm thì tô đỏ và nói rõ. */
function Days({ days }: { days: PlayerDay[] }) {
  const all = days.toReversed();
  return (
    <Panel title="Mỗi ngày được thêm bao nhiêu" aside={<Text c="dimmed">Mọi tài nguyên quy ra điểm</Text>}>
      <Bars unit="điểm" names={{ up: "Được thêm" }} days={all.map((d, i) => ({ day: dayName(d.day), up: sum(d.up), note: `Nhiều nhất từ ${most(d.up) || "không có"}. ${num(d.commands)} lệnh, chơi ${(d.halfHours / 2).toLocaleString("vi-VN")} giờ` }))} />
      <details className="inner">
        <summary>Xem bảng số từng ngày</summary>
        <TableScrollContainer minWidth={720}>
          <Table horizontalSpacing="md" tabularNums>
            <TableThead><TableTr><TableTh>Ngày</TableTh><TableTh ta="right">Được thêm</TableTh><TableTh ta="right">Đã dùng</TableTh><TableTh ta="right">Lính thêm</TableTh><TableTh ta="right">Lính mất</TableTh><TableTh ta="right">Số lệnh</TableTh><TableTh ta="right">Số giờ có chơi</TableTh><TableTh>Được nhiều nhất từ</TableTh></TableTr></TableThead>
            <TableTbody>{days.map((d) => <TableTr key={d.day}><TableTd>{dayName(d.day)}</TableTd><TableTd ta="right">{num(sum(d.up))}</TableTd><TableTd ta="right">{num(sum(d.down))}</TableTd><TableTd ta="right">{num(d.soldiersUp)}</TableTd><TableTd ta="right">{num(d.soldiersDown)}</TableTd><TableTd ta="right">{num(d.commands)}</TableTd><TableTd ta="right">{(d.halfHours / 2).toLocaleString("vi-VN")}</TableTd><TableTd>{most(d.up) || "không có"}</TableTd></TableTr>)}</TableTbody>
          </Table>
        </TableScrollContainer>
      </details>
    </Panel>
  );
}

export default async function Page({ params, searchParams }: PageProps<"/nguoi-choi/[id]/so">) {
  const [{ id }, { nhom, truoc }] = await Promise.all([params, searchParams]);
  const group = GROUPS.find((g) => g === nhom);
  const before = typeof truoc === "string" && /^\d+$/.test(truoc) ? truoc : null;
  const path = (next: { nhom?: ItemGroup | undefined; truoc?: string }) => `?${new URLSearchParams({ ...(next.nhom && { nhom: next.nhom }), ...(next.truoc && { truoc: next.truoc }) })}`;
  const base = `/players/${encodeURIComponent(id)}`;
  const [{ data: p, error }, { data: book, error: bookError }, { data: file }] = await Promise.all([
    load<PlayerDetail>(base), load<LedgerPage>(`${base}/ledger${path({ nhom: group, ...(before && { truoc: before }) })}`), load<Dossier>(`${base}/dossier`),
  ]);
  if (!p) return <Say tone="bad">{error}</Say>;
  const here = `/nguoi-choi/${p.id}/so`;
  return (
    <>
      <Back href={`/nguoi-choi/${p.id}`}>{p.name}</Back>
      <PageHead title={`Sổ của cải của ${p.name}`} lead="Mọi lần tăng giảm trong 14 ngày.">
        <Button component="a" variant="default" href={`/nguoi-choi/${p.id}/ho-so`} download={`ho-so ${p.name}.json`}>Tải hồ sơ cho AI đọc</Button>
      </PageHead>

      <Panel title="Sổ đầy đủ" aside={<Text c="dimmed">Mới nhất đứng đầu</Text>}>
        <Group p="md" pb={0}><LinkTabs label="Lọc sổ" items={[{ href: here, name: "Tất cả", active: !group }, ...GROUPS.map((g) => ({ href: here + path({ nhom: g }), name: ITEM_GROUPS[g], active: g === group }))]} /></Group>
        {bookError && <Say tone="bad">{bookError}</Say>}
        {book && (book.lines.length === 0 ? <Empty>{before ? "Hết sổ rồi." : "Chưa có dòng nào."}</Empty> : <Book lines={book.lines} group={group} />)}
        {book && (before || book.more) && <Group p="md" gap="xs">{before && <LinkButton href={here + path({ nhom: group })}>Về mới nhất</LinkButton>}{book.more && <LinkButton href={here + path({ nhom: group, truoc: book.lines.at(-1)!.id })}>Xem dòng cũ hơn</LinkButton>}</Group>}
      </Panel>

      {file && file.days.length > 0 && <Days days={file.days} />}
    </>
  );
}
