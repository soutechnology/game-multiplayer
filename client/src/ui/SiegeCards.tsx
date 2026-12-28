import {
  isOfficer,
  FACES, LOOT, PLEAS, RESOURCE_NAME, RING, SIEGE, SURRENDER, isWarLand, marksOf, nextWindow, ringAt, safeUntil, tributeBag, wallLeft,
  type AllyState, type CampState, type OtherEntity, type Plea, type PlayerInfo, type SiegeView, type TributeView,
} from "@game/shared";
import { Confirm } from "./AlliancePanel.tsx";
import { Icon, Progress, duration, num, type Run } from "./common.tsx";

const clock = new Intl.DateTimeFormat("vi-VN", { weekday: "long", hour: "2-digit", minute: "2-digit" });
const left = (until: number, now: number) => duration((until - now) / 1000);
const fighting = (s: SiegeView, now: number) => now >= s.opensAt && now < s.closesAt;

/** Mình ở bên giữ rào hay bên phá rào. Bị chiếm rồi thì hai bên đổi vai. */
export const holding = (s: SiegeView) => (s.stage === "declared") === (s.mine === "owner");

/** Dải báo ở đầu màn hình cho chủ trại đang bị vây hoặc bị chiếm, và cho bên đi vây lúc đang đánh hoặc đang có quân ở đó. */
export function SiegeBanner({ siege, now, onShow }: { siege: SiegeView; now: number; onShow: () => void }) {
  const text = siege.mine === "by"
    ? siege.stage === "occupied"
      ? fighting(siege, now) ? `${siege.owner.name} đang đánh giải vây, giữ thêm ${left(siege.closesAt, now)}.` : `Hội bạn đang chiếm trại ${siege.owner.name}. Họ được đánh giải vây sau ${left(siege.opensAt, now)}.`
      : fighting(siege, now) ? `Đang vây trại ${siege.owner.name}, còn ${left(siege.closesAt, now)}.` : `Đã tuyên chiến ${siege.owner.name}. Giờ Chiến mở sau ${left(siege.opensAt, now)}.`
    : siege.stage === "occupied"
    ? fighting(siege, now) ? `Trại đang bị ${siege.by.name} chiếm. Phá hai mặt trong ${left(siege.closesAt, now)} nữa để giải vây.` : `Trại đang bị ${siege.by.name} chiếm. Còn ${left(siege.opensAt, now)} thì được đánh giải vây.`
    : fighting(siege, now) ? `${siege.by.name} đang đánh trại bạn, còn ${left(siege.closesAt, now)}.` : `${siege.by.name} đã tuyên chiến. Giờ Chiến mở sau ${left(siege.opensAt, now)}.`;
  return <div className="alarm" role="alert"><span>{text}</span><button onClick={onShow}>Xem trận</button></div>;
}

const PLEA: Record<Plea, string> = { rut: "rút về vùng nhà", o_lai: "ở lại và nộp cống" };

/** Cống một ngày tính theo kho hiện giờ, nói bằng số hàng cho dễ hiểu. */
function tributeText(camp: CampState): string {
  const parts = Object.entries(tributeBag(camp)).filter(([, n]) => n > 0).map(([r, n]) => `${num(n)} ${RESOURCE_NAME[r as keyof typeof RESOURCE_NAME].toLowerCase()}`);
  return parts.length ? `khoảng ${parts.join(", ")} (theo kho và bãi hiện giờ)` : "một phần của cải ngoài Hố Trữ (hiện kho không có gì phải nộp)";
}

/** Xin đầu hàng và trả lời, chỉ khi trại đã bị chiếm. */
function Surrender({ siege, leader, camp, now, run }: { siege: SiegeView; leader: boolean; camp: CampState; now: number; run: Run }) {
  const { plea, refused, owner } = siege;
  if (siege.mine === "by") {
    if (!plea) return null;
    return (
      <div className="block">
        <p className="warn">{owner.name} xin đầu hàng, {PLEA[plea]}. Không trả lời trước khi hết Giờ Chiến thì coi như đồng ý.</p>
        {plea === "o_lai" && <p className="muted">Trong {SURRENDER.days} ngày, mỗi ngày những người đã đánh trận này được chia một phần của cải ngoài Hố Trữ của {owner.name}, tối đa bằng {SURRENDER.tributeTrips * 100}% một chuyến chở của họ. Hai bên không đánh nhau tới khi hết hạn.</p>}
        {leader ? <div className="row"><Confirm text="Đồng ý" onYes={() => run({ t: "siegeAnswer", siege: siege.id, yes: true })} /><Confirm text="Từ chối" onYes={() => run({ t: "siegeAnswer", siege: siege.id, yes: false })} /></div>
          : <p className="muted">Chủ liên minh hoặc phó trả lời được.</p>}
      </div>
    );
  }
  return (
    <div className="block">
      {plea && <p>Đã xin đầu hàng, {PLEA[plea]}. Đang chờ {siege.by.name} trả lời.</p>}
      {refused.length > 0 && <p className="muted">{siege.by.name} đã từ chối cho {refused.map((p) => PLEA[p]).join(" và cho ")}.</p>}
      {leader && now < siege.opensAt && (
        <>
          <div className="row">{PLEAS.filter((p) => p !== plea && !refused.includes(p)).map((p) => <Confirm key={p} text={`Xin ${PLEA[p]}`} onYes={() => run({ t: "siegePlea", how: p })} />)}</div>
          <p className="muted">Rút về thì trại còn nguyên, {SURRENDER.exileDays} ngày sau mới quay lại vùng giữa được. Ở lại thì trong {SURRENDER.days} ngày, mỗi ngày nộp {tributeText(camp)}, đổi lại {siege.by.name} không đánh bạn được.</p>
        </>
      )}
    </div>
  );
}

/** Tình hình ba mặt trại và những việc bên mình làm được. */
export function SiegePanel({ siege, me, ally, camp, now, run, armies, onSend, onMove }: {
  camp: CampState; siege: SiegeView; me: string; ally: AllyState | null; now: number; run: Run;
  /** Những đạo đang rảnh ở ngoài. */
  armies: readonly { id: string; name: string }[];
  onSend: (face: number) => void; onMove: (unitId: string, face: number) => void;
}) {
  const open = fighting(siege, now);
  const keep = holding(siege);
  const leader = siege.mine === "by" && ally !== null && isOfficer(ally.rank);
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
      {siege.stage === "occupied" && <Surrender siege={siege} camp={camp} leader={siege.mine === "by" ? leader : siege.owner.id === me} now={now} run={run} />}
      {leader && siege.stage === "occupied" && (
        <div className="row">
          {siege.raze ? <button onClick={() => run({ t: "siegeRaze", siege: siege.id, on: false })}>Bỏ lệnh hủy</button> : <Confirm text="Hủy trại này" onYes={() => run({ t: "siegeRaze", siege: siege.id, on: true })} />}
          <Confirm text="Thả cho về vùng nhà" onYes={() => run({ t: "siegeRelease", siege: siege.id })} />
        </div>
      )}
      {leader && siege.stage === "occupied" && <p className="muted">Hủy trại: nếu hết Giờ Chiến mà họ không giải vây được thì mọi nhà của họ tụt về cỡ nhỏ và mất tối đa {LOOT.razeTrips} chuyến của cải ngoài Hố Trữ. Bậc Trại, nghề và quân còn nguyên.</p>}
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
export function DeclareCard({ other, tribute, ally, camp, player, now, pace, run }: { other: OtherEntity; tribute: TributeView | null; ally: AllyState | null; camp: CampState; player: PlayerInfo; now: number; pace: number; run: Run }) {
  if (other.kind !== "camp" || !other.camp || other.faction === player.faction) return null;
  if (!isWarLand(other.x, other.y)) return <p className="muted">Trại ở vùng rìa được an toàn, không ai đánh được.</p>;
  if (tribute) return <p className="muted">Hai bên đang có hiệp định đầu hàng, còn {left(tribute.until, now)} mới đánh nhau được.</p>;
  const { marks, safeUntil: safe, siege } = other.camp;
  if (siege) return <p className="muted">{siege === "occupied" ? "Trại này đang bị một liên minh chiếm." : "Trại này đang bị một liên minh tuyên chiến."}</p>;
  if (safe > now) return <p className="muted">Trại này còn được bảo vệ {left(safe, now)}, chưa đánh được.</p>;
  if (!ally || !isOfficer(ally.rank)) return <p className="muted">Chủ liên minh hoặc phó mới tuyên chiến được với trại này.</p>;
  if (marksOf(camp) - marks > SIEGE.marksGap) return <p className="muted">Trại này kém bạn quá {SIEGE.marksGap} Bậc Trại nên không tuyên chiến được.</p>;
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
