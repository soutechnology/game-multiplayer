import Form from "next/form";
import Image from "next/image";
import Link from "next/link";
import { BOSS, DISASTER, FEEDBACK_NAME, LEVEL_NAME, LOAD_NAME, SEASON_WEEKS, SUSPICIONS, type FeedbackLine, type Listing, type LoadStats, type PlayerList, type ReportLine, type SeasonPlan, type SuspicionLine, type Upcoming } from "@game/shared";
import { AutoRefresh } from "../../lib/AutoRefresh.tsx";
import { Icon } from "../../lib/Icon.tsx";
import { LoadChart } from "../../lib/LoadChart.tsx";
import { load } from "../../lib/api.ts";
import { evidence } from "../../lib/evidence.ts";
import { ago, num, onDay } from "../../lib/format.ts";
import { BOSS_ICON, DISASTER_ICON, MAP_ICON } from "../../lib/icons.ts";

const KIND: Record<Upcoming["kind"], string> = { thien_tai: "Thiên tai", trum: "Trùm", mo_cua: "Mở cửa" };
const MOST = 5;

export default async function Page() {
  const [{ data: players, error }, { data: reports }, { data: feedback }, { data: plan }, { data: signs }, { data: power }] = await Promise.all([
    load<PlayerList>("/players"), load<Listing<ReportLine>>("/reports"), load<Listing<FeedbackLine>>("/feedback"), load<SeasonPlan>("/lich"), load<Listing<SuspicionLine>>("/signs"), load<LoadStats>("/load"),
  ]);
  const waiting = [
    ...(reports?.rows ?? []).map((r) => ({ id: r.line, at: r.at, icon: "bao_cao" as const, to: "/bao-cao", title: `${r.player} bị báo cáo`, text: r.text })),
    ...(feedback?.rows ?? []).map((f) => ({ id: f.id, at: f.at, icon: "gop_y" as const, to: "/gop-y", title: `${f.player}: ${FEEDBACK_NAME[f.kind].toLowerCase()}`, text: f.text })),
  ].sort((a, b) => b.at - a.at);
  const total = (reports?.total ?? 0) + (feedback?.total ?? 0);
  // Máy chủ trả dấu hiệu nặng trước. Mức "Để ý" chưa phải việc gấp nên chỉ nằm ở trang Điều tra.
  const odd = (signs?.rows ?? []).filter((s) => s.level > 1);
  const iconOf = (event: Upcoming) => event.kind === "trum" ? BOSS_ICON : Object.entries(DISASTER_ICON).find(([kind]) => DISASTER[kind as keyof typeof DISASTER_ICON].name === event.name)?.[1] ?? MAP_ICON;

  return (
    <>
      <AutoRefresh />
      <div className="head">
        <div>
          <h1>Tổng quan</h1>
          {players && <p className="status"><span className="dot">Game đang chạy</span><span><b>{num(players.online)}</b> người đang chơi</span><span><b>{num(players.total)}</b> tài khoản</span></p>}
        </div>
        <Form action="/nguoi-choi" className="search">
          <input name="q" type="search" maxLength={40} placeholder="Tìm người chơi theo tên" aria-label="Tìm người chơi theo tên" />
          <button className="primary">Tìm</button>
        </Form>
      </div>
      {error && <p className="error" role="alert">{error}</p>}

      {power && power.upgrades.length > 0 && (
        <Link href="/suc-may" className="notice" data-level={power.upgrades[0]!.level}><b>{power.upgrades[0]!.level === 3 ? "Máy chủ sắp quá sức, cần nâng cấp." : "Máy chủ bắt đầu nặng, nên chuẩn bị nâng cấp."}</b> {power.upgrades.map((u) => `${LOAD_NAME[u.kind]} có lúc tới ${Math.round(u.top * 100)}%`).join(", ")}.</Link>
      )}
      {signs && (odd.length === 0 ? <p className="good">Không thấy người chơi nào có dấu hiệu bất thường.</p> : (
        <section className="panel">
          <header><h2>{num(odd.length)} chuyện bất thường</h2><Link href="/dieu-tra">Xem tất cả</Link></header>
          <ul className="alerts">
            {odd.slice(0, MOST).map((s) => (
              <li key={s.id} data-level={s.level}><span className="tag" data-level={s.level}>{LEVEL_NAME[s.level]}</span><div><b>{s.player}: {SUSPICIONS[s.kind].name.toLowerCase()}</b><span>{evidence(s)}</span></div><Link className="button" href={`/nguoi-choi/${s.playerId}/so`}>Xem</Link></li>
            ))}
          </ul>
        </section>
      ))}

      {power && (
        <section className="panel">
          <header><h2>Người trực tuyến 24 giờ qua</h2><Link href="/suc-may">Xem thêm CPU, RAM</Link></header>
          <LoadChart stats={power} power={false} />
        </section>
      )}

      <div className="two">
        <section className="panel">
          <header><h2>{total ? `${num(total)} báo cáo, góp ý đang chờ` : "Báo cáo và góp ý"}</h2></header>
          {waiting.length === 0 ? <p className="empty">Không có báo cáo hay góp ý nào đang chờ.</p> : (
            <ul className="rows">
              {waiting.slice(0, MOST).map((w) => (
                <li key={w.id}><Link href={w.to}><Icon name={w.icon} /><span className="what"><b>{w.title}</b><span>{w.text}</span></span><time>{ago(w.at)}</time></Link></li>
              ))}
            </ul>
          )}
        </section>
        <section className="panel">
          <header><h2>Sắp diễn ra</h2></header>
          {plan?.upcoming.length ? (
            <ul className="next">
              {plan.upcoming.map((u) => <li key={`${u.at}${u.name}`}><Image src={iconOf(u)} alt="" unoptimized /><div><b>{u.kind === "mo_cua" ? u.name : `${KIND[u.kind]}: ${u.name}`}</b><span className="muted">{onDay(u.at)}</span></div></li>)}
            </ul>
          ) : <p className="empty">Chưa có sự kiện nào trong lịch.</p>}
        </section>
      </div>

      {plan && (
        <section className="panel">
          <header><h2>Lịch mùa này: ngày {num(plan.day)}, tuần {plan.week} trên {SEASON_WEEKS}</h2><Link href="/may-chu">Đổi lịch</Link></header>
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
        </section>
      )}
    </>
  );
}
