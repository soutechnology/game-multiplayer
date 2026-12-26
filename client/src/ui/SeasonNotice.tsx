import { useState } from "react";
import { HOME_LAND, LEADER_NAME, RESOURCE_NAME, type Faction, type Leader } from "@game/shared";
import { audio } from "../fx/audio.ts";
import { Scene } from "../site/FactionStage.tsx";

const KEY = "trieu-rut.mua-1";

/** Thủ lĩnh đón người mới bằng vài câu, hiện một lần ở lần đầu mở game trên mỗi máy. Chạm đâu cũng qua câu kế tiếp. */
export function SeasonNotice({ playerId, faction, leader, world }: { playerId: string; faction: Faction; leader: Leader; world: number }) {
  const [open, setOpen] = useState(() => localStorage.getItem(KEY) !== playerId);
  const [beat, setBeat] = useState(0);
  if (!open) return null;
  const { name, strong, weak } = HOME_LAND[faction];
  const lines = [
    "Ba trăm năm trước, biển nuốt mọi thành phố chỉ trong một đêm. Mùa này nước bắt đầu rút, và chúng ta là những người đầu tiên đi xuống.",
    `Đây là ${name}. ${RESOURCE_NAME[strong]} ở đây dễ kiếm, còn ${RESOURCE_NAME[weak].toLowerCase()} thì hiếm. Thứ Tư nào trời cũng có thể nổi thiên tai, nên nhớ chừa của để dành.`,
    "Lính phải ăn mỗi ngày, vừa luyện quân vừa cho người đi hái lượm nhé. Nghe còi báo thì bấm Phòng ngay. Việc đầu tiên tôi đã ghi ở góc trái.",
  ];
  if (world > 1) lines.splice(1, 0, `Bạn ở Thế giới ${world}. Thế giới trước đã đủ người nên ta dựng trại ở đất mới. Chỉ người cùng thế giới mới gặp nhau được.`);
  const last = beat === lines.length - 1;
  const close = () => { localStorage.setItem(KEY, playerId); setOpen(false); audio.play("nhan_do"); };
  const next = () => (last ? close() : setBeat(beat + 1));
  return (
    <div className="season" role="dialog" aria-label={`${LEADER_NAME[leader]} đón bạn`} onClick={next}>
      <Scene faction={faction} leader={leader} near={beat > 0} burst={beat + 1}>
        <div className="speech">
          <b>{LEADER_NAME[leader]}</b>
          <p key={beat} aria-live="polite">{lines[beat]}</p>
          <footer onClick={(e) => e.stopPropagation()}>
            {!last && <button className="link" onClick={close}>Bỏ qua</button>}
            <button className="primary" autoFocus key={beat} onClick={next}>{last ? "Bắt đầu dựng trại" : "Nghe tiếp"}</button>
          </footer>
        </div>
      </Scene>
    </div>
  );
}
