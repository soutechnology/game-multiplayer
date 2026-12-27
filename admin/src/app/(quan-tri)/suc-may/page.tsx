import { Progress, SimpleGrid, Table, TableScrollContainer, TableTbody, TableTd, TableTh, TableThead, TableTr, Text } from "@mantine/core";
import type { Metadata } from "next";
import { LOADS, LOAD_LIMIT, LOAD_NAME, type LoadKind, type LoadStats, type Upgrade } from "@game/shared";
import { AutoRefresh } from "../../../lib/AutoRefresh.tsx";
import { LoadChart } from "../../../lib/LoadChart.tsx";
import { load } from "../../../lib/api.ts";
import { num, when } from "../../../lib/format.ts";
import { LinkTabs, PageHead, Panel, Say, Tag } from "../../../lib/ui.tsx";

export const metadata: Metadata = { title: "Trực tuyến và sức máy" };

const SPANS = [[1, "24 giờ"], [7, "7 ngày"], [30, "30 ngày"]] as const;
const GB = 1024 ** 3;
const percent = (part: number) => `${Math.round(part * 100)}%`;
const clock = new Intl.DateTimeFormat("vi-VN", { hour: "2-digit", minute: "2-digit", timeZone: "Asia/Ho_Chi_Minh" });
const dayName = (day: string) => day.slice(5).split("-").reverse().join("/");
const levelOf = (part: number) => (part >= LOAD_LIMIT.now ? 3 : part >= LOAD_LIMIT.soon ? 2 : undefined);

/** Nâng cái gì, viết cho người đi thuê máy chủ. */
const ADVICE: Record<LoadKind, string> = {
  cpu: "Nên đổi sang gói máy chủ nhiều nhân CPU hơn.",
  busy: "Nên đổi sang máy có nhân CPU chạy nhanh hơn. Thêm nhân không giúp được, vì mỗi thế giới chỉ chạy trên một nhân.",
  ram: "Nên đổi sang gói nhiều RAM hơn. Hết RAM thì game có thể tắt đột ngột.",
  disk: "Nên thêm ổ đĩa hoặc xóa bớt bản sao lưu cũ. Đầy ổ thì game không lưu được nữa.",
};
function story({ kind, minutes, top, at, online, level }: Upgrade): string {
  if (kind === "disk") return `Đã dùng ${percent(top)} ổ đĩa.`;
  const long = minutes >= 120 ? `${num(minutes / 60)} giờ` : `${num(minutes)} phút`;
  return `Trong 3 ngày qua có tổng cộng ${long} ở trên ${percent(level === 3 ? LOAD_LIMIT.now : LOAD_LIMIT.soon)}. Cao nhất ${percent(top)} lúc ${when(at)}, khi có ${num(online)} người trực tuyến.`;
}

export default async function Page({ searchParams }: PageProps<"/suc-may">) {
  const { ngay } = await searchParams;
  const span = SPANS.find(([n]) => String(n) === ngay)?.[0] ?? 1;
  const { data, error } = await load<LoadStats>(`/load?ngay=${span}`);
  if (!data) return <><PageHead title="Trực tuyến và sức máy" /><Say tone="bad">{error}</Say></>;
  const { now, machine, yesterday, record, upgrades } = data;
  const today = data.days[0];
  const change = yesterday === null ? null : now.online - yesterday;
  const size: Record<LoadKind, string> = { cpu: `Máy có ${num(machine.cores)} nhân`, busy: "Mỗi thế giới dùng một nhân", ram: `Tổng ${num(Math.round(machine.ram / GB))} GB`, disk: `Tổng ${num(Math.round(machine.disk / GB))} GB` };
  const tally = [
    [num(now.online), "người đang trực tuyến", change === null ? "Chưa có số hôm qua để so" : change === 0 ? "Bằng giờ này hôm qua" : `${change > 0 ? "Hơn" : "Kém"} giờ này hôm qua ${num(Math.abs(change))} người`],
    [today?.top ? num(today.top.online) : "0", "đông nhất hôm nay", today?.busiestAt ? `Lúc ${clock.format(today.busiestAt)}` : "Chưa ghi được lần nào"],
    [num(record?.online ?? 0), "đông nhất từ trước tới nay", record ? when(record.at) : "Chưa ghi được lần nào"],
  ] as const;
  return (
    <>
      <AutoRefresh />
      <PageHead title="Trực tuyến và sức máy" lead="Bao nhiêu người đang chơi, và máy chủ còn gánh nổi không. Tự cập nhật mỗi phút.">
        <LinkTabs label="Khoảng thời gian" items={SPANS.map(([n, name]) => ({ href: `/suc-may?ngay=${n}`, name, active: n === span }))} />
      </PageHead>

      {upgrades.length === 0 ? <Say tone="good">Máy chủ còn dư sức, chưa cần nâng cấp.</Say> : (
        <Panel title={upgrades.some((u) => u.level === 3) ? "Cần nâng cấp máy chủ" : "Nên chuẩn bị nâng cấp máy chủ"}>
          <ul className="alerts">{upgrades.map((u) => <li key={u.kind} data-level={u.level}><Tag level={u.level}>{u.level === 3 ? "Nâng ngay" : "Chuẩn bị"}</Tag><div><b>{LOAD_NAME[u.kind]}: {ADVICE[u.kind]}</b><Text c="dimmed">{story(u)}</Text></div></li>)}</ul>
        </Panel>
      )}

      <SimpleGrid cols={{ base: 1, xs: 3 }} spacing="sm">
        {tally.map(([value, name, hint]) => <div key={name} className="stat"><b>{value}</b><span>{name}</span><small>{hint}</small></div>)}
      </SimpleGrid>

      <Panel title="Máy chủ lúc này" aside={<Text c="dimmed">Từ {percent(LOAD_LIMIT.soon)} là vàng, từ {percent(LOAD_LIMIT.now)} là đỏ</Text>} pad>
        <SimpleGrid cols={{ base: 2, md: 4 }} spacing="lg">
          {LOADS.map((kind) => {
            const level = levelOf(now[kind]);
            const color = level === 3 ? "red" : level === 2 ? "yellow" : "brand";
            return (
              <div key={kind}>
                <Text c="dimmed">{LOAD_NAME[kind]}</Text>
                <Text fz={20} fw={700}>{percent(now[kind])}</Text>
                <Progress value={now[kind] * 100} color={color} size="md" aria-label={LOAD_NAME[kind]} />
                <Text c="dimmed" size="xs" mt={4}>{size[kind]}</Text>
              </div>
            );
          })}
        </SimpleGrid>
      </Panel>

      <Panel title="Theo thời gian"><LoadChart stats={data} /></Panel>

      {span > 1 && (
        <Panel title="Từng ngày" aside={<Text c="dimmed">Mức cao nhất trong ngày</Text>}>
          <TableScrollContainer minWidth={560}>
            <Table tabularNums>
              <TableThead><TableTr><TableTh>Ngày</TableTh><TableTh ta="right">Đông nhất</TableTh><TableTh ta="right">Lúc</TableTh><TableTh ta="right">Trung bình</TableTh><TableTh ta="right">Số người có chơi</TableTh><TableTh ta="right">CPU</TableTh><TableTh ta="right">RAM</TableTh></TableTr></TableThead>
              <TableTbody>{data.days.filter((d) => d.top).map((d) => <TableTr key={d.day}><TableTd>{dayName(d.day)}</TableTd><TableTd ta="right">{num(d.top!.online)}</TableTd><TableTd ta="right">{clock.format(d.busiestAt!)}</TableTd><TableTd ta="right">{num(Math.round(d.average))}</TableTd><TableTd ta="right">{num(d.players)}</TableTd><TableTd ta="right">{percent(d.top!.cpu)}</TableTd><TableTd ta="right">{percent(d.top!.ram)}</TableTd></TableTr>)}</TableTbody>
            </Table>
          </TableScrollContainer>
        </Panel>
      )}
    </>
  );
}
