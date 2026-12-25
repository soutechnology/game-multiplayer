import { useState, type FormEvent } from "react";
import { FACTIONS, FACTION_NAME, LoginBody, RegisterBody, type Faction } from "@game/shared";
import { login, register } from "./net.ts";

export function AuthScreen({ onSignedIn }: { onSignedIn: (token: string) => void }) {
  const [mode, setMode] = useState<"register" | "login">("register");
  const [name, setName] = useState("");
  const [password, setPassword] = useState("");
  const [faction, setFaction] = useState<Faction>("lam_uoc");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const isNew = mode === "register";

  async function submit(event: FormEvent) {
    event.preventDefault();
    const checked = isNew ? RegisterBody.safeParse({ name, password, faction }) : LoginBody.safeParse({ name, password });
    if (!checked.success) return setError(isNew ? checked.error.issues[0]!.message : "Bạn điền tên và mật khẩu nhé.");
    setBusy(true);
    setError(null);
    try {
      const { token } = isNew ? await register(name, password, faction) : await login(name, password);
      onSignedIn(token);
    } catch (cause) {
      setError((cause as Error).message);
      setBusy(false);
    }
  }

  return (
    <main className="auth">
      <form className="auth-panel" onSubmit={submit} noValidate>
        <h1>Triều Rút</h1>
        <p className="auth-lead">Nước đang rút khỏi lục địa Thương Nguyên. Dựng trại, cử trinh sát vào mây và tìm vùng đất mới.</p>
        <label>
          Tên trong game
          <input value={name} onChange={(e) => setName(e.target.value)} autoComplete="username" maxLength={20} />
        </label>
        <label>
          Mật khẩu
          <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete={isNew ? "new-password" : "current-password"} />
        </label>
        {isNew && (
          <fieldset>
            <legend>Phe</legend>
            <div className="factions">
              {FACTIONS.map((id) => (
                <label key={id} className={`faction ${id}`}>
                  <input type="radio" name="faction" checked={faction === id} onChange={() => setFaction(id)} />
                  <span>{FACTION_NAME[id]}</span>
                </label>
              ))}
            </div>
          </fieldset>
        )}
        {error && <p className="error" role="alert">{error}</p>}
        <button className="primary" disabled={busy}>{isNew ? "Tạo tài khoản và vào game" : "Đăng nhập"}</button>
        <button type="button" className="link" onClick={() => { setMode(isNew ? "login" : "register"); setError(null); }}>
          {isNew ? "Đã có tài khoản? Đăng nhập" : "Chưa có tài khoản? Tạo mới"}
        </button>
      </form>
    </main>
  );
}
