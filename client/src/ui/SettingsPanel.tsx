import { useSyncExternalStore } from "react";
import { audio } from "../fx/audio.ts";
import { CHOICES, quality, type Choice } from "../fx/quality.ts";
import type { GameClient } from "../net.ts";
import { AccountBlock } from "./AccountBlock.tsx";
import { Icon, Sheet } from "./common.tsx";

const EFFECT_NAME: Record<Choice, string> = { tu_dong: "Tự động", day_du: "Đầy đủ", vua: "Vừa", nhe: "Nhẹ" };
const LEVEL_NAME = ["nhẹ", "vừa", "đầy đủ"] as const;

export function SettingsPanel({ client, name, recoverable, devices, onLeave, onClose }: { client: GameClient; name: string; recoverable: boolean; devices: number; onLeave: () => void; onClose: () => void }) {
  const { on, volume, music, musicOn } = useSyncExternalStore(audio.subscribe, audio.getSettings);
  const choice = useSyncExternalStore(quality.subscribe, quality.getChoice);
  const level = useSyncExternalStore(quality.subscribe, quality.getLevel);
  const percent = Math.round(volume * 100);
  return (
    <Sheet title="Cài đặt" icon={<Icon name="cai_dat" size={52} />} onClose={onClose}>
      <div className="cols">
      <div className="col">
      <div className="block">
        <h3>Tài khoản</h3>
        <p>{name} đang ở <b>Thế giới {client.world}</b>. Chỉ người cùng thế giới mới gặp nhau trên bản đồ, chat và lập liên minh được.</p>
        <AccountBlock client={client} name={name} recoverable={recoverable} />
        <button onClick={onLeave}>Đăng xuất</button>
        <p className="muted">{devices > 1 ? `Đang mở trên ${devices} thiết bị. ` : ""}Kỷ Nguyên Bá Chủ bản {__VERSION__}</p>
      </div>
      <div className="block">
        <h3>Nguồn hình ảnh</h3>
        <p className="muted">Các tướng dựng từ hai nhân vật mẫu của Blender Foundation (studio.blender.org), đã chỉnh sửa, dùng theo giấy phép CC BY 4.0 (creativecommons.org/licenses/by/4.0):</p>
        <p className="muted">Rain Rig (CC) Blender Foundation | studio.blender.org<br />Snow Rig (CC) Blender Foundation | studio.blender.org</p>
      </div>
      </div>
      <div className="col">
      <div className="block">
        <h3>Âm thanh</h3>
        <label className="switch">
          <span>Bật âm thanh</span>
          <input type="checkbox" role="switch" checked={on} onChange={(e) => { audio.set({ on: e.target.checked }); audio.play("nut"); }} />
        </label>
        <label className="switch">
          <span>Bật nhạc nền</span>
          <input type="checkbox" role="switch" checked={musicOn} disabled={!on} onChange={(e) => audio.set({ musicOn: e.target.checked })} />
        </label>
        <label className="field">Nhạc nền {Math.round(music * 100)}%
          <input type="range" min={0} max={100} value={Math.round(music * 100)} disabled={!on || !musicOn} onChange={(e) => audio.set({ music: Number(e.target.value) / 100 })} />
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
        <h3>Hiệu ứng</h3>
        <div className="choices levels" role="radiogroup" aria-label="Mức hiệu ứng">
          {CHOICES.map((c) => <button key={c} role="radio" aria-checked={c === choice} className={c === choice ? "on" : ""} onClick={() => quality.set(c)}>{EFFECT_NAME[c]}</button>)}
        </div>
        <p className="muted">{choice === "tu_dong" ? `Game tự chọn theo sức máy, đang dùng mức ${LEVEL_NAME[level]}. Máy chậm hoặc nóng thì tự giảm.` : level === 0 ? "Ít hạt bay và hình nhẹ hơn, dành cho máy yếu hoặc khi muốn đỡ tốn pin." : "Game giữ đúng mức này, kể cả khi máy chạy chậm."}</p>
        <p className="muted">Bật giảm chuyển động trong cài đặt của máy thì game tự tắt hoạt cảnh giao diện và chỉ hiện hiệu ứng dạng hình tĩnh.</p>
      </div>
      </div>
      </div>
    </Sheet>
  );
}
