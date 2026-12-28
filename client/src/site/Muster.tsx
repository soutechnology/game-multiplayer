import { useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import { INVITE_NEEDED, INVITE_WRONG, LoginBody, NAME_PLAIN, NAME_RULE, NAME_TAKEN, RegisterBody, type AuthResult } from "@game/shared";
import { audio } from "../fx/audio.ts";
import { login, opening, register } from "../net.ts";
import { phoneBlocked, phoneWords } from "../screen.ts";
import { RecoverForm } from "../ui/RecoverForm.tsx";
import { reducedMotion } from "./gl.ts";

interface Entry { onSignedIn: (result: AuthResult) => void; onCharge: () => void }
/** Mật khẩu dài tới đâu thì thêm một vạch lửa. */
type About = "name" | "password" | "code";
const STRENGTH = [8, 10, 12, 15];
const STRENGTH_WORD = ["", "Đủ dùng", "Khá", "Chắc", "Rất chắc"];

/** waiting: số ngày, giờ, phút còn lại tới giờ mở máy chủ. invite: đang chơi thử kín, ghi danh cần mã mời. */
function useOpening(): { waiting: string | null; invite: boolean } {
  const [opensAt, setOpensAt] = useState<number | null>(null);
  const [invite, setInvite] = useState(false);
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    void opening().then((state) => { if (!state) return; setInvite(state.invite); if (!state.open) setOpensAt(state.opensAt); });
  }, []);
  useEffect(() => {
    if (opensAt === null) return;
    const timer = setInterval(() => setNow(Date.now()), 1_000);
    return () => clearInterval(timer);
  }, [opensAt]);
  if (opensAt === null || opensAt <= now) return { waiting: null, invite };
  const left = Math.floor((opensAt - now) / 1000);
  const [d, h, m, s] = [Math.floor(left / 86400), Math.floor(left / 3600) % 24, Math.floor(left / 60) % 60, left % 60];
  return { waiting: `${d ? `${d} ngày ` : ""}${h} giờ ${m} phút ${s} giây`, invite };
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

/** Mã trong đường dẫn ?moi=MÃ thì điền sẵn. */
const linkCode = () => new URLSearchParams(location.search).get("moi")?.slice(0, 40) ?? "";
const isInviteRefusal = (message: string) => message === INVITE_NEEDED || message === INVITE_WRONG;

function TokenSlot({ value, onChange, bad, placeholder }: { value: string; onChange: (value: string) => void; bad: boolean; placeholder: string }) {
  return (
    <label className={`slot code ${bad ? "bad" : ""}`}>
      <b>Mã mời</b><img className="token" src="/web/moi_the.webp" alt="" />
      <input name="code" value={value} onChange={(e) => onChange(e.target.value.toUpperCase())} autoComplete="off" autoCapitalize="characters" spellCheck={false} maxLength={40} placeholder={placeholder} />
    </label>
  );
}

function Gate() {
  return <figure className="gate"><img src="/web/moi_cong.webp" alt="Người gác cổng chìa tay đòi thẻ mời" width={600} height={347} /><figcaption>Chơi thử kín</figcaption></figure>;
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

function Secret({ value, onChange, fresh, name }: { value: string; onChange: (value: string) => void; fresh?: boolean; name?: string }) {
  const [shown, setShown] = useState(false);
  return (
    <>
      <input type={shown ? "text" : "password"} name={name} value={value} onChange={(e) => onChange(e.target.value)} autoComplete={fresh ? "new-password" : "current-password"} placeholder={fresh ? "Mật khẩu 8+ ký tự" : "Mật khẩu"} />
      <button type="button" className="eye" aria-pressed={shown} aria-label="Hiện mật khẩu" onClick={() => setShown(!shown)}>
        <svg viewBox="0 0 24 24"><path d="M2 12s4-6.5 10-6.5S22 12 22 12s-4 6.5-10 6.5S2 12 2 12Z" /><circle cx="12" cy="12" r="3" />{!shown && <path d="M4 4l16 16" />}</svg>
      </button>
    </>
  );
}

/** Ghi danh chỉ cần tên và mật khẩu. Tạo xong tài khoản thì sang trang chọn phe. */
function Enlist({ onSignedIn, onCharge, invite }: Entry & { invite: boolean }) {
  const [name, setName] = useState("");
  const [password, setPassword] = useState("");
  const [code, setCode] = useState(linkCode);
  /** Công tắc vừa bật sau khi trang đã tải thì máy chủ báo, lúc đó mới hiện ô nhập. */
  const [asked, setAsked] = useState(false);
  const gated = invite || asked;
  const [error, setError] = useState<{ text: string; about?: About } | null>(null);
  const [busy, setBusy] = useState(false);
  const form = useRef<HTMLFormElement>(null);
  const nameCheck = RegisterBody.shape.name.safeParse(name);
  const passwordCheck = RegisterBody.shape.password.safeParse(password);
  // Báo ngay khi vừa gõ dấu hay ký tự lạ. Không tự xóa chữ, vì bộ gõ tiếng Việt đang ghép dấu sẽ bị loạn.
  const odd = !NAME_PLAIN.test(name.trim());
  const shownError = error?.text ?? (odd ? NAME_RULE : "");
  const strength = passwordCheck.success ? STRENGTH.filter((n) => password.length >= n).length : 0;
  const complain = (text: string, about?: About) => {
    setError({ text, about });
    audio.play("loi");
    if (about) form.current?.querySelector<HTMLInputElement>(`input[name="${about}"]`)?.focus();
  };
  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (!nameCheck.success) return complain(name ? nameCheck.error.issues[0]!.message : "Bạn đặt tên đăng nhập nhé.", "name");
    if (!passwordCheck.success) return complain(password ? passwordCheck.error.issues[0]!.message : "Bạn đặt mật khẩu nhé.", "password");
    if (gated && !code.trim()) return complain(INVITE_NEEDED, "code");
    setError(null);
    setBusy(true);
    try {
      const result = await register(name, password, gated ? code : undefined);
      audio.play("trieu");
      onCharge();
      setTimeout(() => onSignedIn(result), reducedMotion() ? 0 : 1300);
    } catch (cause) {
      const { message } = cause as Error;
      const refused = isInviteRefusal(message);
      if (refused) setAsked(true);
      complain(message, message === NAME_TAKEN ? "name" : refused ? "code" : undefined);
      setBusy(false);
    }
  };
  return (
    <form ref={form} className="enlist" onSubmit={(e) => void submit(e)} noValidate>
      {gated && <Gate />}
      <Slot label="Tên đăng nhập" mark={NAME_MARK} note={name && `${[...name].length}/20`} state={odd || error?.about === "name" ? "bad" : nameCheck.success ? "good" : ""}>
        <input id="ten-moi" name="name" value={name} onChange={(e) => { setName(e.target.value); setError(null); }} autoComplete="username" maxLength={20} placeholder="Tên đăng nhập" />
      </Slot>
      <Slot label="Mật khẩu" mark={LOCK_MARK} note={password && <i className="notches" title={STRENGTH_WORD[strength]}>{STRENGTH.map((n, i) => <i key={n} className={i < strength ? "lit" : ""} />)}</i>} state={error?.about === "password" ? "bad" : passwordCheck.success ? "good" : ""}>
        <Secret fresh name="password" value={password} onChange={(v) => { setPassword(v); setError(null); }} />
      </Slot>
      {gated && <TokenSlot value={code} onChange={(v) => { setCode(v); setError(null); }} bad={error?.about === "code"} placeholder="Mã mời" />}
      {shownError && <p className="error" role="alert">{shownError}</p>}
      <div className="deeds"><button className="forge" disabled={busy}>{busy ? "Đang ghi tên…" : "Ghi danh"}</button></div>
    </form>
  );
}

function Return({ onSignedIn, onCharge, invite }: Entry & { invite: boolean }) {
  const [name, setName] = useState("");
  const [password, setPassword] = useState("");
  const [code, setCode] = useState(linkCode);
  const [asked, setAsked] = useState(false);
  const gated = invite || asked;
  const form = useRef<HTMLFormElement>(null);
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
      const result = await login(name, password, gated && code.trim() ? code : undefined);
      audio.play("trieu");
      onCharge();
      setTimeout(() => onSignedIn(result), reducedMotion() ? 0 : 1100);
    } catch (cause) {
      const { message } = cause as Error;
      complain(message);
      setBusy(false);
      if (isInviteRefusal(message)) {
        setAsked(true);
        // Ô mã vừa hiện thì đợi vẽ xong mới đưa con trỏ tới.
        requestAnimationFrame(() => form.current?.querySelector<HTMLInputElement>('input[name="code"]')?.focus());
      }
    }
  };
  if (recovering) return <RecoverForm firstName={name} onSignedIn={onSignedIn} onClose={() => setRecovering(false)} />;
  return (
    <form ref={form} className="return" onSubmit={(e) => void submit(e)} noValidate>
      {gated && <Gate />}
      <Slot label="Tên đăng nhập" mark={NAME_MARK}><input value={name} onChange={(e) => { setName(e.target.value); setError(null); }} autoComplete="username" maxLength={20} placeholder="Tên đăng nhập" autoFocus /></Slot>
      <Slot label="Mật khẩu" mark={LOCK_MARK}><Secret value={password} onChange={(v) => { setPassword(v); setError(null); }} /></Slot>
      {/* Tài khoản đã nhập mã một lần thì lần sau để trống. */}
      {gated && <TokenSlot value={code} onChange={(v) => { setCode(v); setError(null); }} bad={error !== null && isInviteRefusal(error)} placeholder="Mã mời (lần đầu)" />}
      {error && <p className="error" role="alert">{error}</p>}
      <div className="deeds"><button className="forge" disabled={busy}>{busy ? "Đang vào…" : "Đăng nhập"}</button></div>
      <button type="button" className="link" onClick={() => setRecovering(true)}>Quên mật khẩu?</button>
    </form>
  );
}

/** Màn đầu: tên game và bảng đá ghi danh treo giữa cảnh hai tướng đỡ đá, hai tướng giao đấu. `returning` là đang ở mặt đăng nhập của bảng. */
export function Muster({ returning, onSignedIn, onCharge }: Entry & { returning: boolean }) {
  const { waiting, invite } = useOpening();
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
              {returning ? <Return onSignedIn={onSignedIn} onCharge={onCharge} invite={invite} />
                : waiting ? <div className="notice"><p>Máy chủ mở sau</p><b>{waiting}</b></div>
                : <Enlist onSignedIn={onSignedIn} onCharge={onCharge} invite={invite} />}
            </>
          )}
      </section>
    </header>
  );
}
