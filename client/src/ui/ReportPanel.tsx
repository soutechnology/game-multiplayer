import { BEAST, GENERAL, REGION, RESOURCES, RESOURCE_NAME, countTroops, type BattleOrder, type Beast, type Haul, type Report } from "@game/shared";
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
      {reports.map((r) => (
        <article key={r.id} className={`report ${r.kind === "battle" || r.kind === "duel" || r.kind === "boss" ? (r.won ? "won" : "lost") : ""}`}>
          <header><strong>{headline(r)}</strong><time>{time.format(r.at)}</time></header>
          {r.kind === "battle" && <BattleReport report={r} />}
          {r.kind === "boss" && <BossReport report={r} />}
          {r.kind === "duel" && (
            <>
            <p>
              <b className="ours-text">Quân bạn</b> {num(countTroops(r.sent))}, bị thương {num(countTroops(r.fallen))}{countTroops(r.fallen) > 0 && ` (${listTroops(r.fallen)})`}. <b className="theirs-text">Bên kia</b> {num(r.enemy)}, còn {num(r.enemyLeft)}.
            </p>
            <Orders orders={r.orders} />
            {Boolean(r.dead) && <p className="muted">Trong số đó {num(r.dead!)} người chết hẳn, vì trận ở vùng giữa.</p>}
            {r.looted && <p>Lấy được {haulText(r.looted)}.</p>}
            {r.robbed && <p>Bị lấy mất {haulText(r.robbed)}.</p>}
            </>
          )}
          {(r.kind === "strike" || r.kind === "aftermath") && <p>{natureText(r)}</p>}
          {r.kind === "gift" ? <p>{r.note}</p> : <button className="link" onClick={() => onShow(r.x, r.y)}>Xem trên bản đồ</button>}
        </article>
      ))}
    </Sheet>
  );
}

/** Lệnh tướng đã ra trong trận. */
function Orders({ orders = [] }: { orders?: BattleOrder[] | undefined }) {
  return orders.map((o) => <p key={o.side} className="muted">Nhịp {o.beat}, {GENERAL[o.general].name} {o.side ? "bên kia" : "của bạn"} ra lệnh {GENERAL[o.general].order}.</p>);
}

/** Bầy thú, hoặc Đám Cướp Đói. */
export const foeName = ({ beast, bandit }: { beast: Beast; bandit?: true }): string => (bandit ? "Đám Cướp Đói" : BEAST[beast].name);
const haulText = ({ resource, amount, gems }: Haul) => `${num(amount)} ${RESOURCE_NAME[resource].toLowerCase()}${gems ? ` và ${gems} Ngọc Triều` : ""}`;

function headline(r: Report): string {
  if (r.kind === "battle") return `${r.won ? "Thắng" : "Thua"} ${foeName(r)} cấp ${r.level}`;
  if (r.kind === "duel") return `${r.won ? "Thắng" : "Thua"} quân của ${r.foe.tag ? `[${r.foe.tag}] ` : ""}${r.foe.name}`;
  if (r.kind === "boss") return bossHeadline(r);
  if (r.kind === "gather") return `Mang về ${num(r.amount)} ${RESOURCE_NAME[r.resource].toLowerCase()}${r.gems ? ` và ${r.gems} Ngọc Triều` : ""}${r.special ? `, thêm ${r.special.count} ${REGION[r.special.region].special!.toLowerCase()}` : ""}${r.round > 3 ? " (đã quá ba vòng hôm nay nên được ít hơn)" : ""}`;
  if (r.kind === "gift") return `Ban quản trị tặng ${giftText(r)}`;
  if (r.kind === "strike" || r.kind === "aftermath") return natureHeadline(r);
  return r.text;
}

/** Quân hai bên còn lại sau từng nhịp, vẽ từ đúng số máy chủ đã tính. */
function BattleReport({ report: r }: { report: Extract<Report, { kind: "battle" }> }) {
  const start = [countTroops(r.sent), countTroops(r.enemy)] as const;
  const beats = [start, ...r.history];
  return (
    <>
      <div className="beats" role="img" aria-label={`Quân còn lại qua ${r.history.length} nhịp`}>
        {beats.map(([a, b], i) => (
          <div key={i}>
            <span><i className="ours" style={{ height: `${(a / start[0]) * 100}%` }} /><i className="theirs" style={{ height: `${(b / start[1]) * 100}%` }} /></span>
            <small>{i === 0 ? "đầu" : i}</small>
          </div>
        ))}
      </div>
      <p><b className="ours-text">Quân bạn</b> {num(start[0])}, bị thương {num(countTroops(r.fallen))}. <b className="theirs-text">{foeName(r)}</b> {num(start[1])}, {r.won ? "bỏ chạy" : "còn"} {num(r.history.at(-1)![1])}.</p>
      <Orders orders={r.orders} />
      {countTroops(r.fallen) > 0 && <p className="muted">Bị thương: {listTroops(r.fallen)}.</p>}
      {r.won && <p>Được {RESOURCES.filter((k) => r.reward[k]).map((k) => `${num(r.reward[k]!)} ${RESOURCE_NAME[k].toLowerCase()}`).join(", ")} và {r.minutes} phút rút ngắn.</p>}
      {r.shards && <p>Được {[r.shards.su_thi && `${r.shards.su_thi} mảnh tướng sử thi`, r.shards.huyen_thoai && `${r.shards.huyen_thoai} mảnh tướng huyền thoại`].filter(Boolean).join(" và ")}.</p>}
      {!r.won && <p className="muted">Hãy đem thêm lính, hoặc chọn binh chủng khắc được loài này.</p>}
    </>
  );
}
