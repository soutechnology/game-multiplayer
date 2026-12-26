import { useEffect, useRef, useState, type ReactNode } from "react";
import { FACTION_NAME, HOME_LAND, LAND_BONUS, LEADER_NAME, RESOURCE_NAME, type Faction, type Leader } from "@game/shared";
import { audio, type Sound } from "../fx/audio.ts";
import { LandScene } from "./LandScene.tsx";
import { LEADER_OF, LINE_UP, MOTTO } from "./lore.ts";
import { useNear } from "./useNear.ts";

/** Thủ lĩnh ra mặt lâu chừng này thì về dáng đứng thở. */
const ROAR_MS = 1500;
const VOICE: Record<Faction, Sound> = { lam_uoc: "chat_cay", thach_tran: "dat_nha", hai_dang: "trieu", ky_nguyen: "len_duong", sa_lu: "va_cham" };

/** Vùng nhà của phe, thủ lĩnh đứng giữa. `burst` tăng một nấc là một lần thủ lĩnh gầm. */
export function Scene({ faction, leader, near, burst, plate, className = "", children }: {
  faction: Faction; leader: Leader; near?: boolean; burst: number; plate?: ReactNode; className?: string; children: ReactNode;
}) {
  const [roaring, setRoaring] = useState(false);
  useEffect(() => {
    if (!burst) return;
    setRoaring(true);
    const timer = setTimeout(() => setRoaring(false), ROAR_MS);
    return () => clearTimeout(timer);
  }, [burst]);
  return (
    <div className={`stage ${faction} ${near ? "near" : ""} ${roaring ? "roar" : ""} ${className}`}>
      <LandScene faction={faction} near={near} burst={burst} />
      <div className="figure" key={leader}>
        <i />
        <img src={`/tuong_dung/${leader}.webp`} alt={LEADER_NAME[leader]} width={720} height={953} />
      </div>
      {plate}
      {children}
    </div>
  );
}

/** Đếm số lần gầm. Lần đầu là lúc sân khấu hiện ra; các lần sau là khi đổi phe hoặc đổi thủ lĩnh. */
export function useBurst(): [number, (faction: Faction) => void] {
  const [burst, setBurst] = useState(0);
  return [burst, (faction) => { setBurst((n) => n + 1); audio.play(VOICE[faction]); navigator.vibrate?.(25); }];
}

/** Năm lá cờ treo trên dây; lá đang chọn sà xuống thấp nhất. */
export function Pennants({ faction, onPick }: { faction: Faction; onPick: (faction: Faction) => void }) {
  return (
    <fieldset className="pennants">
      <legend>Phe</legend>
      <svg viewBox="0 0 100 10" preserveAspectRatio="none" aria-hidden="true"><path d="M-2 0Q50 11 102 0" /></svg>
      {LINE_UP.map((id) => (
        <label key={id} className={id}>
          <input type="radio" name="faction" checked={faction === id} onChange={() => onPick(id)} />
          <span><img src={`/tuong/${LEADER_OF[id]}.webp`} alt="" width={512} height={512} loading="lazy" /><b>{FACTION_NAME[id]}</b></span>
        </label>
      ))}
    </fieldset>
  );
}

export function Creed({ faction }: { faction: Faction }) {
  const land = HOME_LAND[faction];
  return (
    <div className="creed" aria-live="polite" key={faction}>
      <blockquote>{MOTTO[faction]}</blockquote>
      <p>
        Trại dựng ở {land.name}. Thu thập {RESOURCE_NAME[land.strong].toLowerCase()} nhanh hơn {LAND_BONUS.strong * 100}%,{" "}
        {RESOURCE_NAME[land.weak].toLowerCase()} chậm hơn {-LAND_BONUS.weak * 100}%.
      </p>
    </div>
  );
}

/** Sân khấu chọn phe ở trang giới thiệu. Chỉ dựng cảnh khi người xem cuộn gần tới. */
export function FactionStage({ title, faction, onPick, children }: { title: ReactNode; faction: Faction; onPick: (faction: Faction) => void; children: ReactNode }) {
  const box = useRef<HTMLDivElement>(null);
  const near = useNear(box);
  const [burst, roar] = useBurst();
  const inside = (
    <>
      <Pennants faction={faction} onPick={(id) => { onPick(id); roar(id); }} />
      <div className="stage-text">{title}<Creed faction={faction} />{children}</div>
    </>
  );
  return <div ref={box}>{near ? <Scene faction={faction} leader={LEADER_OF[faction]} burst={burst}>{inside}</Scene> : <div className={`stage ${faction}`}>{inside}</div>}</div>;
}
