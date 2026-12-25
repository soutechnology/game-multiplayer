import { useSyncExternalStore } from "react";
import { audio } from "../fx/audio.ts";
import { Sheet } from "./common.tsx";

export function SettingsPanel({ onLeave, onClose }: { onLeave: () => void; onClose: () => void }) {
  const { on, volume } = useSyncExternalStore(audio.subscribe, audio.getSettings);
  const percent = Math.round(volume * 100);
  return (
    <Sheet title="Cài đặt" icon={<img className="sheet-icon" src="/svg/icon_cai_dat.svg" alt="" />} onClose={onClose}>
      <div className="block">
        <h3>Âm thanh</h3>
        <label className="switch">
          <span>Bật âm thanh</span>
          <input type="checkbox" role="switch" checked={on} onChange={(e) => { audio.set({ on: e.target.checked }); audio.play("nut"); }} />
        </label>
        <label className="field">Âm lượng {percent}%
          <input
            type="range" min={0} max={100} value={percent} disabled={!on}
            onChange={(e) => audio.set({ volume: Number(e.target.value) / 100 })} onPointerUp={() => audio.play("nhan_do")} onKeyUp={() => audio.play("nhan_do")}
          />
        </label>
        <p className="muted">Lựa chọn được nhớ trên máy này.</p>
      </div>
      <div className="block">
        <h3>Chuyển động</h3>
        <p className="muted">Bật giảm chuyển động trong cài đặt của máy thì game tự tắt hoạt cảnh giao diện và chỉ hiện hiệu ứng dạng hình tĩnh.</p>
      </div>
      <div className="block">
        <h3>Tài khoản</h3>
        <button onClick={onLeave}>Đăng xuất</button>
      </div>
    </Sheet>
  );
}
