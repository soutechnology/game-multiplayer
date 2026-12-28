import type { Faction, OwnUnit } from "@game/shared";
import { NEARLY_FULL, gathered } from "../game/gather.ts";
import { mainBranch } from "../game/branch.ts";
import { duration } from "./common.tsx";

/** Lời ghi ngắn dưới hình: đang thu được bao nhiêu, còn đi bao lâu, hay đang làm gì. */
function brief({ army, march }: OwnUnit, now: number): string {
  const share = gathered(army!, now);
  if (share !== null) return `${Math.floor(share * 100)}%`;
  const { task } = army!;
  if ((task.kind === "fight" || task.kind === "duel") && task.until !== null) return "Đánh";
  if (march) return duration(Math.max(0, (march.arriveAt - now) / 1000)).split(" ").slice(0, 2).join(" ");
  if (task.kind === "rest") return "Nghỉ";
  return "Đứng";
}

/** Các đạo đang ở ngoài, xếp dọc mép phải. Bấm vào thì bản đồ tới chỗ đạo đó đang đứng. */
export function ArmyDock({ armies, faction, now, selectedId, nameOf, about, onPick }: {
  armies: readonly OwnUnit[]; faction: Faction; now: number; selectedId: string | null; nameOf: (unit: OwnUnit) => string; about: (unit: OwnUnit) => string; onPick: (unit: OwnUnit) => void;
}) {
  return (
    <nav className="army-dock" aria-label="Quân đang ở ngoài">
      {armies.map((unit, i) => {
        const army = unit.army!;
        const share = gathered(army, now);
        const chief = army.leaders?.chief;
        const fighting = (army.task.kind === "fight" || army.task.kind === "duel") && army.task.until !== null;
        const tone = fighting ? "fighting" : share !== null ? (share >= NEARLY_FULL ? "nearly" : "gathering") : "";
        const label = `${nameOf(unit)}: ${about(unit)}. Bấm để tới chỗ đạo này.`;
        return (
          <button key={unit.id} className={`army-pin ${tone} ${unit.id === selectedId ? "selected" : ""}`} onClick={() => onPick(unit)} aria-label={label} title={label}>
            <span className="ring" style={{ "--share": share ?? (tone ? 1 : 0) } as React.CSSProperties}>
              <img src={chief ? `/tuong/${chief}.webp` : `/hinh/${mainBranch(army.troops, army.wounded)}_${faction}.webp`} alt="" />
              <b>{i + 1}</b>
            </span>
            <small>{brief(unit, now)}</small>
          </button>
        );
      })}
    </nav>
  );
}
