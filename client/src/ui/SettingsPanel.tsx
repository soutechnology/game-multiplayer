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
}

function NicknameForm({ client, name, rewards: { renamed, renameCards } }: ProfileProps) {
  const [value, setValue] = useState("");
  const [confirm, setConfirm] = useState<{ nickname: string; previous: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState<string | null>(null);
  const needsCard = renamed && renameCards === 0;

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (busy || needsCard) return;
    setSaved(null);
    setError(null);
    const checked = Nickname.safeParse(value);
    if (!checked.success) return setError(checked.error.issues[0]!.message);
    if (!confirm || confirm.previous !== name) return setConfirm({ nickname: checked.data, previous: name });
    setBusy(true);
    const message = await client.order({ t: "rename", ...confirm });
    setBusy(false);
    // Bị từ chối thì trả về ô nhập, giữ nguyên chữ đã gõ, để thấy ngay lý do và sửa luôn.
    if (message) {
      setConfirm(null);
      return setError(message);
    }
    if (client.getSnapshot().player?.name !== confirm.nickname) {
      return setError("Chưa xác nhận được biệt danh mới. Hãy kiểm tra lại tên hiện tại trước khi thử lại.");
    }
    setConfirm(null);
    setValue("");
    setSaved(confirm.nickname);
  }

  return (
    <form className="block" onSubmit={submit}>
      <h3>Biệt danh</h3>
      {saved === name && <p role="status">Đã đổi biệt danh thành <b>{name}</b>.</p>}
      <p>Người khác thấy bạn là <b>{name}</b>. Đổi biệt danh không làm thay đổi tên đăng nhập.</p>
      <p className="card-count">{renamed ? "Mỗi lần đổi cần 1 Thẻ đổi tên." : "Lần đổi đầu tiên miễn phí."} Bạn có <Icon name="the_doi_ten" /> <b>{renameCards}</b> thẻ.</p>
      {error && <p className="warn" role="alert">{error}</p>}
      {!needsCard && saved !== name && (confirm && confirm.previous === name ? (
        <>
          <p>Đổi thành <b>{confirm.nickname}</b> và {renamed ? "dùng 1 Thẻ đổi tên" : "dùng lượt miễn phí"}?</p>
          <div className="row">
            <button type="button" disabled={busy} onClick={() => { setConfirm(null); setError(null); }}>Sửa tên</button>
            <button type="submit" className="primary" disabled={busy}>{busy ? "Đang lưu…" : "Xác nhận đổi"}</button>
          </div>
        </>
      ) : (
        <>
          <label className="field">Biệt danh mới
            <input autoComplete="off" maxLength={20} placeholder="3–20 ký tự, khác tên đăng nhập" value={value}
              onChange={(e) => { setValue(e.target.value); setConfirm(null); setError(null); setSaved(null); }} />
          </label>
          <button type="submit" disabled={busy || !value.trim()}>Đổi biệt danh</button>
        </>
      ))}
      {!needsCard && saved === name && <button type="button" onClick={() => setSaved(null)}>Đổi lần nữa</button>}
    </form>
  );
}

export function SettingsPanel({ client, name, rewards, recoverable, devices, onLeave, onClose }: ProfileProps & { recoverable: boolean; devices: number; onLeave: () => void; onClose: () => void }) {
  const { on, volume, music, musicOn } = useSyncExternalStore(audio.subscribe, audio.getSettings);
  const choice = useSyncExternalStore(quality.subscribe, quality.getChoice);
  const level = useSyncExternalStore(quality.subscribe, quality.getLevel);
  const percent = Math.round(volume * 100);
  return (
    <Sheet title="Cài đặt" tone="stone" icon={<Icon name="cai_dat" size={52} />} onClose={onClose}>
      <div className="cols">
      <div className="col">
      <NicknameForm client={client} name={name} rewards={rewards} />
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
    </Sheet>
  );
}
