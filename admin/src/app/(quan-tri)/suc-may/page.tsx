import type { Metadata } from "next";
import Link from "next/link";
import { LOADS, LOAD_LIMIT, LOAD_NAME, type LoadKind, type LoadStats, type Upgrade } from "@game/shared";
import { AutoRefresh } from "../../../lib/AutoRefresh.tsx";
import { LoadChart } from "../../../lib/LoadChart.tsx";
import { load } from "../../../lib/api.ts";
import { num, when } from "../../../lib/format.ts";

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
  if (!data) return <><h1>Trực tuyến và sức máy</h1><p className="error" role="alert">{error}</p></>;
  const { now, machine, yesterday, record, upgrades } = data;
  const today = data.days[0];
  const change = yesterday === null ? null : now.online - yesterday;
  const size: Record<LoadKind, string> = { cpu: `Máy có ${num(machine.cores)} nhân`, busy: "Mỗi thế giới dùng một nhân", ram: `Tổng ${num(Math.round(machine.ram / GB))} GB`, disk: `Tổng ${num(Math.round(machine.disk / GB))} GB` };
  return (
    <>
      <AutoRefresh />
      <div className="head">
        <div><h1>Trực tuyến và sức máy</h1><p className="lead">Bao nhiêu người đang chơi, và máy chủ còn gánh nổi không. Tự cập nhật mỗi phút.</p></div>
        <nav className="tabs" aria-label="Khoảng thời gian">{SPANS.map(([n, name]) => <Link key={n} href={`/suc-may?ngay=${n}`} aria-current={n === span ? "page" : undefined}>{name}</Link>)}</nav>
      </div>

      {upgrades.length === 0 ? <p className="good">Máy chủ còn dư sức, chưa cần nâng cấp.</p> : (
        <section className="panel">
          <header><h2>{upgrades.some((u) => u.level === 3) ? "Cần nâng cấp máy chủ" : "Nên chuẩn bị nâng cấp máy chủ"}</h2></header>
          <ul className="alerts">{upgrades.map((u) => <li key={u.kind} data-level={u.level}><span className="tag" data-level={u.level}>{u.level === 3 ? "Nâng ngay" : "Chuẩn bị"}</span><div><b>{LOAD_NAME[u.kind]}: {ADVICE[u.kind]}</b><span>{story(u)}</span></div></li>)}</ul>
        </section>
      )}

      <ul className="tally">
        <li><b>{num(now.online)}</b> người đang trực tuyến<small>{change === null ? "Chưa có số hôm qua để so" : change === 0 ? "Bằng giờ này hôm qua" : `${change > 0 ? "Hơn" : "Kém"} giờ này hôm qua ${num(Math.abs(change))} người`}</small></li>
        <li><b>{today?.top ? num(today.top.online) : "0"}</b> đông nhất hôm nay<small>{today?.busiestAt ? `Lúc ${clock.format(today.busiestAt)}` : "Chưa ghi được lần nào"}</small></li>
        <li><b>{num(record?.online ?? 0)}</b> đông nhất từ trước tới nay<small>{record ? when(record.at) : "Chưa ghi được lần nào"}</small></li>
      </ul>

      <section className="panel">
        <header><h2>Máy chủ lúc này</h2><span className="muted">Từ {percent(LOAD_LIMIT.soon)} là vàng, từ {percent(LOAD_LIMIT.now)} là đỏ</span></header>
        <dl className="gauges">{LOADS.map((kind) => <div key={kind} data-level={levelOf(now[kind])}><dt>{LOAD_NAME[kind]}</dt><dd>{percent(now[kind])}</dd><span className="gauge"><i style={{ width: percent(now[kind]) }} /></span><small>{size[kind]}</small></div>)}</dl>
      </section>

      <section className="panel"><LoadChart stats={data} /></section>

      {span > 1 && (
        <section className="panel">
          <header><h2>Từng ngày</h2><span className="muted">Mức cao nhất trong ngày</span></header>
          <div className="scroll">
            <table>
              <thead><tr><th>Ngày</th><th className="n">Đông nhất</th><th className="n">Lúc</th><th className="n">Trung bình</th><th className="n">Số người có chơi</th><th className="n">CPU</th><th className="n">RAM</th></tr></thead>
              <tbody>{data.days.filter((d) => d.top).map((d) => <tr key={d.day}><td className="time">{dayName(d.day)}</td><td className="n">{num(d.top!.online)}</td><td className="n">{clock.format(d.busiestAt!)}</td><td className="n">{num(Math.round(d.average))}</td><td className="n">{num(d.players)}</td><td className="n">{percent(d.top!.cpu)}</td><td className="n">{percent(d.top!.ram)}</td></tr>)}</tbody>
            </table>
          </div>
        </section>
      )}
    </>
  );
}
