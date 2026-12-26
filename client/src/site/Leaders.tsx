import type { CSSProperties, ReactNode } from "react";
import { FACTION_NAME, HOME_LAND, LAND_BONUS, LEADER_NAME, RESOURCE_NAME, type Faction, type Resource } from "@game/shared";
import { iconSrc } from "../ui/common.tsx";
import { LEADER_OF, LINE_UP, MOTTO } from "./lore.ts";

const RESOURCE_ICON: Partial<Record<Resource, string>> = { luong: "luong", go: "go", da: "da", quang: "quang" };

function Yield({ resource, change }: { resource: Resource; change: number }) {
  return <li className={change > 0 ? "up" : "down"}><img src={iconSrc(RESOURCE_ICON[resource]!)} alt="" width={84} height={84} />{RESOURCE_NAME[resource]} {change > 0 ? "+" : ""}{change * 100}%</li>;
}

/** Năm thủ lĩnh đứng thành hàng. Người được chọn bước lên trước trong ánh nắng, dải dưới chân kể về phe của họ. */
export function Leaders({ faction, onPick, children }: { faction: Faction; onPick: (faction: Faction) => void; children: ReactNode }) {
  const land = HOME_LAND[faction];
  return (
    <div className={`leaders ${faction}`}>
      <fieldset>
        <legend>Phe</legend>
        {LINE_UP.map((id, i) => (
          <label key={id} className={`${id} ${id === faction ? "on" : ""}`} style={{ "--i": i } as CSSProperties}>
            <input type="radio" name="faction" checked={id === faction} onChange={() => onPick(id)} />
            <img src={`/tuong_dung/${LEADER_OF[id]}.webp`} alt="" width={720} height={953} />
            <span><b>{FACTION_NAME[id]}</b><small>{LEADER_NAME[LEADER_OF[id]]}</small></span>
          </label>
        ))}
      </fieldset>
      <div className="strip creed" aria-live="polite">
        <div key={faction}>
          <q>{MOTTO[faction]}</q>
          <p>Trại dựng ở {land.name}</p>
        </div>
        <ul><Yield resource={land.strong} change={LAND_BONUS.strong} /><Yield resource={land.weak} change={LAND_BONUS.weak} /></ul>
        {children}
      </div>
    </div>
  );
}
