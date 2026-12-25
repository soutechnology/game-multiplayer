import {
  FACES, RING, SIEGE, isWarLand, mainLevel, nextWindow, ringAt, safeUntil, wallLeft,
  type AllyState, type CampState, type OtherEntity, type PlayerInfo, type SiegeView,
} from "@game/shared";
import { Confirm } from "./AlliancePanel.tsx";
import { Icon, Progress, duration, num, type Run } from "./common.tsx";

const clock = new Intl.DateTimeFormat("vi-VN", { weekday: "long", hour: "2-digit", minute: "2-digit" });
const left = (until: number, now: number) => duration((until - now) / 1000);
const fighting = (s: SiegeView, now: number) => now >= s.opensAt && now < s.closesAt;

/** Mình ở bên giữ rào hay bên phá rào. Bị chiếm rồi thì hai bên đổi vai. */
export const holding = (s: SiegeView) => (s.stage === "declared") === (s.mine === "owner");

/** Dải báo ở đầu màn hình cho chủ trại đang bị vây hoặc bị chiếm. */
export function SiegeBanner({ siege, now, onShow }: { siege: SiegeView; now: number; onShow: () => void }) {
  const text = siege.stage === "occupied"
    ? fighting(siege, now) ? `Trại đang bị ${siege.by.name} chiếm. Phá hai mặt trong ${left(siege.closesAt, now)} nữa để giải vây.` : `Trại đang bị ${siege.by.name} chiếm. Còn ${left(siege.opensAt, now)} thì được đánh giải vây.`
    : fighting(siege, now) ? `${siege.by.name} đang đánh trại bạn, còn ${left(siege.closesAt, now)}.` : `${siege.by.name} đã tuyên chiến. Giờ Chiến mở sau ${left(siege.opensAt, now)}.`;
  return <div className="alarm" role="alert"><span>{text}</span><button onClick={onShow}>Xem trận</button></div>;
}

/** Tình hình ba mặt trại và những việc bên mình làm được. */
export function SiegePanel({ siege, ally, now, run, armies, onSend, onMove }: {
  siege: SiegeView; ally: AllyState | null; now: number; run: Run;
  /** Những đạo đang rảnh ở ngoài. */
  armies: readonly { id: string; name: string }[];
  onSend: (face: number) => void; onMove: (unitId: string, face: number) => void;
}) {
  const open = fighting(siege, now);
  const keep = holding(siege);
  const leader = siege.mine === "by" && ally !== null && ally.rank !== "thanh_vien";
  const broken = siege.faces.filter((f) => f.left <= 0).length;
  return (
    <>
      <p>
        {siege.stage === "declared" ? `[${siege.by.tag}] ${siege.by.name} đánh trại của ${siege.owner.name}. ` : `[${siege.by.tag}] ${siege.by.name} đang chiếm trại của ${siege.owner.name}. `}
        <b>{open ? `Đang Giờ Chiến, còn ${left(siege.closesAt, now)}.` : `Giờ Chiến mở ${clock.format(siege.opensAt)}, còn ${left(siege.opensAt, now)}.`}</b>
      </p>
      {siege.stage === "occupied" && <p className={siege.raze ? "warn" : "muted"}>{siege.raze ? "Đã có lệnh hủy: hết Giờ Chiến mà chưa giải vây thì trại bị hủy." : "Hết Giờ Chiến mà chưa giải vây thì trại phải dời về vùng nhà."}</p>}
      <p className="muted">{keep ? "Giữ cho tới hết giờ. Mất hai mặt là thua." : "Mặt nào không còn ai giữ thì phá được rào. Vỡ hai mặt là thắng."}</p>
      <ul className="faces">
        {FACES.map(({ name }, i) => {
          const face = siege.faces[i]!;
          const wall = wallLeft(face, now);
          const state = face.left <= 0 ? "Đã vỡ" : face.until ? `Đang bị phá, còn ${left(face.until, now)}` : `Rào còn ${Math.round(wall * 100)}%`;
          return (
            <li key={name} className={face.left <= 0 ? "broken" : face.until ? "hot" : ""}>
              <div className="face">
                <div><p><strong>{name}</strong> <small>{state}</small></p><Progress share={face.left <= 0 ? 0 : wall} /><small>Phá: {num(face.attackers)} đạo · Giữ: {num(face.defenders)} đạo</small></div>
                {face.left > 0 && broken < SIEGE.facesToBreak && <button className="primary" onClick={() => onSend(i)}><Icon name={keep ? "phong_thu" : "tan_cong"} />{keep ? "Đưa quân giữ" : "Đưa quân đánh"}</button>}
              </div>
              {face.left > 0 && broken < SIEGE.facesToBreak && armies.length > 0 && <div className="row">{armies.map((a) => <button key={a.id} onClick={() => onMove(a.id, i)}>Điều {a.name.toLowerCase()}</button>)}</div>}
            </li>
          );
        })}
      </ul>
      {siege.mine === "owner" && siege.stage === "declared" && <p className="muted">Lính trong trại tự ra giữ mặt không có ai. Muốn chắc hơn thì gọi liên minh tới.</p>}
      {siege.leaveUntil > now && siege.stage === "declared" && siege.mine === "owner" && ally === null && <p className="muted">Bạn chưa có liên minh nên không có ai tới giúp.</p>}
      {leader && siege.stage === "occupied" && (
        <div className="row">
          {siege.raze ? <button onClick={() => run({ t: "siegeRaze", siege: siege.id, on: false })}>Bỏ lệnh hủy</button> : <Confirm text="Hủy trại này" onYes={() => run({ t: "siegeRaze", siege: siege.id, on: true })} />}
          <Confirm text="Thả cho về vùng nhà" onYes={() => run({ t: "siegeRelease", siege: siege.id })} />
        </div>
      )}
    </>
  );
}

/** Riêng chủ trại, trong những giờ đầu sau khi bị tuyên chiến. */
export function LeaveButton({ siege, now, pace, run }: { siege: SiegeView; now: number; pace: number; run: Run }) {
  if (siege.stage !== "declared" || siege.leaveUntil <= now) return null;
  return (
    <>
      <Confirm text={<><Icon name="dau_hang" />Bỏ chỗ này, dời về vùng nhà</>} onYes={() => run({ t: "siegeLeave" })} />
      <p className="muted">Còn {left(siege.leaveUntil, now)} để rút. Trại giữ nguyên mọi thứ, sau {duration((SIEGE.exileHours * 3600) / pace)} mới quay lại vùng giữa được.</p>
    </>
  );
}

/** Trại của người phe khác: đánh được chưa, vì sao, và nút tuyên chiến. */
export function DeclareCard({ other, ally, camp, player, now, pace, run }: { other: OtherEntity; ally: AllyState | null; camp: CampState; player: PlayerInfo; now: number; pace: number; run: Run }) {
  if (other.kind !== "camp" || !other.camp || other.faction === player.faction) return null;
  if (!isWarLand(other.x, other.y)) return <p className="muted">Trại ở vùng rìa được an toàn, không ai đánh được.</p>;
  const { level, safeUntil: safe, siege } = other.camp;
  if (siege) return <p className="muted">{siege === "occupied" ? "Trại này đang bị một liên minh chiếm." : "Trại này đang bị một liên minh tuyên chiến."}</p>;
  if (safe > now) return <p className="muted">Trại này còn được bảo vệ {left(safe, now)}, chưa đánh được.</p>;
  if (!ally || ally.rank === "thanh_vien") return <p className="muted">Chủ liên minh hoặc phó mới tuyên chiến được với trại này.</p>;
  if (mainLevel(camp) - level > SIEGE.levelGap) return <p className="muted">Trại này thấp hơn bạn quá {SIEGE.levelGap} cấp nên không tuyên chiến được.</p>;
  const { opensAt } = nextWindow(now + (SIEGE.noticeHours * 3_600_000) / pace, pace);
  return (
    <>
      <Confirm text="Tuyên chiến với trại này" onYes={() => run({ t: "siegeDeclare", player: other.id.slice("camp:".length) })} />
      <p className="muted">Trận mở {clock.format(opensAt)}, còn {left(opensAt, now)}. Họ có {duration((SIEGE.leaveHours * 3600) / pace)} để bỏ chỗ dời về vùng nhà.</p>
      {safeUntil(camp.war) > now && <p className="warn">Tuyên chiến thì bạn mất bảo vệ ngay.</p>}
    </>
  );
}

/** Lời nhắc khi sắp đưa quân tới một chỗ ở vùng giữa. */
export function middleWarning(camp: CampState, x: number, y: number, attacking: boolean, now: number): string | null {
  const ring = ringAt(x, y);
  if (!ring) return null;
  const shield = attacking && safeUntil(camp.war) > now ? " Đi đánh người khác thì bạn mất bảo vệ ngay." : "";
  return `${RING[ring].name} không an toàn: phe khác đánh được quân của bạn. Thua thì mất nửa hàng, ${Math.round(RING[ring].dead * 100)}% số lính gục là chết hẳn.${shield}`;
}
