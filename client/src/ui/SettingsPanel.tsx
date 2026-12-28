import { useState, useSyncExternalStore, type FormEvent } from "react";
import { Nickname, type CampState } from "@game/shared";
import { audio } from "../fx/audio.ts";
import { CHOICES, quality, type Choice } from "../fx/quality.ts";
import type { GameClient } from "../net.ts";
import { AccountBlock } from "./AccountBlock.tsx";
import { Icon, Sheet } from "./common.tsx";

const EFFECT_NAME: Record<Choice, string> = { tu_dong: "Tự động", day_du: "Đầy đủ", vua: "Vừa", nhe: "Nhẹ" };
const LEVEL_NAME = ["nhẹ", "vừa", "đầy đủ"] as const;

interface ProfileProps {
  client: GameClient;
  name: string;
  rewards: CampState["flames"];
  onAds: (() => void) | null;
}

function NicknameForm({ client, name, rewards: { renamed, renameCards }, onAds }: ProfileProps) {
  const [value, setValue] = useState("");
  const [confirm, setConfirm] = useState<{ nickname: string; previous: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const needsCard = renamed && renameCards === 0;

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (busy || needsCard) return;
    setSaved(false);
    setError(null);
    const checked = Nickname.safeParse(value);
    if (!checked.success) return setError(checked.error.issues[0]!.message);
    if (!confirm || confirm.previous !== name) return setConfirm({ nickname: checked.data, previous: name });
    setBusy(true);
    const message = await client.order({ t: "rename", ...confirm });
    setBusy(false);
    setConfirm(null);
    if (message) return setError(message);
    setValue("");
    setSaved(true);
  }

  return (
    <form className="block" onSubmit={submit}>
      <h3>Biệt danh</h3>
      <p>Người khác thấy bạn là <b>{name}</b>. Đổi biệt danh không làm thay đổi tên đăng nhập.</p>
      <p>{renamed ? "Mỗi lần đổi cần 1 Thẻ đổi tên." : "Lần đổi đầu tiên miễn phí."} Bạn có <b>{renameCards}</b> thẻ.</p>
      {saved && <p role="status">Đã lưu biệt danh mới.</p>}
      {!needsCard && (confirm && confirm.previous === name ? (
        <>
          <p>Đổi thành <b>{confirm.nickname}</b> và {renamed ? "dùng 1 Thẻ đổi tên" : "dùng lượt miễn phí"}?</p>
          <div className="row">
            <button type="button" disabled={busy} onClick={() => setConfirm(null)}>Quay lại</button>
            <button type="submit" className="primary" disabled={busy}>{busy ? "Đang lưu…" : "Xác nhận đổi"}</button>
          </div>
        </>
      ) : (
        <>
          <label className="field">Biệt danh mới
            <input autoComplete="off" maxLength={20} placeholder="3–20 ký tự, khác tên đăng nhập" value={value}
              onChange={(e) => { setValue(e.target.value); setConfirm(null); setError(null); setSaved(false); }} />
          </label>
          <button type="submit" disabled={busy || !value.trim()}>Đổi biệt danh</button>
        </>
      ))}
      {error && <p className="warn" role="alert">{error}</p>}
      {needsCard && (onAds
        ? <button type="button" onClick={onAds}>Xem quảng cáo để nhận 1 thẻ</button>
        : <p className="muted">Máy chủ đang tắt quảng cáo nên bạn chưa thể nhận thêm thẻ.</p>)}
    </form>
  );
}

export function SettingsPanel({ client, name, rewards, onAds, recoverable, devices, onLeave, onClose }: ProfileProps & { recoverable: boolean; devices: number; onLeave: () => void; onClose: () => void }) {
  const { on, volume, music, musicOn } = useSyncExternalStore(audio.subscribe, audio.getSettings);
  const choice = useSyncExternalStore(quality.subscribe, quality.getChoice);
  const level = useSyncExternalStore(quality.subscribe, quality.getLevel);
  const percent = Math.round(volume * 100);
  return (
    <Sheet title="Cài đặt" icon={<Icon name="cai_dat" size={52} />} onClose={onClose}>
      <div className="cols">
      <div className="col">
      <NicknameForm client={client} name={name} rewards={rewards} onAds={onAds} />
      <div className="block">
        <h3>Tài khoản</h3>
        <p>{name} đang ở <b>Thế giới {client.world}</b>. Chỉ người cùng thế giới mới gặp nhau trên bản đồ, chat và lập liên minh được.</p>
        <AccountBlock client={client} name={name} recoverable={recoverable} />
        <button onClick={onLeave}>Đăng xuất</button>
        <p className="muted">{devices > 1 ? `Đang mở trên ${devices} thiết bị. ` : ""}Kỷ Nguyên Bá Chủ bản {__VERSION__}</p>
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
      <div className="block">
        <h3>Nguồn hình ảnh</h3>
        <p className="muted">Các tướng dựng từ hai nhân vật mẫu của Blender Foundation (studio.blender.org), đã chỉnh sửa, dùng theo giấy phép CC BY 4.0 (creativecommons.org/licenses/by/4.0):</p>
        <p className="muted">Rain Rig (CC) Blender Foundation | studio.blender.org<br />Snow Rig (CC) Blender Foundation | studio.blender.org</p>
      </div>
    </Sheet>
  );
}
