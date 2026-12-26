import { useCallback, useEffect, useRef, useState } from "react";
import { audio } from "../fx/audio.ts";
import { reducedMotion } from "./gl.ts";

const SEEN = "trieu-rut.da-xem-intro";
/** Phim đứng quá chừng này (chưa chạy được, hay mạng nghẽn giữa chừng) thì vào thẳng form, không bắt người ta ngồi chờ. */
const PATIENCE = 4_000;
/** Chớp sáng cuối phim tan dần, để lộ trang bên dưới. */
const FADE = 700;
/** Đoạn cuối phim, tính bằng giây, chỉ còn màu trắng và tiếng. Trang hiện ra từ đây, tiếng chạy tiếp: cú nổ rơi đúng lúc logo nện xuống. */
const TAIL = 2.9;

/** Lần đầu tới thì chiếu phim mở màn. Đã xem, máy tắt chuyển động, đang tiết kiệm dữ liệu hoặc mạng quá chậm thì thôi. */
export function introDue(): boolean {
  try { if (localStorage.getItem(SEEN)) return false; } catch { return false; }
  return !reducedMotion() && !thriftyLine();
}

/** Máy đang tiết kiệm dữ liệu hoặc mạng quá chậm: không tải phim và nhạc ở trang ngoài. */
export function thriftyLine(): boolean {
  const line = (navigator as { connection?: { saveData?: boolean; effectiveType?: string } }).connection;
  return Boolean(line?.saveData) || /2g|3g/.test(line?.effectiveType ?? "");
}

/**
 * Phim mở màn phủ kín trang ghi danh, khung cuối là chớp sáng trắng rồi tan ra trang thật. Thử chiếu có tiếng trước; trình duyệt chặn
 * thì chiếu câm và mời bật tiếng. Phim lỗi hay tải lâu thì tự đóng. `onReveal` gọi lúc bắt đầu tan, `onDone` gọi khi đã tan hết.
 */
export function Intro({ onReveal, onDone }: { onReveal: () => void; onDone: () => void }) {
  const film = useRef<HTMLVideoElement>(null);
  const [silent, setSilent] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const left = useRef(false);
  const leave = useCallback((ending = false) => {
    if (left.current) return;
    left.current = true;
    try { localStorage.setItem(SEEN, "1"); } catch { /* Không lưu được thì lần sau chiếu lại, vẫn có nút bỏ qua. */ }
    if (!ending) film.current?.pause();
    setLeaving(true);
    onReveal();
    setTimeout(onDone, ending ? TAIL * 1000 : FADE);
  }, [onReveal, onDone]);

  useEffect(() => {
    const video = film.current!;
    const { on, volume } = audio.getSettings();
    video.volume = volume;
    video.muted = !on || volume === 0;
    video.play().catch((reason: DOMException) => {
      if (reason.name === "AbortError") return;
      video.muted = true;
      setSilent(on);
      video.play().catch(() => leave());
    });
    let frame = 0;
    const follow = () => { if (video.duration - video.currentTime <= TAIL) leave(true); else frame = requestAnimationFrame(follow); };
    follow();
    let last = 0;
    const watch = setInterval(() => { if (video.currentTime === last && !document.hidden) leave(); last = video.currentTime; }, PATIENCE);
    const key = (event: KeyboardEvent) => { if (event.key === "Escape") leave(); };
    addEventListener("keydown", key);
    return () => { cancelAnimationFrame(frame); clearInterval(watch); removeEventListener("keydown", key); video.pause(); };
  }, [leave]);

  return (
    <div className={`intro ${leaving ? "leaving" : ""}`} role="dialog" aria-label="Phim mở màn" inert={leaving}>
      <video ref={film} src={matchMedia("(min-width: 1001px)").matches ? "/web/intro.mp4" : "/web/intro_nho.mp4"} playsInline preload="auto" onEnded={() => leave()} onError={() => leave()} />
      {silent && <button type="button" className="sound" onClick={() => { film.current!.muted = false; setSilent(false); }}>Bật tiếng</button>}
      <button type="button" className="skip" onClick={() => leave()}>Bỏ qua</button>
    </div>
  );
}
