import { useState } from "react";
import { FLAME_NAME, flameRules, viewBlocked, viewsToday, type CampState } from "@game/shared";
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
  const watch = async () => {
    setWatching(true);
    setFailed(false);
    try { await window.gameAds!.show(adRef); } catch { setFailed(true); }
    setWatching(false);
  };
  return (
    <Sheet title={FLAME_NAME} icon={<Icon name="thoi_gian" size={52} />} onClose={onClose}>
      <p><b>Đang có {num(camp.flames.held)}</b> trên {num(rules.kho)}. Một {FLAME_NAME} rút được {rules.phut} phút xây, luyện, học hay chữa thương.</p>
      <p className="muted">{FLAME_NAME} còn dùng để học bậc lính thay tài nguyên, hồi máu tướng và gọi lại tướng tử trận. Chỉ nhận được bằng cách xem quảng cáo, không tặng hay đổi cho ai được.</p>
      {rules.bat && (
        <>
          <p>Hôm nay đã xem {viewsToday(camp, now, pace)} / {rules.toi_da_ngay} lượt, mỗi lượt được {rules.moi_lan} {FLAME_NAME}.</p>
          {!window.gameAds ? <p className="warn">Bản này chưa nối mạng quảng cáo nên chưa xem được.</p> : blocked && <p className="warn">{blocked}</p>}
          {failed && <p className="warn">Quảng cáo chưa mở được. Bạn thử lại sau.</p>}
          <button className="primary" disabled={!window.gameAds || watching || blocked !== null} onClick={() => void watch()}>{watching ? "Đang mở quảng cáo" : "Xem quảng cáo"}</button>
          <p className="muted">Phần thưởng vào kho sau khi mạng quảng cáo báo bạn đã xem hết, có thể chậm vài giây.</p>
        </>
      )}
    </Sheet>
  );
}
