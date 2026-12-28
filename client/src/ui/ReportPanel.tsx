import { BEAST, GENERAL, LEADER_NAME, RESOURCES, RESOURCE_NAME, countTroops, lossReason, BATTLE, GOOD_NAME, REGION, type General, type BattleEnd, type BattleOrder, type Beast, type Haul, type Report } from "@game/shared";
import { BossReport, bossHeadline } from "./BossCards.tsx";
import { listTroops } from "./BuildingPanel.tsx";
import { giftText } from "./GiftNotice.tsx";
import { natureHeadline, natureText } from "./NaturePanel.tsx";
import { Icon, Sheet, num } from "./common.tsx";

const time = new Intl.DateTimeFormat("vi-VN", { hour: "2-digit", minute: "2-digit", day: "2-digit", month: "2-digit" });

export function ReportPanel({ reports, onShow, onClose }: { reports: readonly Report[]; onShow: (x: number, y: number) => void; onClose: () => void }) {
  return (
    <Sheet title="Nhật ký" icon={<Icon name="kham_pha" size={52} />} onClose={onClose} wide>
      {reports.length === 0 && <p className="muted">Chưa có gì. Trận đánh và chuyến thu thập sẽ được ghi lại ở đây.</p>}
      {reports.map((r) => <Entry key={r.id} report={r} onShow={onShow} />)}
    </Sheet>
  );
}

function showOnMap(r: Report): boolean {
  if (r.kind === "gift") return false;
  if (r.kind !== "note") return true;
  // Phản hồi góp ý cũ chỉ có lời nhắn và tọa độ trại mặc định.
  return r.showOnMap ?? !r.text.startsWith("Ban quản trị trả lời góp ý của bạn:");
}

/** Một dòng nhật ký. */
function Entry({ report: r, onShow }: { report: Report; onShow: (x: number, y: number) => void }) {
  return (
    <article className={`report ${r.kind === "battle" || r.kind === "duel" || r.kind === "boss" ? (r.won ? "won" : "lost") : ""}`}>
      <header><strong>{headline(r)}</strong><time>{time.format(r.at)}</time></header>
      {r.kind === "battle" && <BattleReport report={r} />}
      {r.kind === "boss" && <BossReport report={r} />}
      {r.kind === "duel" && (
        <>
        {r.solo ? <p><b className="ours-text">{LEADER_NAME[r.chief!]}</b> đi một mình, mất {r.solo.loss}% máu. <b className="theirs-text">Bên kia</b> {num(r.enemy)}, còn {num(r.enemyLeft)}.</p> : <p>
          <b className="ours-text">Quân bạn</b> {num(countTroops(r.sent))}, bị thương {num(countTroops(r.fallen))}{countTroops(r.fallen) > 0 && ` (${listTroops(r.fallen)})`}. <b className="theirs-text">Bên kia</b> {num(r.enemy)}, còn {num(r.enemyLeft)}.
        </p>}
        {!r.won && r.end && <p className="warn">{lossReason(r.end, Boolean(r.solo))}</p>}
        {r.won && <Stars lost={r.solo ? r.solo.loss / 100 : countTroops(r.fallen) / Math.max(1, countTroops(r.sent))} />}
        <Revived count={r.revived} />
        <Losses lost={r.lost} grave={r.grave} />
        <Orders orders={r.orders} />
        {Boolean(r.dead) && <p className="muted">Trong số đó {num(r.dead!)} người chết hẳn, vì trận ở vùng giữa.</p>}
        {r.looted && <p>Lấy được {haulText(r.looted)}.</p>}
        {r.robbed && <p>Bị lấy mất {haulText(r.robbed)}.</p>}
        {r.seized && <p>Quân ở lại khai thác mỏ này.</p>}
        </>
      )}
      {(r.kind === "strike" || r.kind === "aftermath") && <p>{natureText(r)}</p>}
      {r.kind === "recon" && <ReconList report={r} />}
      {r.kind === "gift" && <p>{r.note}</p>}
      {showOnMap(r) && <button className="link" onClick={() => onShow(r.x, r.y)}>Xem trên bản đồ</button>}
    </article>
  );
}

/** Bảng kết quả hiện giữa màn ngay sau trận, cùng số liệu với Nhật ký. Chỉ đóng khi người chơi bấm. */
export function ResultSheet({ report, onShow, onClose }: { report: Report; onShow: (x: number, y: number) => void; onClose: () => void }) {
  return (
    <Sheet title="Kết quả trận đánh" icon={<Icon name="tan_cong" size={52} />} onClose={onClose} wide>
      <Entry report={report} onShow={onShow} />
      <button className="primary" onClick={onClose}>Đóng</button>
    </Sheet>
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
  return orders.map((o) => <p key={o.side} className="muted">Nhịp {o.beat}, {GENERAL[o.general].name} {o.side ? "bên kia" : "của bạn"} ra lệnh {GENERAL[o.general].order}.</p>);
}

/** Bầy thú, hoặc Đám Cướp Đói. */
export const foeName = ({ beast, bandit }: { beast: Beast; bandit?: true }): string => (bandit ? "Đám Cướp Đói" : BEAST[beast].name);
const haulText = ({ resource, amount, gems }: Haul) => `${num(amount)} ${GOOD_NAME[resource].toLowerCase()}${gems ? ` và ${gems} Ngọc Triều` : ""}`;

/** Các đội phe khác trinh sát đếm được ở một mỏ. */
export function ReconList({ report: r }: { report: Extract<Report, { kind: "recon" }> }) {
  if (!r.armies.length) return <p>Không thấy quân phe khác ở đây.</p>;
  return <>{r.armies.map((a, i) => (
    <p key={i}><b className="theirs-text">{a.tag ? `[${a.tag}] ` : ""}{a.name}</b>: {num(a.soldiers)} lính{a.gathering ? ", đang khai thác" : ""}{a.held > 0 && `, đang giữ ${num(a.held)} ${GOOD_NAME[r.resource].toLowerCase()}`}.</p>
  ))}</>;
}

function headline(r: Report): string {
  if (r.kind === "battle") return `${r.won ? "Thắng" : "Thua"} ${foeName(r)} cấp ${r.level}`;
  if (r.kind === "duel") return `${r.won ? "Thắng" : "Thua"} quân của ${r.foe.tag ? `[${r.foe.tag}] ` : ""}${r.foe.name}`;
  if (r.kind === "boss") return bossHeadline(r);
  if (r.kind === "gather") return `Mang về ${num(r.amount)} ${GOOD_NAME[r.resource].toLowerCase()}${r.gems ? ` và ${r.gems} Ngọc Triều` : ""}${r.extra ? `, thêm ${r.extra.count} ${GOOD_NAME[r.extra.material].toLowerCase()}` : ""}${r.round > 3 ? " (đã quá ba vòng hôm nay nên được ít hơn)" : ""}`;
  if (r.kind === "recon") return `Thám thính mỏ ${GOOD_NAME[r.resource].toLowerCase()}`;
  if (r.kind === "gift") return r.code ? `Mã quà ${r.code}: ${giftText(r)}` : `Ban quản trị tặng ${giftText(r)}`;
  if (r.kind === "strike" || r.kind === "aftermath") return natureHeadline(r);
  return r.text;
}

/** Trận ghi từ trước chưa lưu cách trận dừng, nên suy từ số quân còn lại. */
function oldEnd(history: [number, number][], [mine, theirs]: readonly [number, number]): BattleEnd {
  const [a, b] = history.at(-1) ?? [0, 0];
  const fled = (left: number, start: number) => left <= start * BATTLE.breakAt;
  return { broke: [fled(a, mine) || history.length < BATTLE.maxBeats, fled(b, theirs)], loss: Math.round((1 - a / Math.max(1, mine)) * 100) };
}

/** Quân hai bên còn lại sau từng nhịp, vẽ từ đúng số máy chủ đã tính. */
function BattleReport({ report: r }: { report: Extract<Report, { kind: "battle" }> }) {
  // Tướng đi một mình thì cột bên mình là máu tướng.
  const start = [r.solo ? r.solo.hp : countTroops(r.sent), countTroops(r.enemy)] as const;
  const last = r.history.at(-1)?.[0] ?? 0;
  const men = r.solo && last > 0 ? last / Math.max(0.01, 1 - r.solo.loss / Math.max(1, r.solo.hp)) : Math.max(1, ...r.history.map(([a]) => a));
  const beats = [start, ...r.history.map(([a, b]) => [r.solo ? Math.min(start[0], (a / men) * start[0]) : a, b] as const)];
  return (
    <>
      <div className="beats" role="img" aria-label={`Quân còn lại qua ${r.history.length} nhịp`}>
        {beats.map(([a, b], i) => (
          <div key={i}>
            <span><i className="ours" style={{ height: `${(a / start[0]) * 100}%` }} /><i className="theirs" style={{ height: `${(b / start[1]) * 100}%` }} /></span>
            <small>{i === 0 ? "đầu" : i}</small>
            <small><b className="ours-text">{num(a)}</b><br /><b className="theirs-text">{num(b)}</b></small>
          </div>
        ))}
      </div>
      {r.won && <Stars lost={r.solo ? r.solo.loss / 100 : countTroops(r.fallen) / Math.max(1, start[0])} />}
      <p className="muted">Vạch đứt là mức vỡ trận: cột tụt tới đó thì bên ấy bỏ chạy.</p>
      {!r.won && <p className="warn">{lossReason(r.end ?? oldEnd(r.history, start), Boolean(r.solo))}</p>}
      <p>{r.solo ? <><b className="ours-text">{LEADER_NAME[r.chief!]}</b> đi một mình, mất {r.solo.loss}% máu.</> : <><b className="ours-text">Quân bạn</b> {num(start[0])}, bị thương {num(countTroops(r.fallen))}.</>} <b className="theirs-text">{foeName(r)}</b> {num(start[1])}, {r.won ? "bỏ chạy" : "còn"} {num(r.history.at(-1)![1])}.</p>
      <Revived count={r.revived} />
      <Losses lost={r.lost} grave={r.grave} />
      <Orders orders={r.orders} />
      {countTroops(r.fallen) > 0 && <p className="muted">Bị thương: {listTroops(r.fallen)}.</p>}
      {r.won && <p>Được {RESOURCES.filter((k) => r.reward[k]).map((k) => `${num(r.reward[k]!)} ${RESOURCE_NAME[k].toLowerCase()}`).join(", ")} và {r.minutes} phút rút ngắn.</p>}
      {r.shards && <p>Được {[r.shards.su_thi && `${r.shards.su_thi} mảnh tướng sử thi`, r.shards.huyen_thoai && `${r.shards.huyen_thoai} mảnh tướng huyền thoại`].filter(Boolean).join(" và ")}.</p>}
      {!r.won && <p className="muted">Hãy đem thêm lính, hoặc chọn binh chủng khắc được loài này.</p>}
    </>
  );
}
