import { useState, type FormEvent } from "react";
import { FACTIONS, FACTION_NAME, HOME_LAND, LEADERS, LEADER_NAME, LoginBody, ORIGIN, ORIGINS, RESOURCE_NAME, RegisterBody, type Faction, type Leader, type Origin } from "@game/shared";
import { login, register } from "./net.ts";
import { RecoverForm } from "./ui/RecoverForm.tsx";

const LORE: Record<Faction, string> = {
  lam_uoc: "Đất tự lành nếu người biết chờ.",
  thach_tran: "Cái gì xây được thì giữ được.",
  hai_dang: "Ai cũng cần một ngọn đèn để về.",
  ky_nguyen: "Đứng yên là chết.",
  sa_lu: "Quá khứ nằm dưới cát, đào lên là thấy.",
};
const LEADER_OF: Record<Faction, Leader> = { lam_uoc: "kieu_thanh_moc", thach_tran: "do_thach_kien", hai_dang: "le_hai_trieu", ky_nguyen: "ma_phi_van", sa_lu: "sa_nhuoc_lan" };

export function AuthScreen({ onSignedIn }: { onSignedIn: (token: string) => void }) {
  const [mode, setMode] = useState<"register" | "character" | "login" | "recover">("register");
  const [name, setName] = useState("");
  const [password, setPassword] = useState("");
  const [faction, setFaction] = useState<Faction>("lam_uoc");
  const [origin, setOrigin] = useState<Origin>("hai_luom");
  const [leader, setLeader] = useState<Leader>("kieu_thanh_moc");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(event: FormEvent) {
    event.preventDefault();
    setError(null);
    if (mode === "login" ? !LoginBody.safeParse({ name, password }).success : false) return setError("Bạn điền tên và mật khẩu nhé.");
    if (mode !== "login") {
      const checked = RegisterBody.safeParse({ name, password, faction, origin, leader });
      if (!checked.success) return setError(checked.error.issues[0]!.message);
      if (mode === "register") return setMode("character");
    }
    setBusy(true);
    try {
      const { token } = mode === "login" ? await login(name, password) : await register(name, password, { faction, origin, leader });
      onSignedIn(token);
    } catch (cause) {
      setError((cause as Error).message);
      setBusy(false);
    }
  }

  const alert = error && <p className="error" role="alert">{error}</p>;
  if (mode === "character") {
    const land = HOME_LAND[faction];
    return (
      <main className="auth">
        <form className="auth-panel character" onSubmit={submit} noValidate>
          <header className="hero">
            <img src={`/tuong/${leader}.webp`} alt="" />
            <div><h1>Tạo nhân vật</h1><p><b>{LEADER_NAME[leader]}</b> dẫn đầu, phe {FACTION_NAME[faction]}</p></div>
          </header>
          <fieldset>
            <legend>Phe của bạn</legend>
            <div className="factions">
              {FACTIONS.map((id) => (
                <label key={id} className={`faction ${id}`}>
                  <input type="radio" name="faction" checked={faction === id} onChange={() => { setFaction(id); setLeader(LEADER_OF[id]); }} />
                  <span>{FACTION_NAME[id]}</span>
                </label>
              ))}
            </div>
            <p className="faction-note">
              <em>“{LORE[faction]}”</em> Trại dựng ở {land.name}: {RESOURCE_NAME[land.strong].toLowerCase()} +30%, {RESOURCE_NAME[land.weak].toLowerCase()} -20%.
            </p>
          </fieldset>
          <fieldset>
            <legend>Người dẫn đầu</legend>
            <div className="leaders">
              {LEADERS.map((id) => (
                <label key={id}>
                  <input type="radio" name="leader" checked={leader === id} onChange={() => setLeader(id)} />
                  <img src={`/tuong/${id}.webp`} alt="" /><span>{LEADER_NAME[id]}</span>
                </label>
              ))}
            </div>
          </fieldset>
          <fieldset>
            <legend>Xuất thân</legend>
            <div className="origins">
              {ORIGINS.map((id) => (
                <label key={id}>
                  <input type="radio" name="origin" checked={origin === id} onChange={() => setOrigin(id)} />
                  <span><b>{ORIGIN[id].name}</b>{ORIGIN[id].perk}</span>
                </label>
              ))}
            </div>
          </fieldset>
          {alert}
          <button className="primary" disabled={busy}>Vào game</button>
          <button type="button" className="link" onClick={() => { setMode("register"); setError(null); }}>Quay lại</button>
        </form>
      </main>
    );
  }

  if (mode === "recover") return <main className="auth"><div className="title"><h1>Kỷ Nguyên Bá Chủ</h1></div><RecoverForm firstName={name} onSignedIn={onSignedIn} onClose={() => setMode("login")} /></main>;

  const isNew = mode === "register";
  return (
    <main className="auth">
      <div className="title">
        <h1>Kỷ Nguyên Bá Chủ</h1>
        <p>Nước đang rút khỏi lục địa Thương Nguyên. Dựng trại, săn bắt hái lượm và tìm vùng đất mới.</p>
      </div>
      <form className="auth-panel" onSubmit={submit} noValidate>
        <h2>{isNew ? "Tạo tài khoản" : "Chào bạn trở lại"}</h2>
        <label>
          Tên trong game
          <input value={name} onChange={(e) => setName(e.target.value)} autoComplete="username" maxLength={20} />
        </label>
        <label>
          Mật khẩu
          <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete={isNew ? "new-password" : "current-password"} />
        </label>
        {alert}
        {!isNew && <button type="button" className="link" onClick={() => { setMode("recover"); setError(null); }}>Quên mật khẩu?</button>}
        <button className="primary" disabled={busy}>{isNew ? "Tiếp tục tạo nhân vật" : "Đăng nhập"}</button>
        <button type="button" className="link" onClick={() => { setMode(isNew ? "login" : "register"); setError(null); }}>
          {isNew ? "Đã có tài khoản? Đăng nhập" : "Chưa có tài khoản? Tạo mới"}
        </button>
      </form>
    </main>
  );
}
