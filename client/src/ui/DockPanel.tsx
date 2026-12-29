import { BRANCH, GENERAL, type CampState, type Faction, type OwnUnit } from "@game/shared";
import { Training } from "./BuildingPanel.tsx";
import { dockFleet } from "../game/dockFleet.ts";
import { thumb } from "../site/pictures.ts";
import "./dockFleet.css";
import { Sheet, num, type Run } from "./common.tsx";

/** Bến Thuyền chung của phe: đóng thuyền ở đây, thuyền cũng rời bến và về bến này. */
export function DockPanel({ camp, units, faction, now, pace, run, onShow, onClose }: { camp: CampState; units: readonly OwnUnit[]; faction: Faction; now: number; pace: number; run: Run; onShow: () => void; onClose: () => void }) {
  const docked = dockFleet(camp.troops);
  const sailing = units.flatMap(({ id, army }) => {
    if (!army) return [];
    const [ship] = dockFleet(army.troops);
    return ship ? [{ id, branch: ship[0], chief: army.leaders?.chief }] : [];
  });
  const building = camp.jobs.reduce((sum, job) => job.kind === "train" && job.barracks === "ben" ? sum + job.count : sum, 0);
  const count = docked.reduce((sum, [, n]) => sum + n, 0);
  return (
    <Sheet title="Bến Thuyền" icon={<img className="sheet-icon" src={`/hinh/thuyen_khoet_${faction}.webp`} alt="" />} onClose={onClose}>
      <p className="muted">Mỗi phe có hai bến chung, nằm hai bên bờ lạch ở biên viễn. Muốn ra khơi, bấm vào một chỗ nước trên bản đồ. Thuyền rời bến gần chỗ đó nhất.</p>
      <section className="dock-fleet" aria-label="Thuyền sẵn sàng">
        <header>
          <div><h3>Thuyền sẵn sàng</h3><b>{num(count)} chiếc{building > 0 && <> · Đang đóng {num(building)}</>}</b></div>
          <button onClick={onShow}>Xem bến</button>
        </header>
        {docked.length > 0 ? <ul>{docked.map(([branch, amount]) => (
          <li key={branch}><img src={thumb(branch)} alt="" /><span>{BRANCH[branch].name}</span><b>{num(amount)}</b></li>
        ))}</ul> : <p>Thuyền đóng xong hoặc trở về sẽ hiện tại đây.</p>}
      </section>
      {sailing.length > 0 && <section className="dock-sailing" aria-label="Đạo thuyền đang ra khơi">
        <h3>Đạo thuyền đang ra khơi</h3>
        <ul>{sailing.map(({ id, branch, chief }) => (
          <li key={id}>
            <img src={thumb(branch)} alt="" />
            <span><b>{BRANCH[branch].name}</b>{chief && <small>{GENERAL[chief].name}</small>}</span>
            {chief && <img className="dock-captain" src={`/tuong/${chief}.webp`} alt="" />}
          </li>
        ))}</ul>
      </section>}
      <Training barracks="ben" camp={camp} now={now} pace={pace} run={run} />
      <p className="muted">Chiến thuyền chỉ để đánh, không chở quân. Muốn đưa quân bộ qua sông thì dựng Bến Chở Quân ở một ô sát nước ngoài trại.</p>
    </Sheet>
  );
}
