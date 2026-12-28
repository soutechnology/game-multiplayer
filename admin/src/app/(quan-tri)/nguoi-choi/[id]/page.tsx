import { randomUUID } from "node:crypto";
import { Alert, Group, SimpleGrid, Text } from "@mantine/core";
import type { Metadata } from "next";
import Image from "next/image";
import { FACTION_NAME, ORIGIN, RESOURCES, RESOURCE_NAME, SUSPICIONS, type Dossier, type PlayerDetail } from "@game/shared";
import { Icon, type IconName } from "../../../../lib/Icon.tsx";
import { load } from "../../../../lib/api.ts";
import { ACT_NAME, ago, giftText, num, until, when } from "../../../../lib/format.ts";
import { ICON } from "../../../../lib/icons.ts";
import { Back, Empty, LinkButton, PageHead, Panel, Say } from "../../../../lib/ui.tsx";
import { Actions } from "./Actions.tsx";

export const metadata: Metadata = { title: "Người chơi" };

export default async function Page({ params }: PageProps<"/nguoi-choi/[id]">) {
  const { id } = await params;
  const path = `/players/${encodeURIComponent(id)}`;
  const [{ data: p, error }, { data: file }] = await Promise.all([load<PlayerDetail>(path), load<Dossier>(`${path}/dossier`)]);
  const odd = file?.suspicions.filter((s) => s.closedAt === null && s.level > 1) ?? [];
  const back = <Back href="/nguoi-choi">Người chơi</Back>;
  if (!p) return <>{back}<Say tone="bad">{error}</Say></>;
  const history = [
    ...p.gifts.map((g) => ({ id: g.id, at: g.at, admin: g.admin, icon: "tang_qua" as IconName, title: `Tặng ${giftText(g.bag, g.minutes, g.items)}`, reason: g.reason })),
    ...p.acts.map((a) => ({ id: a.id, at: a.at, admin: a.admin, icon: "bao_cao" as IconName, title: ACT_NAME[a.act] + (a.act === "khoa" || a.act === "cam_chat" ? `, ${until(a.until)}` : ""), reason: a.reason })),
  ].sort((a, b) => b.at - a.at);
  const facts: [string, string | number][] = [
    ["Phe", FACTION_NAME[p.faction]], ["Liên minh", p.tag ?? "Chưa vào"], ["Xuất thân", ORIGIN[p.origin].name],
    ["Bậc Trại", p.marks], ["Lực chiến", num(p.power)], ["Lính", num(p.soldiers)], ["Dân", num(p.people)],
    ["Mã khôi phục", p.recoverable ? "Đã có" : "Chưa có"],
  ];
  return (
    <>
      {back}
      <PageHead title={p.name} lead={p.online ? <span className="dot">Đang chơi</span> : `Chơi lần cuối ${ago(p.seenAt)}`}>
        <LinkButton href={`/nguoi-choi/${p.id}/so`} leftSection={<Icon name="dieu_tra" />}>Xem sổ của cải</LinkButton>
      </PageHead>
      {odd.length > 0 && (
        <Alert color="red" title={`${odd.length} chuyện bất thường chưa xem`}>
          <Group justify="space-between" gap="sm"><Text>{odd.map((s) => SUSPICIONS[s.kind].name).join(". ")}.</Text><LinkButton href={`/nguoi-choi/${p.id}/so`} size="xs">Xem ngay</LinkButton></Group>
        </Alert>
      )}
      <Actions playerId={p.id} name={p.name} penalties={p.penalties} firstId={randomUUID()} />
      <SimpleGrid cols={{ base: 1, md: 2 }} spacing="md">
        <Panel title="Thông tin">
          <dl className="facts">{facts.map(([name, value]) => <div key={name}><dt>{name}</dt><dd>{value}</dd></div>)}</dl>
        </Panel>
        <Panel title="Đang có trong trại">
          <dl className="facts">
            {RESOURCES.map((r) => <div key={r}><dt><Image src={ICON[r]} alt="" width={20} height={20} unoptimized />{RESOURCE_NAME[r]}</dt><dd>{num(p.resources[r])}</dd></div>)}
            <div><dt><Image src={ICON.minutes} alt="" width={20} height={20} unoptimized />Phút rút ngắn</dt><dd>{num(p.minutes)}</dd></div>
            {p.flames > 0 && <div><dt>Lửa Thiêng</dt><dd>{num(p.flames)}</dd></div>}
          </dl>
        </Panel>
      </SimpleGrid>
      <Panel title="Quà và hình phạt đã nhận">
        {history.length === 0 ? <Empty>Chưa tặng quà hay phạt người này lần nào.</Empty> : (
          <ul className="list">
            {history.map((h) => <li key={h.id} className="row"><Icon name={h.icon} /><div><b>{h.title}</b><Text>{h.reason}</Text></div><Text c="dimmed" className="meta">{h.admin}, {when(h.at)}</Text></li>)}
          </ul>
        )}
      </Panel>
    </>
  );
}
