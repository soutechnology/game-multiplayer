import { useEffect, useRef, useState, type CSSProperties, type FormEvent, type ReactNode } from "react";
import { FACTION_NAME, HOME_LAND, LAND_BONUS, LEADER_NAME, LoginBody, ORIGIN, ORIGINS, RESOURCE_NAME, RegisterBody, type Faction, type Origin } from "@game/shared";
import { audio } from "../fx/audio.ts";
import { login, register } from "../net.ts";
import { phoneBlocked } from "../screen.ts";
import { iconSrc } from "../ui/common.tsx";
import { RecoverForm } from "../ui/RecoverForm.tsx";
import { reducedMotion } from "./gl.ts";
import { LEADER_OF, LINE_UP } from "./lore.ts";

const ORIGIN_ICON: Record<Origin, string> = { hai_luom: "nghe_hai_luom", don_go: "go", ghe_da: "da", dung_leu: "xay_dung", thay_la: "benh", do_duong: "nghe_do_duong" };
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
  return <button className="forge" onClick={() => void send()}>{done ? "Đã chép địa chỉ" : "Gửi link sang máy tính"}</button>;
}

const NAME_MARK = <path d="M12 12a4.2 4.2 0 1 0 0-8.4 4.2 4.2 0 0 0 0 8.4Zm-8 8.4c.6-4 3.8-6 8-6s7.4 2 8 6" />;
const LOCK_MARK = <path d="M6 10.5h12v9.6H6zM8.4 10.5V7.4a3.6 3.6 0 0 1 7.2 0v3.1M12 14v3" />;

function Slot({ label, mark, note, state, children }: { label: string; mark: ReactNode; note?: ReactNode; state?: "good" | "bad" | ""; children: ReactNode }) {
  return (
    <label className={`slot ${state ?? ""}`}>
      <span className="slot-top"><b>{label}</b>{note && <small>{note}</small>}</span>
      <span className="slot-box"><svg viewBox="0 0 24 24" aria-hidden="true">{mark}</svg>{children}</span>
    </label>
  );
}

function Secret({ value, onChange, fresh }: { value: string; onChange: (value: string) => void; fresh?: boolean }) {
  const [shown, setShown] = useState(false);
  return (
    <>
      <input type={shown ? "text" : "password"} value={value} onChange={(e) => onChange(e.target.value)} autoComplete={fresh ? "new-password" : "current-password"} placeholder={fresh ? "Ít nhất 8 ký tự" : "Mật khẩu của bạn"} />
      <button type="button" className="eye" aria-pressed={shown} aria-label="Hiện mật khẩu" onClick={() => setShown(!shown)}>
        <svg viewBox="0 0 24 24"><path d="M2 12s4-6.5 10-6.5S22 12 22 12s-4 6.5-10 6.5S2 12 2 12Z" /><circle cx="12" cy="12" r="3" />{!shown && <path d="M4 4l16 16" />}</svg>
      </button>
    </>
  );
}

const percent = (n: number) => `${n > 0 ? "+" : ""}${n * 100}%`;

/** Ghi danh hai bước trên cùng một bảng: tên, mật khẩu, phe; rồi nghề cũ. */
function Enlist({ faction, onFaction, onSignedIn, onCharge }: { faction: Faction; onFaction: (faction: Faction) => void; onSignedIn: (token: string) => void; onCharge: () => void }) {
  const [name, setName] = useState("");
  const [password, setPassword] = useState("");
  const [origin, setOrigin] = useState<Origin>("hai_luom");
  const [second, setSecond] = useState(false);
  const [error, setError] = useState<{ text: string; about?: "name" | "password" } | null>(null);
  const [busy, setBusy] = useState(false);
  const form = useRef<HTMLFormElement>(null);
  const nameCheck = RegisterBody.shape.name.safeParse(name);
  const passwordCheck = RegisterBody.shape.password.safeParse(password);
  const strength = passwordCheck.success ? STRENGTH.filter((n) => password.length >= n).length : 0;
  const land = HOME_LAND[faction];
  const leader = LEADER_OF[faction];
  const complain = (text: string, about?: "name" | "password") => {
    setError({ text, about });
    audio.play("loi");
    if (about) form.current?.querySelectorAll("input")[about === "name" ? 0 : 1]?.focus();
  };
  const next = () => {
    if (!nameCheck.success) return complain(name ? nameCheck.error.issues[0]!.message : "Bạn đặt tên trong game nhé.", "name");
    if (!passwordCheck.success) return complain(password ? passwordCheck.error.issues[0]!.message : "Bạn đặt mật khẩu nhé.", "password");
    setError(null);
    setSecond(true);
    audio.play("len_duong");
  };
  const enter = async () => {
    setError(null);
    setBusy(true);
    try {
      const { token } = await register(name, password, { faction, origin, leader });
      audio.play("trieu");
      onCharge();
      setTimeout(() => onSignedIn(token), reducedMotion() ? 0 : 1300);
    } catch (cause) {
      complain((cause as Error).message);
      setBusy(false);
    }
  };
  const submit = (event: FormEvent) => { event.preventDefault(); if (second) void enter(); else next(); };
  return (
    <form ref={form} className="enlist" onSubmit={submit} noValidate>
      {!second ? (
        <>
          <Slot label="Tên trong game" mark={NAME_MARK} note={`${[...name].length}/20`} state={error?.about === "name" ? "bad" : nameCheck.success ? "good" : ""}>
            <input id="ten-moi" value={name} onChange={(e) => { setName(e.target.value); setError(null); }} autoComplete="username" maxLength={20} placeholder="Dùng được dấu và khoảng trắng" />
          </Slot>
          <Slot label="Mật khẩu" mark={LOCK_MARK} note={<>{STRENGTH_WORD[strength]}<i className="notches">{STRENGTH.map((n, i) => <i key={n} className={i < strength ? "lit" : ""} />)}</i></>} state={error?.about === "password" ? "bad" : passwordCheck.success ? "good" : ""}>
            <Secret fresh value={password} onChange={(v) => { setPassword(v); setError(null); }} />
          </Slot>
          <fieldset className="crests">
            <legend>Phe của bạn</legend>
            <div>
              {LINE_UP.map((id) => (
                <label key={id} className={id}>
                  <input type="radio" name="faction" checked={id === faction} onChange={() => { onFaction(id); audio.play("mo"); navigator.vibrate?.(20); }} />
                  <img src={`/web/huy_hieu_${id}.webp`} alt={FACTION_NAME[id]} width={320} height={320} />
                </label>
              ))}
            </div>
            <p key={faction} aria-live="polite">
              <b>{FACTION_NAME[faction]}</b><span>Thủ lĩnh {LEADER_NAME[leader]}</span>
              <small>{RESOURCE_NAME[land.strong]} <em className="up">{percent(LAND_BONUS.strong)}</em>, {RESOURCE_NAME[land.weak].toLowerCase()} <em className="down">{percent(LAND_BONUS.weak)}</em></small>
            </p>
          </fieldset>
        </>
      ) : (
        <fieldset className="trades" disabled={busy}>
          <legend>Trước đây {name.trim()} làm nghề gì?</legend>
          {ORIGINS.map((id, i) => (
            <label key={id} style={{ "--i": i } as CSSProperties}>
              <input type="radio" name="origin" checked={origin === id} onChange={() => { setOrigin(id); audio.play("mo"); }} />
              <span><img src={iconSrc(ORIGIN_ICON[id])} alt="" width={84} height={84} /><b>{ORIGIN[id].name}</b><small>{ORIGIN[id].perk}</small></span>
            </label>
          ))}
        </fieldset>
      )}
      {error && <p className="error" role="alert">{error.text}</p>}
      <div className="deeds">
        {second && <button type="button" className="forge quiet" disabled={busy} onClick={() => { setSecond(false); setError(null); }}>Quay lại</button>}
        <button className="forge" disabled={busy}>{!second ? "Tiếp tục" : busy ? "Đang dựng trại…" : "Vào trận"}</button>
      </div>
    </form>
  );
}

function Return({ onSignedIn, onCharge }: { onSignedIn: (token: string) => void; onCharge: () => void }) {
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
      const { token } = await login(name, password);
      audio.play("trieu");
      onCharge();
      setTimeout(() => onSignedIn(token), reducedMotion() ? 0 : 1100);
    } catch (cause) {
      complain((cause as Error).message);
      setBusy(false);
    }
  };
  if (recovering) return <RecoverForm firstName={name} onSignedIn={onSignedIn} onClose={() => setRecovering(false)} />;
  return (
    <form className="return" onSubmit={(e) => void submit(e)} noValidate>
      <Slot label="Tên trong game" mark={NAME_MARK}><input value={name} onChange={(e) => { setName(e.target.value); setError(null); }} autoComplete="username" maxLength={20} placeholder="Tên bạn đã ghi danh" autoFocus /></Slot>
      <Slot label="Mật khẩu" mark={LOCK_MARK}><Secret value={password} onChange={(v) => { setPassword(v); setError(null); }} /></Slot>
      {error && <p className="error" role="alert">{error}</p>}
      <div className="deeds"><button className="forge" disabled={busy}>{busy ? "Đang vào…" : "Đăng nhập"}</button></div>
      <button type="button" className="link" onClick={() => setRecovering(true)}>Quên mật khẩu?</button>
    </form>
  );
}

/** Màn đầu: tên game và bảng đá ghi danh đứng cạnh đội hình tướng. `returning` là đang ở mặt đăng nhập của bảng. */
export function Muster({ returning, faction, onFaction, onSignedIn, onCharge }: {
  returning: boolean; faction: Faction; onFaction: (faction: Faction) => void; onSignedIn: (token: string) => void; onCharge: () => void;
}) {
  const waiting = useOpening();
  const [phone] = useState(phoneBlocked);
  return (
    <header className="muster">
      <div>
        <h1 className="logo"><img src="/web/ten.webp" alt="Kỷ Nguyên Bá Chủ" width={1200} height={902} fetchPriority="high" /></h1>
        <section className="slab">
          {phone ? (
            <div className="notice"><p>Hiện chơi được trên máy tính. App điện thoại đang được làm.</p><SendLink /></div>
          ) : (
            <>
              <nav aria-label="Tài khoản">
                <a href="#" aria-current={returning ? undefined : "page"}>Ghi danh</a>
                <a href="#dang-nhap" aria-current={returning ? "page" : undefined}>Đăng nhập</a>
              </nav>
              {returning ? <Return onSignedIn={onSignedIn} onCharge={onCharge} />
                : waiting ? <div className="notice"><p>Máy chủ mở sau</p><b>{waiting}</b></div>
                : <Enlist faction={faction} onFaction={onFaction} onSignedIn={onSignedIn} onCharge={onCharge} />}
            </>
          )}
        </section>
      </div>
    </header>
  );
}
