import { useEffect, useState, type ReactNode } from "react";
import { LEADER_NAME, type Faction, type Leader } from "@game/shared";
import { LandScene } from "./LandScene.tsx";

/** Thủ lĩnh ra mặt lâu chừng này thì về dáng đứng thở. */
const ROAR_MS = 1500;

/** Vùng nhà của phe, thủ lĩnh đứng giữa. `burst` tăng một nấc là một lần thủ lĩnh gầm. */
export function Scene({ faction, leader, near, burst, children }: {
  faction: Faction; leader: Leader; near?: boolean; burst: number; children: ReactNode;
}) {
  const [roaring, setRoaring] = useState(false);
  useEffect(() => {
    if (!burst) return;
    setRoaring(true);
    const timer = setTimeout(() => setRoaring(false), ROAR_MS);
    return () => clearTimeout(timer);
  }, [burst]);
  return (
    <div className={`stage ${faction} ${near ? "near" : ""} ${roaring ? "roar" : ""}`}>
      <LandScene faction={faction} near={near} burst={burst} />
      <div className="figure" key={leader}>
        <i />
        <img src={`/tuong_dung/${leader}.webp`} alt={LEADER_NAME[leader]} width={720} height={953} />
      </div>
      {children}
    </div>
  );
}
