import { NAVY, isShip, parseTroop, type CampState, type Faction } from "@game/shared";
import { Training, listTroops } from "./BuildingPanel.tsx";
import { Sheet, type Run } from "./common.tsx";

/** Bến Thuyền chung của phe: đóng thuyền ở đây, thuyền cũng rời bến và về bến này. */
export function DockPanel({ camp, faction, now, pace, run, onShow, onClose }: { camp: CampState; faction: Faction; now: number; pace: number; run: Run; onShow: () => void; onClose: () => void }) {
  const docked = Object.fromEntries(Object.entries(camp.troops).filter(([key]) => isShip(parseTroop(key).branch)));
  return (
    <Sheet title="Bến Thuyền" icon={<img className="sheet-icon" src={`/hinh/thuyen_khoet_${faction}.webp`} alt="" />} onClose={onClose}>
      <p className="muted">Mỗi phe có hai bến chung, nằm hai bên bờ lạch ở biên viễn. Muốn ra khơi, bấm vào một chỗ nước trên bản đồ. Thuyền rời bến gần chỗ đó nhất.</p>
      <p>{Object.keys(docked).length ? `Đang đậu ở bến: ${listTroops(docked)}.` : "Bến chưa có thuyền nào của bạn."}</p>
      <button onClick={onShow}>Xem bến trên bản đồ</button>
      <Training barracks="ben" camp={camp} now={now} pace={pace} run={run} />
      <p className="muted">Quân bộ đứng trong vòng {NAVY.reach} ô quanh thuyền đang đậu thì lên thuyền được. Thuyền thua trận thì một phần quân đang chở cũng gục theo.</p>
    </Sheet>
  );
}
