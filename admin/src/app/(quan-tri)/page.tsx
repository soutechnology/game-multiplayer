import { Alert, Button, Grid, GridCol, Group, SimpleGrid, TextInput, Text } from "@mantine/core";
import Form from "next/form";
import Image from "next/image";
import Link from "next/link";
import { BOSS, DISASTER, FEEDBACK_NAME, LEVEL_NAME, LOAD_NAME, SEASON_WEEKS, SUSPICIONS, type FeedbackLine, type Inbox, type Listing, type LoadStats, type PlayerList, type ReportLine, type SeasonPlan, type SuspicionLine, type Upcoming } from "@game/shared";
import { AutoRefresh } from "../../lib/AutoRefresh.tsx";
import { Icon } from "../../lib/Icon.tsx";
import { LoadChart } from "../../lib/LoadChart.tsx";
import { load } from "../../lib/api.ts";
import { evidence } from "../../lib/evidence.ts";
import { ago, num, onDay } from "../../lib/format.ts";
import { BOSS_ICON, DISASTER_ICON, MAP_ICON } from "../../lib/icons.ts";
import { Empty, LinkButton, PageHead, Panel, Say, Tag, TextLink } from "../../lib/ui.tsx";

const KIND: Record<Upcoming["kind"], string> = { thien_tai: "Thiên tai", trum: "Trùm", mo_cua: "Mở cửa" };
const MOST = 5;

/** Một ô số to ở đầu trang, bấm vào là tới chỗ xem kỹ. */
function Stat({ href, value, name, hint, level }: { href: string; value: string; name: string; hint?: string; level?: number | undefined }) {
  return <Link href={href} className="stat" data-level={level}><b>{value}</b><span>{name}</span>{hint && <small>{hint}</small>}</Link>;
}

export default async function Page() {
  const [{ data: players, error }, { data: reports }, { data: feedback }, { data: plan }, { data: signs }, { data: power }, { data: inbox }] = await Promise.all([
    load<PlayerList>("/players"), load<Listing<ReportLine>>("/reports"), load<Listing<FeedbackLine>>("/feedback"), load<SeasonPlan>("/lich"), load<Listing<SuspicionLine>>("/signs"), load<LoadStats>("/load"), load<Inbox>("/inbox"),
  ]);
  const waiting = [
    ...(reports?.rows ?? []).map((r) => ({ id: r.line, at: r.at, icon: "bao_cao" as const, to: "/bao-cao", title: `${r.player} bị báo cáo`, text: r.text })),
    ...(feedback?.rows ?? []).map((f) => ({ id: f.id, at: f.at, icon: "gop_y" as const, to: "/gop-y", title: `${f.player}: ${FEEDBACK_NAME[f.kind].toLowerCase()}`, text: f.text })),
  ].sort((a, b) => b.at - a.at);
  const total = (reports?.total ?? 0) + (feedback?.total ?? 0);
  // Máy chủ trả dấu hiệu nặng trước. Mức "Để ý" chưa phải việc gấp nên chỉ nằm ở trang Điều tra.
  const odd = (signs?.rows ?? []).filter((s) => s.level > 1);
  const minor = (signs?.rows.length ?? 0) - odd.length;
  const worst = power?.upgrades[0];
  const iconOf = (event: Upcoming) => event.kind === "trum" ? BOSS_ICON : Object.entries(DISASTER_ICON).find(([kind]) => DISASTER[kind as keyof typeof DISASTER_ICON].name === event.name)?.[1] ?? MAP_ICON;

  return (
    <>
      <AutoRefresh />
      <PageHead title="Tổng quan" lead={players ? "Game đang chạy. Số liệu tự cập nhật mỗi phút." : undefined}>
        <Form action="/nguoi-choi">
          <Group gap={6} wrap="nowrap">
            <TextInput name="q" type="search" maxLength={40} placeholder="Tìm người chơi theo tên" aria-label="Tìm người chơi theo tên" w={220} />
            <Button type="submit">Tìm</Button>
          </Group>
        </Form>
      </PageHead>
      {error && <Say tone="bad">{error}</Say>}

      {players && (
        <SimpleGrid cols={{ base: 2, md: 4 }} spacing="sm">
          <Stat href="/suc-may" value={num(players.online)} name="người đang chơi" hint={`${num(players.total)} tài khoản`} />
          <Stat href="/dieu-tra" value={num(odd.length)} name="chuyện bất thường" hint={[odd.length ? "Nên xem" : "Không có gì gấp", minor > 0 && `thêm ${num(minor)} chuyện nhỏ để ý`].filter(Boolean).join(", ")} level={odd.length ? Math.max(...odd.map((s) => s.level)) : undefined} />
          <Stat href={inbox?.reports || !inbox?.feedback ? "/bao-cao" : "/gop-y"} value={num(total)} name="báo cáo, góp ý chờ" hint={total ? "Cần trả lời" : "Đã xử lý hết"} level={total ? 2 : undefined} />
          <Stat href="/suc-may" value={worst ? (worst.level === 3 ? "Quá tải" : "Hơi nặng") : "Ổn"} name="sức máy chủ" hint={worst ? "Xem lời khuyên nâng cấp" : "Còn dư sức"} level={worst?.level} />
        </SimpleGrid>
      )}

      {worst && (
        <Alert color={worst.level === 3 ? "red" : "yellow"} title={worst.level === 3 ? "Máy chủ sắp quá sức, cần nâng cấp" : "Máy chủ bắt đầu nặng, nên chuẩn bị nâng cấp"}>
          {power!.upgrades.map((u) => `${LOAD_NAME[u.kind]} có lúc tới ${Math.round(u.top * 100)}%`).join(", ")}. <TextLink href="/suc-may">Xem nên nâng gì</TextLink>
        </Alert>
      )}
      {signs && (odd.length === 0 ? <Say tone="good">Không thấy người chơi nào có dấu hiệu bất thường.</Say> : (
        <Panel title={`${num(odd.length)} chuyện bất thường`} aside={<TextLink href="/dieu-tra">Xem tất cả</TextLink>}>
          <ul className="alerts">
            {odd.slice(0, MOST).map((s) => (
              <li key={s.id} data-level={s.level}><Tag level={s.level}>{LEVEL_NAME[s.level]}</Tag><div><b>{s.player}: {SUSPICIONS[s.kind].name.toLowerCase()}</b><Text c="dimmed">{evidence(s)}</Text></div><LinkButton href={`/nguoi-choi/${s.playerId}/so`} size="xs">Xem</LinkButton></li>
            ))}
          </ul>
        </Panel>
      ))}

      <Grid gap="md">
        <GridCol span={{ base: 12, lg: 7 }}>
          {power && <Panel title="Người trực tuyến 24 giờ qua" aside={<TextLink href="/suc-may">Xem thêm CPU, RAM</TextLink>}><LoadChart stats={power} power={false} /></Panel>}
        </GridCol>
        <GridCol span={{ base: 12, lg: 5 }}>
          <Panel title="Sắp diễn ra">
            {plan?.upcoming.length ? (
              <ul className="list">
                {plan.upcoming.map((u) => <li key={`${u.at}${u.name}`} className="row"><Image src={iconOf(u)} alt="" width={28} height={28} unoptimized /><div><b>{u.kind === "mo_cua" ? u.name : `${KIND[u.kind]}: ${u.name}`}</b><Text c="dimmed">{onDay(u.at)}</Text></div></li>)}
              </ul>
            ) : <Empty>Chưa có sự kiện nào trong lịch.</Empty>}
          </Panel>
        </GridCol>
      </Grid>

      <Panel title={total ? `${num(total)} báo cáo, góp ý đang chờ` : "Báo cáo và góp ý"}>
        {waiting.length === 0 ? <Empty>Không có báo cáo hay góp ý nào đang chờ.</Empty> : (
          <ul className="list">
            {waiting.slice(0, MOST).map((w) => (
              <li key={w.id}><Link href={w.to} className="row"><Icon name={w.icon} /><div><b>{w.title}</b><Text c="dimmed" truncate>{w.text}</Text></div><Text c="dimmed" component="time">{ago(w.at)}</Text></Link></li>
            ))}
          </ul>
        )}
      </Panel>

      {plan && (
        <Panel title={`Lịch mùa này: ngày ${num(plan.day)}, tuần ${plan.week} trên ${SEASON_WEEKS}`} aside={<TextLink href="/may-chu">Đổi lịch</TextLink>}>
          <ol className="season" tabIndex={0} aria-label="Lịch mười tuần">
            {plan.weeks.map((w) => (
              <li key={w.week} className={w.week === plan.week ? "now" : w.week < plan.week ? "past" : ""}>
                <strong>{w.week === plan.week ? "Tuần này" : `Tuần ${w.week}`}</strong>
                {w.opens.map((o) => <span key={o} className="open">Mở {o}</span>)}
                {w.disaster && w.disaster !== "dien_tap" && <span><Image src={DISASTER_ICON[w.disaster]} alt="" unoptimized />{DISASTER[w.disaster].name}{w.storm && ", bão biển"}</span>}
                {w.disaster === "dien_tap" && <span>{w.storm ? "Bão biển" : "Diễn tập"}</span>}
                {w.boss && <span><Image src={BOSS_ICON} alt="Trùm" unoptimized />{BOSS[w.boss].name}</span>}
              </li>
            ))}
          </ol>
        </Panel>
      )}
    </>
  );
}
