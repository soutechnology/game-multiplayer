import { Suspense } from "react";
import { TableLoading } from "../../../lib/Loading.tsx";
import { Button, Group, Table, TableScrollContainer, TableTbody, TableTd, TableTh, TableThead, TableTr, Text, TextInput } from "@mantine/core";
import type { Metadata } from "next";
import Form from "next/form";
import { FACTION_NAME, PLAYER_FILTERS, type PlayerFilter, type PlayerList } from "@game/shared";
import { load } from "../../../lib/api.ts";
import { ago, num } from "../../../lib/format.ts";
import { Empty, LinkTabs, PageHead, Panel, Say, Tag, TextLink } from "../../../lib/ui.tsx";

export const metadata: Metadata = { title: "Người chơi" };

const FILTER: Record<PlayerFilter, string> = { tat_ca: "Tất cả", dang_choi: "Đang chơi", bi_phat: "Đang bị phạt" };
const NONE: Record<PlayerFilter, string> = { tat_ca: "Chưa có người chơi nào.", dang_choi: "Không có ai đang chơi.", bi_phat: "Không có ai đang bị khóa hay cấm chat." };

export default async function Page({ searchParams }: PageProps<"/nguoi-choi">) {
  const { q, loc } = await searchParams;
  const query = typeof q === "string" ? q.slice(0, 40) : "";
  const filter = PLAYER_FILTERS.find((f) => f === loc) ?? "tat_ca";
  const path = (f: PlayerFilter) => `?${new URLSearchParams({ ...(query && { q: query }), ...(f !== "tat_ca" && { loc: f }) })}`;
  return (
    <>
      <PageHead title="Người chơi">
        <Form action="/nguoi-choi" key={query}>
          {filter !== "tat_ca" && <input type="hidden" name="loc" value={filter} />}
          <Group gap={6} wrap="nowrap">
            <TextInput name="q" type="search" defaultValue={query} maxLength={40} placeholder="Gõ tên, không dấu cũng được" aria-label="Tìm người chơi theo tên" w={240} />
            <Button type="submit">Tìm</Button>
          </Group>
        </Form>
      </PageHead>
      <LinkTabs label="Lọc" items={PLAYER_FILTERS.map((f) => ({ href: `/nguoi-choi${path(f)}`, name: FILTER[f], active: f === filter }))} />
      <Suspense key={path(filter)} fallback={<TableLoading />}>
        <Results search={path(filter)} query={query} filter={filter} />
      </Suspense>
    </>
  );
}

async function Results({ search, query, filter }: { search: string; query: string; filter: PlayerFilter }) {
  const { data, error } = await load<PlayerList>(`/players${search}`);
  return (
    <>
      {error && <Say tone="bad">{error}</Say>}
      {data && (
        <Panel>
          {data.players.length === 0 ? <Empty>{query ? `Không có ai tên giống “${query}”.` : NONE[filter]}</Empty> : (
            <TableScrollContainer minWidth={0}>
              <Table highlightOnHover tabularNums verticalSpacing={8} horizontalSpacing="md">
                <TableThead><TableTr><TableTh>Tên</TableTh><TableTh visibleFrom="sm">Phe</TableTh><TableTh ta="right" visibleFrom="sm">Bậc Trại</TableTh><TableTh ta="right">Lực chiến</TableTh><TableTh>Chơi lần cuối</TableTh></TableTr></TableThead>
                <TableTbody>
                  {data.players.map((p) => (
                    <TableTr key={p.id}>
                      <TableTd><Group gap={6}><TextLink href={`/nguoi-choi/${p.id}`}>{p.name}</TextLink>{p.locked && <Tag>Bị khóa</Tag>}{p.muted && <Tag>Cấm chat</Tag>}</Group></TableTd>
                      <TableTd visibleFrom="sm">{FACTION_NAME[p.faction]}{p.tag && `, liên minh ${p.tag}`}</TableTd>
                      <TableTd ta="right" visibleFrom="sm">{p.marks}</TableTd>
                      <TableTd ta="right">{num(p.power)}</TableTd>
                      <TableTd>{p.online ? <span className="dot">Đang chơi</span> : <Text c="dimmed">{ago(p.seenAt)}</Text>}</TableTd>
                    </TableTr>
                  ))}
                </TableTbody>
              </Table>
            </TableScrollContainer>
          )}
        </Panel>
      )}
      {data && data.found > data.players.length && <Text c="dimmed">Đang hiện {num(data.players.length)} trên {num(data.found)} người. Gõ tên để tìm người khác.</Text>}
    </>
  );
}
