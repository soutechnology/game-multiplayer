import { useState } from "react";
import { HOME_LAND, RESOURCE_NAME, type Faction } from "@game/shared";
import { iconSrc } from "./common.tsx";

const KEY = "trieu-rut.mua-1";

/** Thông báo vào mùa, hiện một lần ở lần đầu mở game trên mỗi máy. */
export function SeasonNotice({ playerId, faction, world }: { playerId: string; faction: Faction; world: number }) {
  const [open, setOpen] = useState(() => localStorage.getItem(KEY) !== playerId);
  if (!open) return null;
  const { name, strong, weak } = HOME_LAND[faction];
  return (
    <div className="season" role="dialog" aria-label="Mùa Xuân">
      <div>
        <header><img src={iconSrc("mua_xuan")} alt="" width={84} height={84} /><h1>Mùa Xuân: thời săn bắt hái lượm</h1></header>
        <p>Ba trăm năm trước, nước dâng lên trong một đêm và nhấn chìm mọi thành phố. Mùa này nước bắt đầu rút, thú rừng trở lại, và người của bạn đi xuống từ vành đất cao.</p>
        {world > 1 && <p><b>Bạn ở Thế giới {world}.</b> Thế giới trước đã đủ người nên bạn dựng trại ở đất mới. Chỉ người cùng thế giới mới gặp nhau được.</p>}
        <p><b>Lợi:</b> {name} thu thập {RESOURCE_NAME[strong].toLowerCase()} +30%.</p>
        <p><b>Hại:</b> {RESOURCE_NAME[weak].toLowerCase()} -20%. Mỗi thứ Tư có thể có thiên tai làm hư nhà, mất của và khiến lính ốm.</p>
        <p><b>Nên làm trước:</b> theo nhiệm vụ ở góc trái. Lính ăn thức ăn mỗi ngày, nên vừa luyện quân vừa cho người đi hái lượm. Nghe còi báo thì bấm Phòng ngay.</p>
        <button className="primary" autoFocus onClick={() => { localStorage.setItem(KEY, playerId); setOpen(false); }}>Bắt đầu dựng trại</button>
      </div>
    </div>
  );
}
