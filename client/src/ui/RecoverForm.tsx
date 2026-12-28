import { useEffect, useState, type FormEvent } from "react";
import { RecoverBody, type AuthResult } from "@game/shared";
import { recover, supportUrl } from "../net.ts";

/** Đặt mật khẩu mới bằng mã khôi phục. Mở từ màn đăng nhập. */
export function RecoverForm({ firstName = "", onSignedIn, onClose }: { firstName?: string; onSignedIn: (result: AuthResult) => void; onClose: () => void }) {
  const [name, setName] = useState(firstName);
  const [code, setCode] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [support, setSupport] = useState<string | null>(null);
  useEffect(() => { void supportUrl().then(setSupport); }, []);

  async function submit(event: FormEvent) {
    event.preventDefault();
    const checked = RecoverBody.safeParse({ name, code, password });
    if (!checked.success) return setError(checked.error.issues[0]!.message);
    setError(null);
    setBusy(true);
    try {
      onSignedIn(await recover(checked.data.name, checked.data.code, password));
    } catch (cause) {
      setError((cause as Error).message);
      setBusy(false);
    }
  }

  return (
    <form className="auth-panel" onSubmit={submit} noValidate>
      <h2>Lấy lại tài khoản</h2>
      <p>Nhập mã khôi phục bạn đã lưu trong Cài đặt của game, rồi đặt mật khẩu mới.</p>
      <label>Tên đăng nhập<input value={name} onChange={(e) => setName(e.target.value)} autoComplete="username" maxLength={20} /></label>
      <label>Mã khôi phục<input value={code} onChange={(e) => setCode(e.target.value)} placeholder="XXXX-XXXX-XXXX-XXXX" autoComplete="off" autoCapitalize="characters" spellCheck={false} maxLength={40} /></label>
      <label>Mật khẩu mới<input type="password" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="new-password" /></label>
      {error && <p className="error" role="alert">{error}</p>}
      <button className="primary" disabled={busy}>Đặt mật khẩu và vào game</button>
      <p className="muted">
        Không còn mã? {support ? <a href={support} target="_blank" rel="noreferrer">Nhắn cho ban quản trị</a> : "Hãy nhắn cho ban quản trị"} kèm biệt danh trong game để được cấp mã mới.
      </p>
      <button type="button" className="link" onClick={onClose}>Quay lại đăng nhập</button>
    </form>
  );
}
