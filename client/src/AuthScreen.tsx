import { useState, type FormEvent, type ReactNode } from "react";
import { FACTION_NAME, LEADERS, LEADER_NAME, LoginBody, ORIGIN, ORIGINS, RegisterBody, type Faction, type Leader, type Origin } from "@game/shared";
import { audio } from "./fx/audio.ts";
import { login, register } from "./net.ts";
import { Air } from "./site/Air.tsx";
import { Creed, Pennants, Scene, useBurst } from "./site/FactionStage.tsx";
import { reducedMotion } from "./site/gl.ts";
import { LEADER_OF } from "./site/lore.ts";
import { Tide } from "./site/Tide.tsx";
import { iconSrc } from "./ui/common.tsx";
import { RecoverForm } from "./ui/RecoverForm.tsx";

interface Props { mode: "join" | "login"; faction: Faction; onFaction: (faction: Faction) => void; onSignedIn: (token: string) => void }

export function AuthScreen(props: Props) {
  return props.mode === "login" ? <Login onSignedIn={props.onSignedIn} /> : <Join {...props} />;
}

const ORIGIN_ICON: Record<Origin, string> = { hai_luom: "nghe_hai_luom", don_go: "go", ghe_da: "da", dung_leu: "xay_dung", thay_la: "benh", do_duong: "nghe_do_duong" };

const Home = () => <a className="home" href="#">Triều Rút</a>;
const wait = (ms: number) => new Promise((done) => setTimeout(done, reducedMotion() ? 0 : ms));

function Field({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) {
  return <label className="field"><span>{label}</span>{children}{hint && <small>{hint}</small>}</label>;
}

/** Gửi biểu mẫu. `farewell` là cảnh diễn ra sau khi máy chủ nhận, trước khi vào game. */
function useSend(onSignedIn: (token: string) => void, farewell: () => Promise<unknown>) {
  const [error, setErrorText] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const setError = (text: string | null) => { setErrorText(text); if (text) audio.play("loi"); };
  const send = async (work: () => Promise<{ token: string }>) => {
    setError(null);
    setBusy(true);
    try {
      const { token } = await work();
      await farewell();
      onSignedIn(token);
    } catch (cause) {
      setError((cause as Error).message);
      setBusy(false);
    }
  };
  return { error, setError, busy, send };
}

/** Nước ngập ngực năm thủ lĩnh, rút dần theo từng ô đã điền và cạn hẳn khi đăng nhập được. */
function Login({ onSignedIn }: Pick<Props, "onSignedIn">) {
  const [name, setName] = useState("");
  const [password, setPassword] = useState("");
  const [recovering, setRecovering] = useState(false);
  const [through, setThrough] = useState(false);
  const { error, setError, busy, send } = useSend(onSignedIn, () => { setThrough(true); audio.play("trieu"); return wait(1300); });
  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (!LoginBody.safeParse({ name, password }).success) return setError("Bạn điền tên và mật khẩu nhé.");
    void send(() => login(name, password));
  };
  const ebb = through ? 1 : error ? 0 : 0.12 + (name.trim() ? 0.3 : 0) + (password ? 0.3 : 0);
  return (
    <main className={`gate ${through ? "through" : ""}`}>
      <Tide ebb={ebb} />
      <Air faction="hai_dang" />
      <Home />
      {recovering ? <RecoverForm firstName={name} onSignedIn={onSignedIn} onClose={() => setRecovering(false)} /> : (
        <form className={`auth-panel ${error ? "wrong" : ""}`} onSubmit={submit} noValidate>
          <h1>Chào bạn trở lại</h1>
          <Field label="Tên trong game"><input value={name} onChange={(e) => { setName(e.target.value); setError(null); }} autoComplete="username" maxLength={20} autoFocus /></Field>
          <Field label="Mật khẩu"><input type="password" value={password} onChange={(e) => { setPassword(e.target.value); setError(null); }} autoComplete="current-password" /></Field>
          <button className="primary" disabled={busy}>{busy ? "Đang vào…" : "Đăng nhập"}</button>
          {error && <p className="error" role="alert">{error}</p>}
          <p className="ways">
            <button type="button" className="link" onClick={() => { setRecovering(true); setError(null); }}>Quên mật khẩu?</button>
            <a href="#tham-gia">Chưa có tài khoản? Tạo mới</a>
          </p>
        </form>
      )}
    </main>
  );
}

function Join({ faction, onFaction, onSignedIn }: Props) {
  const [step, setStep] = useState<"side" | "name">("side");
  const [leader, setLeader] = useState<Leader>(LEADER_OF[faction]);
  const [origin, setOrigin] = useState<Origin>("hai_luom");
  const [name, setName] = useState("");
  const [password, setPassword] = useState("");
  const [through, setThrough] = useState(false);
  const [burst, roar] = useBurst();
  const { error, setError, busy, send } = useSend(onSignedIn, () => { setThrough(true); scrollTo(0, 0); roar(faction); audio.play("nhan_do"); return wait(1200); });
  const go = (next: typeof step) => { setError(null); setStep(next); scrollTo(0, 0); };
  const pick = (id: Faction, who = LEADER_OF[id]) => { onFaction(id); setLeader(who); roar(id); };
  const submit = (event: FormEvent) => {
    event.preventDefault();
    const checked = RegisterBody.safeParse({ name, password, faction, origin, leader });
    if (!checked.success) return setError(checked.error.issues[0]!.message);
    void send(() => register(name, password, { faction, origin, leader }));
  };
  const naming = step === "name";
  return (
    <main className={`join ${through ? "through" : ""}`}>
      <Scene faction={faction} leader={leader} near={naming} burst={burst} className={naming ? "naming" : ""}
        plate={naming && <p className={`plate ${name.trim() ? "named" : ""}`} aria-hidden="true"><span key={name.length}>{name.trim() || "Bạn tên gì?"}</span></p>}>
        <Home />
        {naming ? (
          <form className={`auth-panel ${error ? "wrong" : ""}`} onSubmit={submit} noValidate>
            <h1>Người mới của {FACTION_NAME[faction]}</h1>
            <Field label="Tên trong game" hint="3 đến 20 ký tự, dùng được dấu và khoảng trắng.">
              <input value={name} onChange={(e) => { setName(e.target.value); setError(null); }} autoComplete="username" maxLength={20} autoFocus />
            </Field>
            <Field label="Mật khẩu" hint="Ít nhất 8 ký tự.">
              <input type="password" value={password} onChange={(e) => { setPassword(e.target.value); setError(null); }} autoComplete="new-password" />
            </Field>
            <fieldset className="origins">
              <legend>Trước đây bạn làm gì?</legend>
              {ORIGINS.map((id) => (
                <label key={id}>
                  <input type="radio" name="origin" checked={origin === id} onChange={() => { setOrigin(id); audio.play("mo"); }} />
                  <span><img src={iconSrc(ORIGIN_ICON[id])} alt="" width={84} height={84} /><b>{ORIGIN[id].name}</b><small>{ORIGIN[id].perk}</small></span>
                </label>
              ))}
            </fieldset>
            {error && <p className="error" role="alert">{error}</p>}
            <button className="primary" disabled={busy}>{busy ? "Đang dựng trại…" : "Vào game"}</button>
            <button type="button" className="link" onClick={() => go("side")}>Đổi phe</button>
          </form>
        ) : (
          <>
            <Pennants faction={faction} onPick={pick} />
            <div className="stage-text">
              <h1>Bạn đứng về phe nào?</h1>
              <Creed faction={faction} />
              <fieldset className="leads">
                <legend>Người dẫn đầu: <b>{LEADER_NAME[leader]}</b></legend>
                {LEADERS.map((id) => (
                  <label key={id}>
                    <input type="radio" name="leader" checked={leader === id} onChange={() => pick(faction, id)} aria-label={LEADER_NAME[id]} />
                    <img src={`/tuong/${id}.webp`} alt="" width={512} height={512} />
                  </label>
                ))}
              </fieldset>
              <button className="primary" onClick={() => { go("name"); roar(faction); }}>Theo {FACTION_NAME[faction]}</button>
              <a href="#dang-nhap">Đã có tài khoản? Đăng nhập</a>
            </div>
          </>
        )}
      </Scene>
    </main>
  );
}
