import type { Faction, OwnUnit } from "@game/shared";
import { NEARLY_FULL, gathered } from "../game/gather.ts";
import { mainBranch } from "../game/branch.ts";
import { Icon, duration } from "./common.tsx";

/** Lời ghi ngắn dưới hình: đang thu được bao nhiêu, còn đi bao lâu, hay đang làm gì. */
function brief({ army, march }: OwnUnit, now: number): string {
  const share = army ? gathered(army, now) : null;
  if (share !== null) return `${Math.floor(share * 100)}%`;
  const task = army?.task;
  if ((task?.kind === "fight" || task?.kind === "duel") && task.until !== null) return "Đánh";
  if (march) return duration(Math.max(0, (march.arriveAt - now) / 1000)).split(" ").slice(0, 2).join(" ");
  if (!army) return "Rảnh";
  return task?.kind === "rest" ? "Nghỉ" : "Đứng";
}

/** Mọi đội đang ở ngoài, xếp dọc mép phải. Bấm vào thì bản đồ tới chỗ đội đó và thẻ của nó hiện ở đáy. */
export function ArmyDock({ units, faction, now, selectedId, nameOf, about, inDanger, onPick }: {
  units: readonly OwnUnit[]; faction: Faction; now: number; selectedId: string | null; nameOf: (unit: OwnUnit) => string; about: (unit: OwnUnit) => string; inDanger: (unit: OwnUnit) => boolean; onPick: (unit: OwnUnit) => void;
}) {
  return (
    <nav className="army-dock" aria-label="Quân đang ở ngoài">
      {units.toSorted((a, b) => Number(!a.army) - Number(!b.army)).map((unit) => {
        const { army } = unit;
        const share = army ? gathered(army, now) : null;
        const chief = army?.leaders?.chief;
        const fighting = (army?.task.kind === "fight" || army?.task.kind === "duel") && army.task.until !== null;
        const danger = inDanger(unit);
        const tone = fighting || danger ? "fighting" : share !== null ? (share >= NEARLY_FULL ? "nearly" : "gathering") : "";
        const name = nameOf(unit);
        const label = `${name}: ${about(unit)}. ${danger ? "Đánh nữa là có thể mất tướng! " : ""}Bấm để tới chỗ đội này.`;
        return (
          <button key={unit.id} className={`army-pin ${tone} ${unit.id === selectedId ? "selected" : ""}`} onClick={() => onPick(unit)} aria-label={label} title={label}>
            <span className="ring" style={{ "--share": share ?? (tone ? 1 : 0) } as React.CSSProperties}>
              {army ? <img src={army.ferry ? "/hinh/thuyen_cho.webp" : chief ? `/tuong/${chief}.webp` : `/hinh/${mainBranch(army.troops, army.wounded)}_${faction}.webp`} alt="" /> : <Icon name="do_tham" size={34} />}
              {!army?.garrison && <b>{name.split(" ").at(-1)}</b>}
            </span>
            <small>{danger ? "Nguy!" : brief(unit, now)}</small>
          </button>
        );
      })}
    </nav>
  );
}
