import { useState } from "react";
import { FLAME_NAME, RESOURCES, RESOURCE_NAME, flameRules, viewBag, viewBlocked, viewsToday, type CampState } from "@game/shared";
import { Icon, Sheet, num } from "./common.tsx";

/**
 * Phần mở quảng cáo do từng nền tảng gắn vào: trang web hay app đặt `window.gameAds` bằng SDK của mạng quảng cáo mình dùng.
 * `ref` phải được gửi kèm làm dữ liệu riêng của lượt xem, để mạng gọi về máy chủ đúng người. Chưa gắn thì chưa xem được.
 */
declare global {
  interface Window { gameAds?: { show(ref: string): Promise<void> } }
}

export function FlamePanel({ camp, adRef, now, pace, onClose }: { camp: CampState; adRef: string; now: number; pace: number; onClose: () => void }) {
  const rules = flameRules();
  const [watching, setWatching] = useState(false);
  const [failed, setFailed] = useState(false);
  const blocked = viewBlocked(camp, now, pace);
  const bag = viewBag(camp);
  const gain = [...RESOURCES.filter((r) => bag[r]).map((r) => `${num(bag[r]!)} ${RESOURCE_NAME[r].toLowerCase()}`)].join(", ");
  const watch = async () => {
    setWatching(true);
    setFailed(false);
    try { await window.gameAds!.show(adRef); } catch { setFailed(true); }
    setWatching(false);
  };
  return (
    <Sheet title="Thưởng quảng cáo" tone="ember" icon={<Icon name="lua_thieng" size={52} />} onClose={onClose}>
      <p className="muted">Mỗi lượt xem hợp lệ tặng 1 Thẻ đổi tên và thêm tài nguyên. Bạn có {camp.flames.renameCards} thẻ. Trại càng làm ra nhiều, mỗi lượt càng được nhiều.</p>
      {(rules.lua > 0 || camp.flames.held > 0) && <p className="muted">{FLAME_NAME} dùng để chữa tướng trọng thương (ở bảng Tướng) và đặt lại toàn bộ nét riêng (ở Lều Thủ Lĩnh, trang Nét riêng). Đủ {num(rules.gia_dat_lai)} là đặt lại được, bạn đang có {num(camp.flames.held)}.</p>}
      {rules.bat && (
        <>
          <p>Mỗi lượt được 1 Thẻ đổi tên{gain && `, ${gain}`}{rules.lua > 0 && `, kèm ${num(rules.lua)} ${FLAME_NAME}`}.</p>
          <p>Hôm nay đã xem {viewsToday(camp, now, pace)} / {rules.toi_da_ngay} lượt.</p>
          {!window.gameAds ? <p className="warn">Bản này chưa nối mạng quảng cáo nên chưa xem được.</p> : blocked && <p className="warn">{blocked}</p>}
          {failed && <p className="warn">Quảng cáo chưa mở được. Bạn thử lại sau.</p>}
          <button className="primary" disabled={!window.gameAds || watching || blocked !== null} onClick={() => void watch()}>{watching ? "Đang mở quảng cáo" : "Xem quảng cáo"}</button>
          <p className="muted">Phần thưởng vào kho sau khi mạng quảng cáo báo bạn đã xem hết, có thể chậm vài giây.</p>
        </>
      )}
    </Sheet>
  );
}
