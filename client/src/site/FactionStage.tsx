import type { ReactNode } from "react";
import { FACTION_NAME, HOME_LAND, LAND_BONUS, LEADER_NAME, RESOURCE_NAME, type Faction, type Leader } from "@game/shared";
import { LEADER_OF, LINE_UP, MOTTO } from "./lore.ts";

/** Sân khấu chọn phe: thủ lĩnh đứng cao hết khung, cả nền ngả theo màu phe. Dùng ở trang giới thiệu và lúc tạo nhân vật. */
export function FactionStage({ title, faction, leader = LEADER_OF[faction], onPick, children }: {
  title: ReactNode; faction: Faction; leader?: Leader; onPick: (faction: Faction) => void; children?: ReactNode;
}) {
  const land = HOME_LAND[faction];
  return (
    <div className={`stage ${faction}`}>
      <div className="stage-art" key={leader}><img src={`/tuong_toan_than/${leader}.webp`} alt={LEADER_NAME[leader]} width={720} height={953} /></div>
      <div className="stage-text">
        {title}
        <fieldset className="banners">
          <legend>Phe</legend>
          {LINE_UP.map((id) => (
            <label key={id} className={id}>
              <input type="radio" name="faction" checked={faction === id} onChange={() => onPick(id)} />
              <img src={`/tuong/${LEADER_OF[id]}.webp`} alt="" width={512} height={512} loading="lazy" />
              <span>{FACTION_NAME[id]}</span>
            </label>
          ))}
        </fieldset>
        <div className="creed" aria-live="polite">
          <blockquote>{MOTTO[faction]}</blockquote>
          <p>
            Trại dựng ở {land.name}. Thu thập {RESOURCE_NAME[land.strong].toLowerCase()} nhanh hơn {LAND_BONUS.strong * 100}%,{" "}
            {RESOURCE_NAME[land.weak].toLowerCase()} chậm hơn {-LAND_BONUS.weak * 100}%.
          </p>
        </div>
        {children}
      </div>
    </div>
  );
}
