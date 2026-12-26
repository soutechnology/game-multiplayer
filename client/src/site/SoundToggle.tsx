import { useSyncExternalStore } from "react";
import { audio } from "../fx/audio.ts";

/** Nút tắt mở tiếng ở trang ngoài, dùng chung lựa chọn với bảng Cài đặt trong game. */
export function SoundToggle() {
  const { on } = useSyncExternalStore(audio.subscribe, audio.getSettings);
  const text = on ? "Tắt tiếng" : "Bật tiếng";
  return (
    <button type="button" className="sound-toggle" aria-label={text} title={text} onClick={() => audio.set({ on: !on })}>
      <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        <path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5z" fill="currentColor" />
        {on ? <path d="M15.5 9a4.2 4.2 0 0 1 0 6M18 6.5a8 8 0 0 1 0 11" /> : <path d="m16 9.5 5 5m0-5-5 5" />}
      </svg>
    </button>
  );
}
