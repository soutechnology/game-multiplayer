import { useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import { INVITE_NEEDED, INVITE_WRONG, LoginBody, NAME_PLAIN, NAME_RULE, NAME_TAKEN, RegisterBody, type AuthResult } from "@game/shared";
import { audio } from "../fx/audio.ts";
import { login, register } from "../net.ts";
import { phoneBlocked, phoneWords } from "../screen.ts";
import { RecoverForm } from "../ui/RecoverForm.tsx";
import { reducedMotion } from "./gl.ts";
import { Policy } from "./Policy.tsx";

/** onRefused: mã đã nhập ở cổng không còn dùng được, quay ra cổng. */
interface Entry { onSignedIn: (result: AuthResult) => void; onCharge: () => void; onRefused: (message: string) => void }
/** Mật khẩu dài tới đâu thì thêm một vạch lửa. */
const STRENGTH = [8, 10, 12, 15];
const STRENGTH_WORD = ["", "Đủ dùng", "Khá", "Chắc", "Rất chắc"];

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

/** Điện thoại chưa vào chơi được, nút chính thành gửi địa chỉ trang sang máy tính. */
function SendLink() {
  const [done, setDone] = useState(false);
  const url = location.origin + location.pathname;
  const send = async () => {
    try {
      if (navigator.share) await navigator.share({ title: "Kỷ Nguyên Bá Chủ", url });
      else { await navigator.clipboard.writeText(url); setDone(true); }
    } catch { /* Người dùng đóng bảng chia sẻ. */ }
  };
  return <button className="forge" onClick={() => void send()}>{done ? "Đã chép địa chỉ" : "Gửi link sang máy tính"}</button>;
}

const NAME_MARK = <path d="M12 12a4.2 4.2 0 1 0 0-8.4 4.2 4.2 0 0 0 0 8.4Zm-8 8.4c.6-4 3.8-6 8-6s7.4 2 8 6" />;
const LOCK_MARK = <path d="M6 10.5h12v9.6H6zM8.4 10.5V7.4a3.6 3.6 0 0 1 7.2 0v3.1M12 14v3" />;

function Slot({ label, mark, note, state, children }: { label: string; mark: ReactNode; note?: ReactNode; state?: "good" | "bad" | ""; children: ReactNode }) {
  return (
    <label className={`slot ${state ?? ""}`}>
      <b>{label}</b><svg viewBox="0 0 24 24" aria-hidden="true">{mark}</svg>{children}{note && <small>{note}</small>}
    </label>
  );
}

function Secret({ value, onChange, fresh }: { value: string; onChange: (value: string) => void; fresh?: boolean }) {
  const [shown, setShown] = useState(false);
  return (
    <>
      <input type={shown ? "text" : "password"} value={value} onChange={(e) => onChange(e.target.value)} autoComplete={fresh ? "new-password" : "current-password"} placeholder={fresh ? "Mật khẩu 8+ ký tự" : "Mật khẩu"} />
      <button type="button" className="eye" aria-pressed={shown} aria-label="Hiện mật khẩu" onClick={() => setShown(!shown)}>
        <svg viewBox="0 0 24 24"><path d="M2 12s4-6.5 10-6.5S22 12 22 12s-4 6.5-10 6.5S2 12 2 12Z" /><circle cx="12" cy="12" r="3" />{!shown && <path d="M4 4l16 16" />}</svg>
      </button>
    </>
  );
}

/** Xác nhận riêng điều khoản và xử lý dữ liệu trước khi ghi danh. */
function Enlist({ onSignedIn, onCharge, onRefused }: Entry) {
  const [terms, setTerms] = useState(false);
  const [privacy, setPrivacy] = useState(false);
  const [name, setName] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<{ text: string; about?: "name" | "password" } | null>(null);
  const [busy, setBusy] = useState(false);
  const form = useRef<HTMLFormElement>(null);
  const nameCheck = RegisterBody.shape.name.safeParse(name);
  const passwordCheck = RegisterBody.shape.password.safeParse(password);
  // Báo ngay khi vừa gõ dấu hay ký tự lạ. Không tự xóa chữ, vì bộ gõ tiếng Việt đang ghép dấu sẽ bị loạn.
  const odd = !NAME_PLAIN.test(name.trim());
  const shownError = error?.text ?? (odd ? NAME_RULE : "");
  const strength = passwordCheck.success ? STRENGTH.filter((n) => password.length >= n).length : 0;
  const complain = (text: string, about?: "name" | "password") => {
    setError({ text, about });
    audio.play("loi");
    if (about) form.current?.querySelectorAll("input")[about === "name" ? 0 : 1]?.focus();
  };
  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (busy || !terms || !privacy) return;
    if (!nameCheck.success) return complain(name ? nameCheck.error.issues[0]!.message : "Bạn đặt tên đăng nhập nhé.", "name");
    if (!passwordCheck.success) return complain(password ? passwordCheck.error.issues[0]!.message : "Bạn đặt mật khẩu nhé.", "password");
    setError(null);
    setBusy(true);
    try {
      const result = await register(name, password, terms, privacy);
      audio.play("trieu");
      onCharge();
      setTimeout(() => onSignedIn(result), reducedMotion() ? 0 : 1300);
    } catch (cause) {
      const { message } = cause as Error;
      if (message === INVITE_NEEDED || message === INVITE_WRONG) return onRefused(message);
      complain(message, message === NAME_TAKEN ? "name" : undefined);
      setBusy(false);
    }
  };
  return (
    <form ref={form} className="enlist" onSubmit={(e) => void submit(e)} noValidate>
      <Slot label="Tên đăng nhập" mark={NAME_MARK} note={name && `${[...name].length}/20`} state={odd || error?.about === "name" ? "bad" : nameCheck.success ? "good" : ""}>
        <input id="ten-moi" value={name} onChange={(e) => { setName(e.target.value); setError(null); }} autoComplete="username" maxLength={20} placeholder="Tên đăng nhập" />
      </Slot>
      <Slot label="Mật khẩu" mark={LOCK_MARK} note={password && <i className="notches" title={STRENGTH_WORD[strength]}>{STRENGTH.map((n, i) => <i key={n} className={i < strength ? "lit" : ""} />)}</i>} state={error?.about === "password" ? "bad" : passwordCheck.success ? "good" : ""}>
        <Secret fresh value={password} onChange={(v) => { setPassword(v); setError(null); }} />
      </Slot>
      {shownError && <p className="error" role="alert">{shownError}</p>}
      <div className="consent">
        <input type="checkbox" id="agree-terms" aria-label="Tôi đồng ý với Điều khoản sử dụng" required checked={terms} disabled={busy} onChange={(e) => { setTerms(e.target.checked); setError(null); }} />
        <span><label htmlFor="agree-terms">Tôi đồng ý với </label><Policy start={1} label="Điều khoản sử dụng" />.</span>
      </div>
      <div className="consent">
        <input type="checkbox" id="agree-privacy" aria-label="Tôi đồng ý cho xử lý dữ liệu theo Chính sách dữ liệu cá nhân" required checked={privacy} disabled={busy} onChange={(e) => { setPrivacy(e.target.checked); setError(null); }} />
        <span><label htmlFor="agree-privacy">Tôi đồng ý cho xử lý dữ liệu theo </label><Policy start={2} label="Chính sách dữ liệu cá nhân" />.</span>
      </div>
      <div className="deeds"><button className="forge" disabled={busy || !terms || !privacy}>{busy ? "Đang ghi tên…" : "Ghi danh"}</button></div>
    </form>
  );
}

function Return({ onSignedIn, onCharge, onRefused }: Entry) {
  const [name, setName] = useState("");
  const [password, setPassword] = useState("");
  const [recovering, setRecovering] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const complain = (text: string) => { setError(text); audio.play("loi"); };
  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (!LoginBody.safeParse({ name, password }).success) return complain("Bạn điền tên và mật khẩu nhé.");
    setError(null);
    setBusy(true);
    try {
      const result = await login(name, password);
      audio.play("trieu");
      onCharge();
      setTimeout(() => onSignedIn(result), reducedMotion() ? 0 : 1100);
    } catch (cause) {
      const { message } = cause as Error;
      if (message === INVITE_NEEDED || message === INVITE_WRONG) return onRefused(message);
      complain(message);
      setBusy(false);
    }
  };
  if (recovering) return <RecoverForm firstName={name} onSignedIn={onSignedIn} onClose={() => setRecovering(false)} />;
  return (
    <form className="return" onSubmit={(e) => void submit(e)} noValidate>
      <Slot label="Tên đăng nhập" mark={NAME_MARK}><input value={name} onChange={(e) => { setName(e.target.value); setError(null); }} autoComplete="username" maxLength={20} placeholder="Tên đăng nhập" autoFocus /></Slot>
      <Slot label="Mật khẩu" mark={LOCK_MARK}><Secret value={password} onChange={(v) => { setPassword(v); setError(null); }} /></Slot>
      {error && <p className="error" role="alert">{error}</p>}
      <div className="deeds"><button className="forge" disabled={busy}>{busy ? "Đang vào…" : "Đăng nhập"}</button></div>
      <button type="button" className="link" onClick={() => setRecovering(true)}>Quên mật khẩu?</button>
    </form>
  );
}

/** Màn đầu: tên game và bảng đá ghi danh treo giữa cảnh hai tướng đỡ đá, hai tướng giao đấu. `returning` là đang ở mặt đăng nhập của bảng. */
export function Muster({ returning, onSignedIn, onCharge, onRefused }: Entry & { returning: boolean }) {
  const waiting = useOpening();
  const [phone] = useState(phoneBlocked);
  return (
    <header className="muster">
      <h1 className="logo"><img src="/web/ten.webp" alt="Kỷ Nguyên Bá Chủ" width={1200} height={902} fetchPriority="high" /></h1>
      <section className="slab">
          {phone ? (
            <div className="notice"><p>{phoneWords()}</p><SendLink /></div>
          ) : (
            <>
              <nav aria-label="Tài khoản">
                <a href="#" aria-current={returning ? undefined : "page"}>Ghi danh</a>
                <a href="#dang-nhap" aria-current={returning ? "page" : undefined}>Đăng nhập</a>
              </nav>
              {returning ? <Return onSignedIn={onSignedIn} onCharge={onCharge} onRefused={onRefused} />
                : waiting ? <div className="notice"><p>Máy chủ mở sau</p><b>{waiting}</b></div>
                : <Enlist onSignedIn={onSignedIn} onCharge={onCharge} onRefused={onRefused} />}
            </>
          )}
      </section>
    </header>
  );
}
