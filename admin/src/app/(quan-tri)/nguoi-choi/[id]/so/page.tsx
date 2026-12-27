import { Button, Group, SimpleGrid, Table, TableScrollContainer, TableTbody, TableTd, TableTh, TableThead, TableTr, Text } from "@mantine/core";
import type { Metadata } from "next";
import { GOODS, ITEM_GROUPS, LEFT_NAME, LEVEL_NAME, SUSPICIONS, WATCH, groupOf, itemName, spikesOf, whyName, type Dossier, type Item, type ItemGroup, type Left, type LedgerLine, type LedgerPage, type Level, type PlayerDay, type PlayerDetail, type SuspicionLine, type Why } from "@game/shared";
import { CloseForm } from "../../../dieu-tra/SignForms.tsx";
import { Sign } from "../../../../../lib/Sign.tsx";
import { load } from "../../../../../lib/api.ts";
import { ago, num, when } from "../../../../../lib/format.ts";
import { Bars } from "../../../../../lib/Bars.tsx";
import { Back, Empty, LinkButton, LinkTabs, PageHead, Panel, Say, Tag, TextLink } from "../../../../../lib/ui.tsx";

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

const worstOf = (signs: SuspicionLine[]) => Math.max(0, ...signs.map((s) => s.level)) as 0 | Level;
/** Số dòng đáng ngờ hiện sẵn, còn lại gập xuống. */
const FIRST = 5;

/** Sổ dạng bảng. Dòng đáng ngờ có vạch màu theo mức nặng nhẹ và tên dấu hiệu, dòng thường để màu nhạt. */
function Book({ lines, group, open, named = true }: { lines: LedgerLine[]; group?: ItemGroup | undefined; open: SuspicionLine[]; named?: boolean }) {
  return (
    <TableScrollContainer minWidth={0}>
      <Table className="book" horizontalSpacing="md" tabularNums>
        <TableThead><TableTr><TableTh w={120}>Lúc</TableTh><TableTh>Vì việc gì</TableTh><TableTh>Tăng giảm</TableTh></TableTr></TableThead>
        <TableTbody>
          {lines.map((l) => (
            <TableTr key={l.id} data-level={worstOf(open.filter((s) => l.odd.includes(s.kind))) || undefined}>
              <TableTd c="dimmed">{when(l.at)}</TableTd>
              <TableTd><b>{whyName(l.why)}</b>{l.other && <Text span c="dimmed"> với <TextLink href={`/nguoi-choi/${l.other.id}/so`}>{l.other.name}</TextLink></Text>}{named && l.odd.length > 0 && <Group gap={4} mt={4}>{l.odd.map((kind) => <Tag key={kind}>{SUSPICIONS[kind].name}</Tag>)}</Group>}</TableTd>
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
  const gained = all.map((d) => sum(d.up));
  const spikes = new Map(spikesOf(gained).map((s) => [s.at, s]));
  const why = (d: PlayerDay, i: number) => [spikes.has(i) && `được gấp ${num(gained[i]! / spikes.get(i)!.usual)} lần ngày thường`, d.halfHours >= WATCH.halfHours && `bấm lệnh suốt ${(d.halfHours / 2).toLocaleString("vi-VN")} giờ`].filter(Boolean).join(", ");
  const odd = all.flatMap((d, i) => { const text = why(d, i); return text ? [{ day: d.day, text }] : []; });
  return (
    <Panel title="Mỗi ngày được thêm bao nhiêu" aside={<Text c="dimmed">Mọi tài nguyên quy ra điểm</Text>}>
      {odd.length > 0 ? <p className="verdict">{odd.map((o) => `Ngày ${dayName(o.day)} ${o.text}.`).join(" ")}</p> : <Text c="dimmed" px="md" pt="sm">Không ngày nào cao vọt lên.</Text>}
      <Bars unit="điểm" names={{ up: "Được thêm" }} days={all.map((d, i) => ({ day: dayName(d.day), up: gained[i]!, ...(why(d, i) && { color: "#c97b10" }), note: `Nhiều nhất từ ${most(d.up) || "không có"}. ${num(d.commands)} lệnh, chơi ${(d.halfHours / 2).toLocaleString("vi-VN")} giờ` }))} />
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
  const [{ data: p, error }, { data: book, error: bookError }, { data: file }, { data: odd }] = await Promise.all([
    load<PlayerDetail>(base), load<LedgerPage>(`${base}/ledger${path({ nhom: group, ...(before && { truoc: before }) })}`), load<Dossier>(`${base}/dossier`), load<LedgerPage>(`${base}/ledger?la=1`),
  ]);
  if (!p) return <Say tone="bad">{error}</Say>;
  const here = `/nguoi-choi/${p.id}/so`;
  const open = file?.suspicions.filter((s) => s.closedAt === null) ?? [];
  const others = open.flatMap((s) => (s.playerId !== p.id ? [{ id: s.playerId, name: s.player }] : s.other ? [s.other] : []));
  const worst = worstOf(open);
  // Chỉ có một loại dấu hiệu thì ghi tên một lần ở trên là đủ.
  const named = new Set(odd?.lines.flatMap((l) => l.odd)).size > 1;
  // Đang lọc hay xem trang cũ hơn thì phải mở sẵn. Không có gì lạ thì cũng mở, vì không còn gì khác để xem.
  const unfolded = Boolean(group || before) || open.length === 0;
  return (
    <>
      <Back href={`/nguoi-choi/${p.id}`}>{p.name}</Back>
      <PageHead title={`Sổ của cải của ${p.name}`} lead="Chuyện đáng ngờ ở trên, sổ đầy đủ 14 ngày ở dưới.">
        <Button component="a" variant="default" href={`/nguoi-choi/${p.id}/ho-so`} download={`ho-so ${p.name}.json`}>Tải hồ sơ cho AI đọc</Button>
      </PageHead>

      {file && (worst === 0 ? <Say tone="good">Không thấy gì bất thường ở người này.</Say> : (
        <Panel level={worst} title={<>{num(open.length)} chuyện bất thường <Tag level={worst}>{LEVEL_NAME[worst]}</Tag></>}>
          {open.map((s) => <div key={s.id}>{s.playerId !== p.id && <Text c="dimmed" px="md" pt="sm">Từ phía <TextLink href={`/nguoi-choi/${s.playerId}/so`}>{s.player}</TextLink></Text>}<Sign s={s} /></div>)}
          <footer className="panel-foot"><CloseForm ids={open.map((s) => s.id)} playerId={p.id} other={others[0] ?? null} inBook /></footer>
        </Panel>
      ))}

      {odd && odd.lines.length > 0 && (
        <Panel title={odd.more ? `${num(odd.lines.length)} dòng đáng ngờ mới nhất` : `${num(odd.lines.length)} dòng đáng ngờ trong sổ`}>
          <Book lines={odd.lines.slice(0, FIRST)} open={open} named={named} />
          {odd.lines.length > FIRST && <details className="inner"><summary>Xem thêm {num(odd.lines.length - FIRST)} dòng đáng ngờ</summary><Book lines={odd.lines.slice(FIRST)} open={open} named={named} /></details>}
        </Panel>
      )}

      <details className="fold" open={unfolded} key={String(unfolded)}>
        <summary>Sổ đầy đủ <span>Mọi lần tăng giảm, mới nhất đứng đầu</span></summary>
        <Group p="md" pb={0}><LinkTabs label="Lọc sổ" items={[{ href: here, name: "Tất cả", active: !group }, ...GROUPS.map((g) => ({ href: here + path({ nhom: g }), name: ITEM_GROUPS[g], active: g === group }))]} /></Group>
        {bookError && <Say tone="bad">{bookError}</Say>}
        {book && (book.lines.length === 0 ? <Empty>{before ? "Hết sổ rồi." : "Chưa có dòng nào."}</Empty> : <Book lines={book.lines} group={group} open={open} />)}
        {book && (before || book.more) && <Group p="md" gap="xs">{before && <LinkButton href={here + path({ nhom: group })}>Về mới nhất</LinkButton>}{book.more && <LinkButton href={here + path({ nhom: group, truoc: book.lines.at(-1)!.id })}>Xem dòng cũ hơn</LinkButton>}</Group>}
      </details>

      {file && (
        <>
          {file.days.length > 0 && <Days days={file.days} />}
          <SimpleGrid cols={{ base: 1, md: 2 }} spacing="md">
            <Panel title="Đưa và nhận của ai">
              {file.partners.length === 0 ? <Empty>Chưa nhận hay đưa gì cho ai trong 14 ngày.</Empty> : (
                <Table horizontalSpacing="md" tabularNums>
                  <TableThead><TableTr><TableTh>Người</TableTh><TableTh ta="right">Đã đưa</TableTh><TableTh ta="right">Đã nhận</TableTh></TableTr></TableThead>
                  <TableTbody>{file.partners.map((o) => <TableTr key={o.id}><TableTd><Group gap={6}><TextLink href={`/nguoi-choi/${o.id}/so`}>{o.name}</TextLink>{o.sameNetwork && <Tag>Chung mạng</Tag>}</Group></TableTd><TableTd ta="right">{num(o.given)}</TableTd><TableTd ta="right">{num(o.got)}</TableTd></TableTr>)}</TableTbody>
                </Table>
              )}
            </Panel>
            <Panel title="Tài khoản chung mạng">
              {file.neighbours.length === 0 ? <Empty>Không thấy tài khoản nào khác vào từ cùng mạng.</Empty> : <ul className="list">{file.neighbours.map((n) => <li key={n.id} className="row"><div><TextLink href={`/nguoi-choi/${n.id}/so`}>{n.name}</TextLink></div><Text c="dimmed" className="meta">{ago(n.lastAt)}</Text></li>)}</ul>}
              <Text c="dimmed" className="panel-foot">Người một nhà hoặc quán net cũng chung mạng, nên chỉ một điều này chưa nói lên gian lận.</Text>
            </Panel>
          </SimpleGrid>
        </>
      )}
    </>
  );
}
