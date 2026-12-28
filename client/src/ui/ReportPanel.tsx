import { useState, type ReactNode } from "react";
import { tuning, BEAST, GENERAL, LEADER_NAME, RESOURCES, RESOURCE_NAME, countTroops, lossReason, GOOD_NAME, REGION, type General, type BattleEnd, type BattleOrder, type Beast, type Haul, type Report } from "@game/shared";
import { BossReport, bossHeadline } from "./BossCards.tsx";
import { listTroops } from "./BuildingPanel.tsx";
import { giftText } from "./GiftNotice.tsx";
import { natureHeadline, natureIcon, natureText } from "./NaturePanel.tsx";
import { Icon, Sheet, Tabs, num } from "./common.tsx";

const clock = new Intl.DateTimeFormat("vi-VN", { hour: "2-digit", minute: "2-digit" });
const date = new Intl.DateTimeFormat("vi-VN", { weekday: "long", day: "2-digit", month: "2-digit" });

/** Ngăn lọc của Nhật ký, và loại tin nào nằm ở ngăn nào. */
type Page = "tat_ca" | "tran" | "thu" | "tin";
const PAGES = [["tat_ca", "Tất cả"], ["tran", "Trận đánh"], ["thu", "Thu thập"], ["tin", "Tin báo"]] as const;
const PAGE_OF: Record<Report["kind"], Exclude<Page, "tat_ca">> = {
  battle: "tran", duel: "tran", boss: "tran", gather: "thu", recon: "thu", note: "tin", gift: "tin", strike: "tin", aftermath: "tin",
};

export function ReportPanel({ reports, onShow, onClose }: { reports: readonly Report[]; onShow: (x: number, y: number) => void; onClose: () => void }) {
  const [page, setPage] = useState<Page>("tat_ca");
  const [open, setOpen] = useState<ReadonlySet<string>>(new Set());
  const toggle = (id: string) => setOpen((was) => new Set(was.has(id) ? [...was].filter((x) => x !== id) : [...was, id]));
  const shown = reports.filter((r) => page === "tat_ca" || PAGE_OF[r.kind] === page);
  // Tin đã xếp mới trước, nên các ngày cũng ra đúng thứ tự. Không dùng Map.groupBy vì máy cũ chưa có.
  const days = new Map<string, Report[]>();
  for (const r of shown) days.set(dayName(r.at), [...(days.get(dayName(r.at)) ?? []), r]);
  return (
    <Sheet title="Nhật ký" icon={<Icon name="kham_pha" size={52} />} onClose={onClose} wide>
      <Tabs value={page} options={PAGES} onChange={setPage} />
      <div className="nk-list">
        {shown.length === 0 && <p className="muted">{reports.length ? "Chưa có gì ở mục này." : "Chưa có gì. Trận đánh và chuyến thu thập sẽ được ghi lại ở đây."}</p>}
        {[...days].map(([name, list]) => (
          <section key={name} className="nk-day">
            <h3>{name}</h3>
            {list.map((r) => <Entry key={r.id} report={r} open={open.has(r.id)} onToggle={() => toggle(r.id)} onShow={onShow} />)}
          </section>
        ))}
      </div>
    </Sheet>
  );
}

function showOnMap(r: Report): boolean {
  if (r.kind === "gift") return false;
  if (r.kind !== "note") return true;
  // Phản hồi góp ý cũ chỉ có lời nhắn và tọa độ trại mặc định.
  return r.showOnMap ?? !r.text.startsWith("Ban quản trị trả lời góp ý của bạn:");
}

function dayName(at: number): string {
  const day = new Date(at).toDateString();
  const yesterday = new Date();
  yesterday.setDate(yesterday.getDate() - 1);
  if (day === new Date().toDateString()) return "Hôm nay";
  if (day === yesterday.toDateString()) return "Hôm qua";
  const text = date.format(at);
  return text.charAt(0).toUpperCase() + text.slice(1);
}

/** Một dòng nhật ký: thu gọn chỉ còn việc gì, kết quả và giờ, bấm vào mới bày chi tiết. Không có onToggle thì mở sẵn. */
function Entry({ report: r, open, onToggle, onShow }: { report: Report; open: boolean; onToggle?: () => void; onShow: (x: number, y: number) => void }) {
  const { icon, title, tag, tone = "", summary } = digest(r);
  const Head = onToggle ? "button" : "div";
  return (
    <article className={`nk ${tone}`}>
      <Head className="nk-head" {...(onToggle && { onClick: onToggle, "aria-expanded": open })}>
        <span className="nk-icon"><Icon name={icon} size={30} /></span>
        <span className="nk-text">
          <span className="nk-title">{tag && <b className="nk-tag">{tag}</b>}<strong>{title}</strong></span>
          <span className="nk-sum">{summary}</span>
        </span>
        <span className="nk-side"><time>{clock.format(r.at)}</time>{onToggle && <i />}</span>
      </Head>
      {open && (
        <div className="nk-body">
          <Details report={r} />
          {showOnMap(r) && <button className="link" onClick={() => onShow(r.x, r.y)}>Xem trên bản đồ</button>}
        </div>
      )}
    </article>
  );
}

interface Digest { icon: string; title: string; summary: ReactNode; tag?: string; tone?: "won" | "lost" }

/** Phần luôn thấy của một dòng. */
function digest(r: Report): Digest {
  const result = (won: boolean): Pick<Digest, "tag" | "tone"> => (won ? { tag: "Thắng", tone: "won" } : { tag: "Thua", tone: "lost" });
  switch (r.kind) {
    case "battle": return { icon: "tan_cong", title: `${foeName(r)} cấp ${r.level}`, ...result(r.won), summary: r.solo ? `${LEADER_NAME[r.chief!]} mất ${r.solo.loss}% máu` : hurt(countTroops(r.fallen)) };
    case "duel": return { icon: "tan_cong", title: `Quân của ${r.foe.tag ? `[${r.foe.tag}] ` : ""}${r.foe.name}`, ...result(r.won), summary: r.solo ? `${LEADER_NAME[r.chief!]} mất ${r.solo.loss}% máu` : hurt(countTroops(r.fallen)) };
    case "boss": return { icon: "trum", title: bossHeadline(r), ...(r.won ? { tag: "Thắng", tone: "won" as const } : {}), summary: r.reward ? "Thưởng đã về trại" : "Không có thưởng lượt này" };
    case "gather": return { icon: r.resource, title: "Thu thập về", summary: <Chips items={[
      { icon: r.resource, label: GOOD_NAME[r.resource], text: num(r.amount) },
      ...(r.extra ? [{ icon: r.extra.material, label: GOOD_NAME[r.extra.material], text: num(r.extra.count) }] : []),
      ...(r.gems ? [{ text: `${r.gems} Ngọc Triều` }] : []),
    ]} /> };
    case "recon": return { icon: "do_tham", title: `Thám thính mỏ ${GOOD_NAME[r.resource].toLowerCase()}`, summary: r.armies.length ? `${r.armies.length} đội phe khác, ${num(r.armies.reduce((n, a) => n + a.soldiers, 0))} lính` : "Không thấy quân phe khác" };
    case "gift": return { icon: "kho_do", title: r.code ? `Mã quà ${r.code}` : "Quà của ban quản trị", summary: giftText(r) };
    case "strike":
    case "aftermath": return { icon: natureIcon(r.event), title: natureHeadline(r), summary: natureText(r) };
    case "note": return { icon: "chat", title: "Tin báo", summary: r.text };
  }
}

const hurt = (count: number) => (count ? `${num(count)} lính bị thương` : "Không lính nào bị thương");

/** Phần mở ra khi bấm vào một dòng. */
function Details({ report: r }: { report: Report }) {
  if (r.kind === "battle") return <BattleReport report={r} />;
  if (r.kind === "duel") return <DuelReport report={r} />;
  if (r.kind === "boss") return <BossReport report={r} />;
  if (r.kind === "recon") return <ReconList report={r} />;
  if (r.kind === "gift") return <p>{r.note}</p>;
  if (r.kind === "gather" && r.round > 3) return <p className="muted">Đã quá ba vòng hôm nay nên được ít hơn.</p>;
  return null;
}

/** Bảng kết quả hiện giữa màn ngay sau trận, cùng số liệu với Nhật ký. Chỉ đóng khi người chơi bấm. */
export function ResultSheet({ report, onShow, onClose }: { report: Report; onShow: (x: number, y: number) => void; onClose: () => void }) {
  return (
    <Sheet title="Kết quả trận đánh" icon={<Icon name="tan_cong" size={52} />} onClose={onClose} wide>
      <Entry report={report} open onShow={onShow} />
      <button className="primary" onClick={onClose}>Đóng</button>
    </Sheet>
  );
}

interface Chip { text: string; icon?: string; label?: string }
function Chips({ items }: { items: readonly Chip[] }) {
  return <span className="nk-chips">{items.map((c, i) => <span key={i} {...(c.label && { title: c.label, "aria-label": `${c.label} ${c.text}` })}>{c.icon && <Icon name={c.icon} size={18} />}{c.text}</span>)}</span>;
}

/** Được hay mất gì, mỗi nhóm một dòng có tên. */
function Loot({ name, items, bad }: { name: string; items: readonly Chip[]; bad?: boolean }) {
  return <div className={`nk-loot ${bad ? "bad" : ""}`}><b>{name}</b><Chips items={items} /></div>;
}
const haulChips = ({ resource, amount, gems }: Haul): Chip[] => [{ icon: resource, label: GOOD_NAME[resource], text: num(amount) }, ...(gems ? [{ text: `${gems} Ngọc Triều` }] : [])];

/** Hai bên đặt cạnh nhau, mỗi số một hàng có tên. */
function Sides({ ours, theirs, foe }: { ours: [string, string][]; theirs: [string, string][]; foe: string }) {
  const side = (className: string, name: string, rows: [string, string][]) => (
    <div className={className}><h4>{name}</h4><dl>{rows.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl></div>
  );
  return <div className="nk-sides">{side("ours", "Quân bạn", ours)}{side("theirs", foe, theirs)}</div>;
}

function DuelReport({ report: r }: { report: Extract<Report, { kind: "duel" }> }) {
  return (
    <>
      {r.won && <Stars lost={r.solo ? r.solo.loss / 100 : countTroops(r.fallen) / Math.max(1, countTroops(r.sent))} />}
      {!r.won && r.end && <p className="warn">{lossReason(r.end, Boolean(r.solo))}</p>}
      <Sides foe="Bên kia"
        ours={r.solo ? [["Đi một mình", LEADER_NAME[r.chief!]], ["Máu mất", `${r.solo.loss}%`]] : [["Ra trận", num(countTroops(r.sent))], ["Bị thương", num(countTroops(r.fallen))]]}
        theirs={[["Ra trận", num(r.enemy)], ["Còn lại", num(r.enemyLeft)]]} />
      {countTroops(r.fallen) > 0 && <p className="muted">Bị thương: {listTroops(r.fallen)}.</p>}
      <Revived count={r.revived} />
      <Losses lost={r.lost} grave={r.grave} />
      {Boolean(r.dead) && <p className="muted">Trong số đó {num(r.dead!)} người chết hẳn, vì trận ở vùng giữa.</p>}
      {r.looted && <Loot name="Lấy được" items={haulChips(r.looted)} />}
      {r.robbed && <Loot name="Bị lấy mất" items={haulChips(r.robbed)} bad />}
      {r.seized && <p>Quân ở lại khai thác mỏ này.</p>}
      <Orders orders={r.orders} />
    </>
  );
}

/** Thắng càng ít tổn thất càng nhiều sao: 3 sao khi mất không quá 1/10, 2 sao khi không quá một nửa. */
function Stars({ lost }: { lost: number }) {
  const stars = lost <= 0.1 ? 3 : lost <= 0.5 ? 2 : 1;
  return <p className="stars" role="img" aria-label={`${stars} trên 3 sao`}>{"★".repeat(stars)}<span>{"★".repeat(3 - stars)}</span></p>;
}

/** Biểu đồ đếm cả người gục rồi được cứu, nên ghi ra cho khớp với số bị thương. */
function Revived({ count }: { count: number | undefined }) {
  return count ? <p>{num(count)} lính hồi lại sau trận.</p> : null;
}

/** Tướng tử trận hoặc trọng thương sau trận. */
function Losses({ lost = [], grave = [] }: { lost?: General[] | undefined; grave?: General[] | undefined }) {
  return <>
    {lost.map((g) => <p key={g} className="warn">{LEADER_NAME[g]} đã tử trận.</p>)}
    {grave.map((g) => <p key={g} className="warn">{LEADER_NAME[g]} trọng thương, cần dưỡng thương trước khi đánh tiếp ở vùng giữa.</p>)}
  </>;
}

/** Lệnh tướng đã ra trong trận. */
function Orders({ orders = [] }: { orders?: BattleOrder[] | undefined }) {
  return ([0, 1] as const).map((side) => {
    const casts = orders.filter((o) => o.side === side);
    const { general } = casts[0] ?? {};
    return general && <p key={side} className="muted">Nhịp {casts.map((o) => o.beat).join(", ")}: {GENERAL[general].name} {side ? "bên kia" : "của bạn"} đầy nộ, ra lệnh {GENERAL[general].order}.</p>;
  });
}

/** Bầy thú, hoặc Đám Cướp Đói. */
export const foeName = ({ beast, bandit }: { beast: Beast; bandit?: true }): string => (bandit ? "Đám Cướp Đói" : BEAST[beast].name);
/** Các đội phe khác trinh sát đếm được ở một mỏ. */
export function ReconList({ report: r }: { report: Extract<Report, { kind: "recon" }> }) {
  if (!r.armies.length) return <p>Không thấy quân phe khác ở đây.</p>;
  return <>{r.armies.map((a, i) => (
    <p key={i}><b className="theirs-text">{a.tag ? `[${a.tag}] ` : ""}{a.name}</b>: {num(a.soldiers)} lính{a.gathering ? ", đang khai thác" : ""}{a.held > 0 && `, đang giữ ${num(a.held)} ${GOOD_NAME[r.resource].toLowerCase()}`}.</p>
  ))}</>;
}

/** Trận ghi từ trước chưa lưu cách trận dừng, nên suy từ số quân còn lại. */
function oldEnd(history: [number, number][], [mine, theirs]: readonly [number, number]): BattleEnd {
  const [a, b] = history.at(-1) ?? [0, 0];
  const fled = (left: number, start: number) => left <= start * tuning().rules.breakAt;
  return { broke: [fled(a, mine) || history.length < tuning().rules.maxBeats, fled(b, theirs)], loss: Math.round((1 - a / Math.max(1, mine)) * 100) };
}

/** Quân hai bên còn lại sau từng nhịp, vẽ từ đúng số máy chủ đã tính. */
function BattleReport({ report: r }: { report: Extract<Report, { kind: "battle" }> }) {
  // Tướng đi một mình thì cột bên mình là máu tướng.
  const start = [r.solo ? r.solo.hp : countTroops(r.sent), countTroops(r.enemy)] as const;
  const last = r.history.at(-1)?.[0] ?? 0;
  const men = r.solo && last > 0 ? last / Math.max(0.01, 1 - r.solo.loss / Math.max(1, r.solo.hp)) : Math.max(1, ...r.history.map(([a]) => a));
  const beats = [start, ...r.history.map(([a, b]) => [r.solo ? Math.min(start[0], (a / men) * start[0]) : a, b] as const)];
  const shards = [r.shards?.su_thi && `${r.shards.su_thi} mảnh tướng sử thi`, r.shards?.huyen_thoai && `${r.shards.huyen_thoai} mảnh tướng huyền thoại`].filter((x): x is string => Boolean(x));
  const left = num(r.history.at(-1)![1]);
  return (
    <>
      {r.won && <Stars lost={r.solo ? r.solo.loss / 100 : countTroops(r.fallen) / Math.max(1, start[0])} />}
      {!r.won && <p className="warn">{lossReason(r.end ?? oldEnd(r.history, start), Boolean(r.solo))}</p>}
      <Sides foe={foeName(r)}
        ours={r.solo ? [["Đi một mình", LEADER_NAME[r.chief!]], ["Máu mất", `${r.solo.loss}%`]] : [["Ra trận", num(start[0])], ["Bị thương", num(countTroops(r.fallen))]]}
        theirs={[["Ra trận", num(start[1])], [r.won ? "Bỏ chạy" : "Còn lại", left]]} />
      {countTroops(r.fallen) > 0 && <p className="muted">Bị thương: {listTroops(r.fallen)}.</p>}
      <Revived count={r.revived} />
      <Losses lost={r.lost} grave={r.grave} />
      {r.won && <Loot name="Phần thưởng" items={[...RESOURCES.filter((k) => r.reward[k]).map((k) => ({ icon: k, label: RESOURCE_NAME[k], text: num(r.reward[k]!) })), { icon: "thoi_gian", label: "Phút rút ngắn", text: `${r.minutes} phút` }, ...shards.map((text) => ({ text }))]} />}
      {!r.won && shards.length > 0 && <Loot name="Phần thưởng" items={shards.map((text) => ({ text }))} />}
      <h4>Diễn biến từng nhịp</h4>
      <div className="beats" role="img" aria-label={`Quân còn lại qua ${r.history.length} nhịp`}>
        {beats.map(([a, b], i) => (
          <div key={i}>
            <span><i className="ours" style={{ height: `${(a / start[0]) * 100}%` }} /><i className="theirs" style={{ height: `${(b / start[1]) * 100}%` }} /></span>
            <small>{i === 0 ? "đầu" : i}</small>
            <small><b className="ours-text">{num(a)}</b><br /><b className="theirs-text">{num(b)}</b></small>
          </div>
        ))}
      </div>
      <p className="muted">Vạch đứt là mức vỡ trận: cột tụt tới đó thì bên ấy bỏ chạy.</p>
      <Orders orders={r.orders} />
      {!r.won && <p className="muted">Hãy đem thêm lính, hoặc chọn binh chủng khắc được loài này.</p>}
    </>
  );
}
