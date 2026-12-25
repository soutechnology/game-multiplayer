import { useState } from "react";
import { HOME_LAND, RESOURCE_NAME, type Faction } from "@game/shared";
import { iconSrc } from "./common.tsx";

const KEY = "trieu-rut.mua-1";

/** Thông báo vào mùa, hiện một lần ở lần đầu mở game trên mỗi máy. */
export function SeasonNotice({ playerId, faction }: { playerId: string; faction: Faction }) {
  const [open, setOpen] = useState(() => localStorage.getItem(KEY) !== playerId);
  if (!open) return null;
  const { name, strong, weak } = HOME_LAND[faction];
  return (
    <div className="season" role="dialog" aria-label="Mùa Xuân">
      <div>
        <img className="season-mark" src={iconSrc("mua")} alt="" width={120} height={120} />
        <h1>Mùa Xuân: thời săn bắt hái lượm</h1>
        <p>Ba trăm năm trước, nước dâng lên trong một đêm và nhấn chìm mọi thành phố. Mùa này nước bắt đầu rút, thú rừng trở lại, và người của bạn đi xuống từ vành đất cao.</p>
        <p><b>Lợi:</b> {name} thu thập {RESOURCE_NAME[strong].toLowerCase()} +30%.</p>
        <p><b>Hại:</b> {RESOURCE_NAME[weak].toLowerCase()} -20%. Mỗi thứ Tư có thể có thiên tai làm hư nhà, mất của và khiến lính ốm.</p>
        <p><b>Nên làm trước:</b> theo nhiệm vụ ở góc trái. Lính ăn thức ăn mỗi ngày, nên vừa luyện quân vừa cho người đi hái lượm. Nghe còi báo thì bấm Phòng ngay.</p>
        <button className="primary" autoFocus onClick={() => { localStorage.setItem(KEY, playerId); setOpen(false); }}>Bắt đầu dựng trại</button>
      </div>
    </div>
  );
}
