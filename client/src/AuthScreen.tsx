import { useState, type FormEvent, type ReactNode } from "react";
import { FACTION_NAME, LEADERS, LEADER_NAME, LoginBody, ORIGIN, ORIGINS, RegisterBody, type Faction, type Leader, type Origin } from "@game/shared";
import { login, register } from "./net.ts";
import { FactionStage } from "./site/FactionStage.tsx";
import { LEADER_OF } from "./site/lore.ts";

interface Props { mode: "join" | "login"; faction: Faction; onFaction: (faction: Faction) => void; onSignedIn: (token: string) => void }

export function AuthScreen(props: Props) {
  return props.mode === "login" ? <Login onSignedIn={props.onSignedIn} /> : <Join {...props} />;
}

const Home = () => <a className="home" href="#">Triều Rút</a>;

function Field({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) {
  return <label className="field"><span>{label}</span>{children}{hint && <small>{hint}</small>}</label>;
}

/** Gửi biểu mẫu, giữ lỗi và trạng thái đang gửi. */
function useSend(onSignedIn: (token: string) => void) {
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const send = async (work: () => Promise<{ token: string }>) => {
    setError(null);
    setBusy(true);
    try {
      onSignedIn((await work()).token);
    } catch (cause) {
      setError((cause as Error).message);
      setBusy(false);
    }
  };
  return { error, setError, busy, send };
}

function Login({ onSignedIn }: Pick<Props, "onSignedIn">) {
  const [name, setName] = useState("");
  const [password, setPassword] = useState("");
  const { error, setError, busy, send } = useSend(onSignedIn);
  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (!LoginBody.safeParse({ name, password }).success) return setError("Bạn điền tên và mật khẩu nhé.");
    void send(() => login(name, password));
  };
  return (
    <main className="gate">
      <Home />
      <form className="auth-panel" onSubmit={submit} noValidate>
        <h1>Chào bạn trở lại</h1>
        <Field label="Tên trong game"><input value={name} onChange={(e) => setName(e.target.value)} autoComplete="username" maxLength={20} autoFocus /></Field>
        <Field label="Mật khẩu"><input type="password" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="current-password" /></Field>
        {error && <p className="error" role="alert">{error}</p>}
        <button className="primary" disabled={busy}>{busy ? "Đang vào…" : "Đăng nhập"}</button>
        <a href="#tham-gia">Chưa có tài khoản? Tạo mới</a>
      </form>
    </main>
  );
}

function Join({ faction, onFaction, onSignedIn }: Props) {
  const [step, setStep] = useState<"side" | "name">("side");
  const [leader, setLeader] = useState<Leader>(LEADER_OF[faction]);
  const [origin, setOrigin] = useState<Origin>("hai_luom");
  const [name, setName] = useState("");
  const [password, setPassword] = useState("");
  const { error, setError, busy, send } = useSend(onSignedIn);
  const go = (next: typeof step) => { setError(null); setStep(next); scrollTo(0, 0); };

  if (step === "side") {
    return (
      <main className="join">
        <Home />
        <FactionStage title={<h1>Bạn đứng về phe nào?</h1>} faction={faction} leader={leader} onPick={(id) => { onFaction(id); setLeader(LEADER_OF[id]); }}>
          <fieldset className="leads">
            <legend>Người dẫn đầu: <b>{LEADER_NAME[leader]}</b></legend>
            {LEADERS.map((id) => (
              <label key={id}>
                <input type="radio" name="leader" checked={leader === id} onChange={() => setLeader(id)} aria-label={LEADER_NAME[id]} />
                <img src={`/tuong/${id}.webp`} alt="" width={512} height={512} />
              </label>
            ))}
          </fieldset>
          <button className="primary" onClick={() => go("name")}>Theo {FACTION_NAME[faction]}</button>
          <a href="#dang-nhap">Đã có tài khoản? Đăng nhập</a>
        </FactionStage>
      </main>
    );
  }

  const submit = (event: FormEvent) => {
    event.preventDefault();
    const checked = RegisterBody.safeParse({ name, password, faction, origin, leader });
    if (!checked.success) return setError(checked.error.issues[0]!.message);
    void send(() => register(name, password, { faction, origin, leader }));
  };
  return (
    <main className={`join naming stage ${faction}`}>
      <Home />
      <div className="stage-art"><img src={`/tuong_toan_than/${leader}.webp`} alt="" width={720} height={953} /></div>
      <form className="auth-panel" onSubmit={submit} noValidate>
        <h1>Người của {FACTION_NAME[faction]}, bạn tên gì?</h1>
        <Field label="Tên trong game" hint="3 đến 20 ký tự, dùng được dấu và khoảng trắng.">
          <input value={name} onChange={(e) => setName(e.target.value)} autoComplete="username" maxLength={20} autoFocus />
        </Field>
        <Field label="Mật khẩu" hint="Ít nhất 8 ký tự.">
          <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="new-password" />
        </Field>
        <fieldset className="origins">
          <legend>Trước đây bạn làm gì?</legend>
          {ORIGINS.map((id) => (
            <label key={id}>
              <input type="radio" name="origin" checked={origin === id} onChange={() => setOrigin(id)} />
              <span><b>{ORIGIN[id].name}</b>{ORIGIN[id].perk}</span>
            </label>
          ))}
        </fieldset>
        {error && <p className="error" role="alert">{error}</p>}
        <button className="primary" disabled={busy}>{busy ? "Đang dựng trại…" : "Vào game"}</button>
        <button type="button" className="link" onClick={() => go("side")}>Đổi phe</button>
      </form>
    </main>
  );
}
