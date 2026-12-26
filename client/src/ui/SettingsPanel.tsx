import { useSyncExternalStore } from "react";
import { audio } from "../fx/audio.ts";
import type { GameClient } from "../net.ts";
import { AccountBlock } from "./AccountBlock.tsx";
import { Icon, Sheet } from "./common.tsx";

export function SettingsPanel({ client, name, recoverable, devices, onLeave, onClose }: { client: GameClient; name: string; recoverable: boolean; devices: number; onLeave: () => void; onClose: () => void }) {
  const { on, volume, music } = useSyncExternalStore(audio.subscribe, audio.getSettings);
  const percent = Math.round(volume * 100);
  return (
    <Sheet title="Cài đặt" icon={<Icon name="cai_dat" size={52} />} onClose={onClose}>
      <div className="block">
        <h3>Tài khoản</h3>
        <p>{name} đang ở <b>Thế giới {client.world}</b>. Chỉ người cùng thế giới mới gặp nhau trên bản đồ, chat và lập liên minh được.</p>
        <AccountBlock client={client} name={name} recoverable={recoverable} />
        <button onClick={onLeave}>Đăng xuất</button>
        <p className="muted">{devices > 1 ? `Đang mở trên ${devices} thiết bị. ` : ""}Triều Rút bản {__VERSION__}</p>
      </div>
      <div className="block">
        <h3>Âm thanh</h3>
        <label className="switch">
          <span>Bật âm thanh</span>
          <input type="checkbox" role="switch" checked={on} onChange={(e) => { audio.set({ on: e.target.checked }); audio.play("nut"); }} />
        </label>
        <label className="field">Nhạc nền {Math.round(music * 100)}%
          <input type="range" min={0} max={100} value={Math.round(music * 100)} disabled={!on} onChange={(e) => audio.set({ music: Number(e.target.value) / 100 })} />
        </label>
        <label className="field">Tiếng động {percent}%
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
    </Sheet>
  );
}
