import { FACTION_NAME, PASS, PASS_NAME, PASS_ORDERS, PASS_ORDER_NAME, RING, type Faction, type PassOrder, type PassView } from "@game/shared";
import { CloseButton, Icon, duration } from "./common.tsx";
import "./pass.css";

interface Props {
  pass: PassView;
  faction: Faction;
  /** Vì sao lúc này chưa ai công được ải. */
  shut: string | null;
  /** Hội của người xem. */
  ally: string | null;
  /** Thời gian còn lại của mùa, mili giây. Hết mùa thì 0. */
  left: number;
  now: number;
  onOrder: (order: "start" | PassOrder) => void;
  onAllow: (ally: string | null, allow: boolean) => void;
  /** Mở bảng chọn quân, kèm tên chuyến đi. */
  onCrew: (title: string) => void;
  onClose: () => void;
}

/** Bảng công ải: tranh trận đánh, thanh máu thành và lệnh công. */
export function PassCard({ pass, faction, shut, ally, left, now, onOrder, onAllow, onCrew, onClose }: Props) {
  const { assault: fight, holder } = pass;
  const name = PASS_NAME[pass.ring];
  const inner = RING[pass.ring].name;
  const health = Math.ceil((fight ? fight.left : pass.wall) * 100);
  const joins = fight && fight.side !== "watch";
  return (
    <div className="target pass-card">
      <header style={{ backgroundImage: `url("/canh/cong_ai_${pass.ring}.webp")` }}>
        <CloseButton onClick={onClose} />
        <h2>{name}</h2>
        <small>Cụm {FACTION_NAME[pass.gate]} ({pass.x}, {pass.y})</small>
      </header>
      <div className="pass-body">
        <div className="pass-wall">
          <p><span>{holder ? <>Hội <b>[{holder.tag}] {holder.name}</b> đang giữ</> : "Quân rêu đang giữ"}</span><strong>{health}%</strong></p>
          <div role="meter" aria-label="Máu thành" aria-valuemin={0} aria-valuemax={100} aria-valuenow={health}><i style={{ width: `${health}%` }} /></div>
        </div>
        <p className="pass-prize">
          <img src={`/hinh/co_${holder?.faction ?? faction}.webp`} alt="" />
          {pass.passed ? `Bạn đi qua được vào ${inner}.` : holder ? "Hội đang giữ chưa cho bạn qua." : `Chiếm được ải thì cả phe vào được ${inner}.`}
        </p>
        {fight ? <div className="pass-fight">
          <p>Hội <b>[{fight.by.tag}]</b> đang công. Hết giờ sau <b>{duration(Math.max(0, fight.closesAt - now) / 1000)}</b>.</p>
          <p className={fight.crew < fight.need ? "warn" : ""}>Đang có {fight.crew} người công, cần ít nhất {fight.need}.{fight.order ? ` Lệnh: ${PASS_ORDER_NAME[fight.order]}.` : ""}</p>
        </div> : <ul className="pass-rules">
          <li><Icon name="tan_cong" />Đánh hết máu thành là chiếm được ải.</li>
          <li><Icon name="benh" />Cứ {PASS.volley} phút tên bắn và quái xông ra làm lính bị thương.</li>
          <li><Icon name="phong_thu" />Một mình không qua được.{holder ? " Ải đã có hội giữ thì đánh chiếm lại lúc nào cũng được." : ""}</li>
        </ul>}
        {pass.garrison !== null && <p>Trong ải đang có <b>{pass.garrison}</b> đạo hội bạn đóng giữ. Quân đóng sẵn vẫn thủ ải khi bạn vắng mặt.</p>}
        {pass.door && <fieldset className="door">
          <legend>Ai được qua cổng</legend>
          {[{ id: null, label: "Người cùng phe chưa vào hội", allowed: pass.door.loners }, ...pass.door.allies.map((a) => ({ id: a.id, label: `[${a.tag}] ${a.name} · ${FACTION_NAME[a.faction]}`, allowed: a.allowed }))].map((row) => (
            <label key={row.id ?? "le"}><input type="checkbox" checked={row.allowed} onChange={(e) => onAllow(row.id, e.target.checked)} /> {row.label}</label>
          ))}
        </fieldset>}
      </div>
      <footer>
        {fight?.side === "attack" && pass.leads && <div className="pass-orders">{PASS_ORDERS.map((o) => <button key={o} aria-pressed={fight.order === o} className={fight.order === o ? "primary" : ""} onClick={() => onOrder(o)}>{PASS_ORDER_NAME[o]}</button>)}</div>}
        {shut ? <p className="pass-note">{shut}</p>
          : ally === null ? <p className="pass-note">Chỉ người trong hội mới công ải được.</p>
          : joins ? <button className="pass-go" onClick={() => onCrew(`${fight.side === "attack" ? "Công" : "Thủ"} ${name}`)}><Icon name="tan_cong" size={30} />Chọn quân {fight.side === "attack" ? "công" : "thủ"} ải</button>
          : !fight && holder?.id === ally ? <button className="pass-go" onClick={() => onCrew(`Giữ ${name}`)}><Icon name="phong_thu" size={30} />Chọn quân giữ ải</button>
          : !fight && (pass.leads ? <button className="pass-go" onClick={() => onOrder("start")}><Icon name="tan_cong" size={30} />Phát lệnh công ải</button> : <p className="pass-note">Chờ Minh chủ hoặc Phó minh chủ phát lệnh công.</p>)}
        {left > 0 && <small>Mùa còn {duration(left / 1000).split(" ").slice(0, 4).join(" ")}.</small>}
      </footer>
    </div>
  );
}
