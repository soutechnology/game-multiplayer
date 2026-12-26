import { useEffect, useRef, useState, type FormEvent } from "react";
import { RegisterBody } from "@game/shared";
import { audio } from "../fx/audio.ts";
import { phoneBlocked } from "../screen.ts";

export interface Person { name: string; password: string }

const MIN_PASSWORD = 8;

/** Số ngày, giờ, phút còn lại tới giờ mở máy chủ. */
function useOpening(): string | null {
  const [opensAt, setOpensAt] = useState<number | null>(null);
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    fetch("/api/opening").then((r) => (r.ok ? r.json() : null)).then((state) => { if (state && !state.open) setOpensAt(state.opensAt); }).catch(() => undefined);
  }, []);
  useEffect(() => {
    if (opensAt === null) return;
    const timer = setInterval(() => setNow(Date.now()), 1_000);
    return () => clearInterval(timer);
  }, [opensAt]);
  if (opensAt === null || opensAt <= now) return null;
  const left = Math.floor((opensAt - now) / 1000);
  const [d, h, m, s] = [Math.floor(left / 86400), Math.floor(left / 3600) % 24, Math.floor(left / 60) % 60, left % 60];
  return `${d ? `${d} ngày ` : ""}${h} giờ ${m} phút ${s} giây`;
}

/** Khi trình duyệt điện thoại đã bị chặn chơi, nút chính thành gửi địa chỉ trang sang máy tính. */
function SendLink() {
  const [done, setDone] = useState(false);
  const url = location.origin + location.pathname;
  const send = async () => {
    try {
      if (navigator.share) await navigator.share({ title: "Kỷ Nguyên Bá Chủ", url });
      else { await navigator.clipboard.writeText(url); setDone(true); }
    } catch { /* Người dùng đóng bảng chia sẻ. */ }
  };
  return <button className="primary" onClick={() => void send()}>{done ? "Đã chép địa chỉ" : "Gửi link sang máy tính"}</button>;
}

export function Eye({ shown, onFlip }: { shown: boolean; onFlip: () => void }) {
  return (
    <button type="button" className="eye" aria-pressed={shown} aria-label="Hiện mật khẩu" onClick={onFlip}>
      <svg viewBox="0 0 24 24"><path d="M2 12s4-6.5 10-6.5S22 12 22 12s-4 6.5-10 6.5S2 12 2 12Z" /><circle cx="12" cy="12" r="3" />{!shown && <path d="M4 4l16 16" />}</svg>
    </button>
  );
}

/** Màn đầu tiên: Mã Phi Vân, tên game, và dải ghi danh dưới chân. Điền tên với mật khẩu ngay tại đây. */
export function Arrival({ person, onPerson, onType, onReady }: { person: Person; onPerson: (person: Person) => void; onType: () => void; onReady: () => void }) {
  const [shown, setShown] = useState(false);
  const [error, setError] = useState<{ text: string; about: "name" | "password" } | null>(null);
  const [phone] = useState(phoneBlocked);
  const waiting = useOpening();
  const nameBox = useRef<HTMLInputElement>(null);
  const passwordBox = useRef<HTMLInputElement>(null);
  const nameCheck = RegisterBody.shape.name.safeParse(person.name);
  const passwordCheck = RegisterBody.shape.password.safeParse(person.password);
  const change = (part: Partial<Person>) => { setError(null); onPerson({ ...person, ...part }); onType(); };
  const submit = (event: FormEvent) => {
    event.preventDefault();
    const wrong = nameCheck.success ? (passwordCheck.success ? null : "password") : "name";
    if (!wrong) { audio.play("len_duong"); return onReady(); }
    const text = person[wrong] ? (wrong === "name" ? nameCheck : passwordCheck).error!.issues[0]!.message : wrong === "name" ? "Bạn đặt tên trong game nhé." : "Bạn đặt mật khẩu nhé.";
    setError({ text, about: wrong });
    audio.play("loi");
    (wrong === "name" ? nameBox : passwordBox).current?.focus();
  };
  return (
    <header className="arrival">
      {!phone && <a className="sign-in" href="#dang-nhap">Đăng nhập</a>}
      <h1 className="logo"><img src="/web/ten.webp" alt="Kỷ Nguyên Bá Chủ" width={1200} height={902} fetchPriority="high" /></h1>
      {waiting ? <p className="strip countdown">Máy chủ mở sau <b>{waiting}</b></p> : phone ? (
        <div className="strip countdown"><p>Hiện chơi được trên máy tính. App điện thoại đang được làm.</p><SendLink /></div>
      ) : (
        <form className={`strip enlist ${error ? "wrong" : ""}`} onSubmit={submit} noValidate>
          {error && <p className="error" role="alert">{error.text}</p>}
          <label className={`${nameCheck.success ? "good" : ""} ${error?.about === "name" ? "bad" : ""}`}>
            <span>Tên trong game</span>
            <input ref={nameBox} id="ten-moi" value={person.name} onChange={(e) => change({ name: e.target.value })} autoComplete="username" maxLength={20} placeholder="Tên trong game" />
            <i aria-hidden="true" />
          </label>
          <label className={`${passwordCheck.success ? "good" : ""} ${error?.about === "password" ? "bad" : ""}`} style={{ "--day": Math.min(1, person.password.length / MIN_PASSWORD) } as React.CSSProperties}>
            <span>Mật khẩu</span>
            <input ref={passwordBox} type={shown ? "text" : "password"} value={person.password} onChange={(e) => change({ password: e.target.value })} autoComplete="new-password" placeholder="Mật khẩu, ít nhất 8 ký tự" />
            <Eye shown={shown} onFlip={() => setShown(!shown)} />
            <i aria-hidden="true" />
          </label>
          <button className="primary">Vào trận</button>
        </form>
      )}
    </header>
  );
}
