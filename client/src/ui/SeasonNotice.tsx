import { useState } from "react";
import { HOME_LAND, RESOURCE_NAME, type Faction } from "@game/shared";

const KEY = "trieu-rut.mua-1";

/** Thông báo vào mùa, hiện một lần ở lần đầu mở game trên mỗi máy. */
export function SeasonNotice({ playerId, faction, onStart }: { playerId: string; faction: Faction; onStart: () => void }) {
  const [open, setOpen] = useState(() => localStorage.getItem(KEY) !== playerId);
  if (!open) return null;
  const { name, strong, weak } = HOME_LAND[faction];
  return (
    <div className="season" role="dialog" aria-label="Mùa Xuân">
      <div>
        <img src="/svg/icon_mua_xuan.svg" alt="" width={72} height={72} />
        <h1>Mùa Xuân: thời săn bắt hái lượm</h1>
        <p>Ba trăm năm trước, nước dâng lên trong một đêm và nhấn chìm mọi thành phố. Mùa này nước bắt đầu rút, thú rừng trở lại, và người của bạn đi xuống từ vành đất cao.</p>
        <p><b>Lợi:</b> {name} thu thập {RESOURCE_NAME[strong].toLowerCase()} +30%.</p>
        <p><b>Hại:</b> {RESOURCE_NAME[weak].toLowerCase()} -20%.</p>
        <p><b>Nên làm trước:</b> theo nhiệm vụ ở góc trái. Lính ăn thức ăn mỗi ngày, nên vừa luyện quân vừa cho người đi hái lượm.</p>
        <button className="primary" autoFocus onClick={() => { localStorage.setItem(KEY, playerId); setOpen(false); onStart(); }}>Bắt đầu dựng trại</button>
      </div>
    </div>
  );
}
