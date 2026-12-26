import { useState, type FormEvent, type ReactNode } from "react";
import { LoginBody } from "@game/shared";
import { audio } from "./fx/audio.ts";
import { login } from "./net.ts";
import { Eye } from "./site/Arrival.tsx";
import { reducedMotion } from "./site/gl.ts";
import { RecoverForm } from "./ui/RecoverForm.tsx";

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

/** Đăng nhập, đặt cạnh Mã Phi Vân trên bãi quân. `onType` báo mỗi lần gõ, `onThrough` báo lúc máy chủ đã nhận. */
export function Login({ onSignedIn, onType, onThrough }: { onSignedIn: (token: string) => void; onType: () => void; onThrough: () => void }) {
  const [name, setName] = useState("");
  const [password, setPassword] = useState("");
  const [shown, setShown] = useState(false);
  const [recovering, setRecovering] = useState(false);
  const [through, setThrough] = useState(false);
  const { error, setError, busy, send } = useSend(onSignedIn, () => { setThrough(true); onThrough(); audio.play("trieu"); return wait(1100); });
  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (!LoginBody.safeParse({ name, password }).success) return setError("Bạn điền tên và mật khẩu nhé.");
    void send(() => login(name, password));
  };
  return (
    <main className={`gate ${through ? "through" : ""}`}>
      <div>
        <a className="logo" href="#"><img src="/web/ten.webp" alt="Kỷ Nguyên Bá Chủ, về trang đầu" width={1200} height={902} /></a>
        {recovering ? <RecoverForm firstName={name} onSignedIn={onSignedIn} onClose={() => setRecovering(false)} /> : (
          <form className={`auth-panel ${error ? "wrong" : ""}`} onSubmit={submit} noValidate>
            <h1>Chào bạn trở lại</h1>
            <Field label="Tên trong game"><input value={name} onChange={(e) => { setName(e.target.value); setError(null); onType(); }} autoComplete="username" maxLength={20} autoFocus /></Field>
            <Field label="Mật khẩu"><input type={shown ? "text" : "password"} value={password} onChange={(e) => { setPassword(e.target.value); setError(null); onType(); }} autoComplete="current-password" /><Eye shown={shown} onFlip={() => setShown(!shown)} /></Field>
            <button className="primary" disabled={busy}>{busy ? "Đang vào…" : "Đăng nhập"}</button>
            {error && <p className="error" role="alert">{error}</p>}
            <p className="ways">
              <button type="button" className="link" onClick={() => { setRecovering(true); setError(null); }}>Quên mật khẩu?</button>
              <a href="#">Chưa có tài khoản? Tạo mới</a>
            </p>
          </form>
        )}
      </div>
    </main>
  );
}
