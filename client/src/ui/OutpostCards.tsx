import {
  GENERAL, LEADER_HP, OUTPOST, RESOURCES, RESOURCE_NAME, VIGOR_NAME, canPay, countTroops, healTime, homeFaction, isGrave, isWarLand, leaderHp, meterAt, outpostCost, outpostLimit, isAirborne, isFleet, outpostRefund, ringAt, vigorState,
  type Army, type Bag, type CampState, type OtherEntity, type Outpost, type OwnUnit, type PlayerInfo,
} from "@game/shared";
import { Confirm } from "./AlliancePanel.tsx";
import { NEARLY_FULL, gathered } from "../game/gather.ts";
import { CloseButton, Icon, duration, num, type Run } from "./common.tsx";

const bagText = (bag: Partial<Bag>) => RESOURCES.filter((r) => bag[r]).map((r) => `${num(bag[r]!)} ${RESOURCE_NAME[r].toLowerCase()}`).join(", ");
/** Đạo đang đứng nghỉ trong doanh trại này. */
export const restsAt = ({ army, march }: OwnUnit, id: string) => !march && army?.task.kind === "rest" && army.task.outpost === id;
/** Đạo rảnh tay, đưa về doanh trại nghỉ được, kể cả khi đang mang người bị thương hoặc đang trên đường về. */
export const canRest = ({ army }: OwnUnit) => Boolean(army && !army.garrison && !army.load && (army.task.kind === "hold" || army.task.kind === "rest" || army.task.kind === "return"));

/** Sức quân và máu tướng của một đạo. */
export function ArmyBars({ army, camp, now, pace }: { army: Army; camp: CampState; now: number; pace: number }) {
  const vigor = meterAt(army.vigor, now, pace);
  const state = vigorState(vigor);
  const { leaders } = army;
  const share = gathered(army, now);
  const chiefs = leaders ? [leaders.chief, ...(leaders.deputy ? [leaders.deputy] : [])].filter((g) => camp.leaders.owned[g]).map((g) => ({ name: GENERAL[g].name, hp: leaderHp(camp, g, now, pace) })) : [];
  return (
    <span className="bars">
      {share !== null && <Bar label="Thu thập" value={share * 100} tone={share >= NEARLY_FULL ? "mid" : "good"} note={share >= NEARLY_FULL ? `Sắp đầy ${Math.floor(share * 100)}%` : `${Math.floor(share * 100)}%`} />}
      <Bar label="Thể lực" value={vigor} tone={state === "fresh" ? "good" : state === "tired" ? "mid" : "bad"} note={VIGOR_NAME[state]} />
      {countTroops(army.wounded) > 0 && <small>Bị thương {num(countTroops(army.wounded))} / {num(countTroops(army.troops) + countTroops(army.wounded))} lính</small>}
      {chiefs.map(({ name, hp }) => <Bar key={name} label={name} value={hp} tone={isGrave(hp) ? "bad" : hp < 70 ? "mid" : "good"} note={isGrave(hp) ? "Trọng thương" : `${Math.round(hp)}%`} />)}
    </span>
  );
}
const Bar = ({ label, value, tone, note }: { label: string; value: number; tone: "good" | "mid" | "bad"; note: string }) => (
  <span className={`bar ${tone}`}><small>{label}</small><i><b style={{ width: `${Math.round(value)}%` }} /></i><small>{note}</small></span>
);

/** Lời báo khi đạo này đánh tiếp thì có thể mất tướng, null khi chưa tới mức đó. */
export function deathWarning({ army }: OwnUnit, camp: CampState, now: number, pace: number): string | null {
  const lead = army?.leaders;
  const grave = lead && [lead.chief, lead.deputy].find((g) => g && camp.leaders.owned[g] && isGrave(leaderHp(camp, g, now, pace)));
  return grave && army.task.kind !== "rest" ? "Đánh nữa là có thể mất tướng!" : null;
}

export function OutpostCard({ outpost, units, camp, now, pace, run, blocked, nameOf, onSend, onDispatch, onClose }: {
  outpost: Outpost; units: readonly OwnUnit[]; camp: CampState; now: number; pace: number; run: Run; blocked: React.ReactNode; nameOf: (unit: OwnUnit) => string;
  onSend: (unitId: string) => void; onDispatch: () => void; onClose: () => void;
}) {
  const inside = units.filter((u) => restsAt(u, outpost.id));
  const coming = units.filter((u) => canRest(u) && !(u.army!.task.kind === "rest" && u.army!.task.outpost === outpost.id)
    && (isAirborne(u.army!.troops) || isFleet(u.army!.troops) === (outpost.sea === true)));
  const building = outpost.readyAt > now;
  return (
    <div className="target">
      <header><h2>{outpost.sea ? "Trại nổi của bạn" : "Doanh trại của bạn"}</h2><small>{outpost.x}, {outpost.y}</small><CloseButton onClick={onClose} /></header>
      {building ? <p>Đang dựng, còn {duration((outpost.readyAt - now) / 1000)}. Dựng xong thì quân bên trong bắt đầu nghỉ và chữa thương.</p>
        : inside.length === 0 && <p>Chưa có đạo nào ở đây. Đưa quân tới để ăn lương từ kho trại, hồi sức và chữa thương.</p>}
      {inside.map((u) => {
        const hurt = countTroops(u.army!.wounded);
        const since = u.army!.task.kind === "rest" ? u.army!.task.since ?? now : now;
        return (
          <div key={u.id} className="resting">
            <p><b>{nameOf(u)}</b> {num(countTroops(u.army!.troops))} lính{hurt > 0 && `, ${num(hurt)} bị thương, lành hết sau ${duration((Math.max(since, now) - now + Math.max(0, healTime(hurt, camp, pace) - Math.max(0, now - since))) / 1000)}`}</p>
            <ArmyBars army={u.army!} camp={camp} now={now} pace={pace} />
          </div>
        );
      })}
      {coming.map((u) => <button key={u.id} className="primary" onClick={() => onSend(u.id)}>Cho {nameOf(u).toLowerCase()} về đây nghỉ</button>)}
      {blocked ?? <button onClick={onDispatch}><Icon name="hanh_quan" />{outpost.sea ? "Đưa thêm thuyền từ bến tới" : "Đưa thêm quân từ trại tới"}</button>}
      <p className="muted">{isWarLand(outpost.x, outpost.y) ? "Chỗ này ở vùng giữa: phe khác đánh thắng quân bên trong là đốt được doanh trại." : "Chỗ này ở vùng an toàn, không ai phá được."}</p>
      <Confirm text="Nhổ trại" onYes={async () => { if (await run({ t: "strike", outpost: outpost.id })) onClose(); }} />
      <p className="muted">Nhổ thì lấy lại {bagText(outpostRefund(camp))}.</p>
    </div>
  );
}

/** Doanh trại của người khác. */
export function OtherOutpost({ other, player, guarded, now, attack, onClose }: { other: OtherEntity; player: PlayerInfo; guarded: boolean; now: number; attack: React.ReactNode; onClose: () => void }) {
  const enemy = other.faction !== player.faction;
  const war = isWarLand(other.x, other.y);
  return (
    <div className="target">
      <header><h2>Doanh trại của {other.tag ? `[${other.tag}] ` : ""}{other.name}</h2><CloseButton onClick={onClose} /></header>
      <p>{(other.readyAt ?? 0) > now ? "Đang dựng dở. " : ""}{guarded ? "Có quân đang nghỉ bên trong." : "Không thấy quân bên trong."}</p>
      {!enemy ? <p className="muted">Doanh trại cùng phe, không phá được.</p> : !war ? <p className="muted">Doanh trại ở vùng an toàn, không ai phá được.</p> : (
        <><p className="muted">{guarded ? "Phải đánh thắng quân bên trong thì mới đốt được. Quân giữ đánh mạnh hơn nhờ có cọc rào." : "Tới nơi là đốt được ngay."}</p>{attack}</>
      )}
    </div>
  );
}

/** Dựng doanh trại, hiện khi bấm vào đất trống. Máy chủ vẫn kiểm tra lại đầy đủ. */
export function FoundActions({ x, y, water, outposts, camp, player, crew, blocked, nameOf, onFound, onDispatch }: {
  x: number; y: number; water: boolean; outposts: readonly Outpost[]; camp: CampState; player: PlayerInfo; crew: readonly OwnUnit[]; blocked: boolean; nameOf: (unit: OwnUnit) => string; onFound: (unitId: string) => void; onDispatch: () => void;
}) {
  if ((!isWarLand(x, y) && homeFaction(x, y) !== player.faction) || Math.hypot(player.camp.x - x, player.camp.y - y) < OUTPOST.gap) return null;
  const limit = outpostLimit(camp);
  const cost = outpostCost(camp);
  if (outposts.length >= limit) return <p className="muted">Bạn đã có {limit} doanh trại. Nhổ bớt thì mới dựng ở đây được{limit === 1 && `, hoặc lên Bậc Trại ${OUTPOST.secondMarks} để có hai cái`}.</p>;
  const poor = !canPay(camp, cost);
  return (
    <div className="found">
      <p><b>{water ? "Dựng trại nổi ở đây" : "Dựng doanh trại ở đây"}</b> <small>{bagText(cost)}</small></p>
      <p className="muted">{water ? "Thuyền" : "Quân"} về đây được ăn, nghỉ và chữa thương mà không phải {water ? "về bến" : "đi tới trại chính"}.{ringAt(x, y) && " Ở vùng giữa thì phe khác phá được."}</p>
      {poor ? <p className="warn">Chưa đủ vật liệu.</p> : <>
        {crew.map((u) => <button key={u.id} className="primary" onClick={() => onFound(u.id)}>Cho {nameOf(u).toLowerCase()} tới dựng</button>)}
        {!blocked && <button className={crew.length ? "" : "primary"} onClick={onDispatch}><Icon name="xay_dung" />{water ? "Đưa thuyền từ bến tới dựng" : "Đưa quân từ trại tới dựng"}</button>}
      </>}
    </div>
  );
}

/** Máu tướng trong bảng Tướng và lúc chọn tướng dẫn quân. */
/** Còn bao lâu nữa thì tướng ở trại ra trận được. */
export const hpWait = (hp: number, pace: number) => ((LEADER_HP.grave - hp) / (LEADER_HP.homePerHour * pace)) * 3600;
