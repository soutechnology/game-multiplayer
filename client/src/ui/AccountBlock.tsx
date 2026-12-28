import { useState, type FormEvent } from "react";
import { PasswordBody, RENAME, RenameBody, showCode } from "@game/shared";
import type { GameClient } from "../net.ts";

type Open = "name" | "password" | "recovery" | null;

/** Phần tài khoản trong Cài đặt: đổi tên, mã khôi phục và đổi mật khẩu. */
export function AccountBlock({ client, name, recoverable }: { client: GameClient; name: string; recoverable: boolean }) {
  const [open, setOpen] = useState<Open>(null);
  const [done, setDone] = useState<string | null>(null);
  const [code, setCode] = useState<string | null>(null);

  if (code) return <CodeCard name={name} code={code} onClose={() => setCode(null)} />;
  if (open === "name") return <RenameForm client={client} name={name} onBack={() => setOpen(null)} onDone={(next) => { setOpen(null); setDone(`Đã đổi tên thành ${next}. Từ giờ bạn đăng nhập bằng tên này.`); }} />;
  if (open === "password") return <PasswordForm client={client} onBack={() => setOpen(null)} onDone={() => { setOpen(null); setDone("Đã đổi mật khẩu. Các máy khác đã bị đăng xuất."); }} />;
  if (open === "recovery") return <RecoveryForm client={client} again={recoverable} onBack={() => setOpen(null)} onCode={(next) => { setOpen(null); setCode(next); }} />;
  return (
    <>
      {recoverable
        ? <p className="muted">Đã có mã khôi phục. Quên mật khẩu thì dùng mã này để lấy lại trại.</p>
        : <p className="warn">Bạn chưa có mã khôi phục. Quên mật khẩu mà không có mã thì rất khó lấy lại trại.</p>}
      {done && <p role="status">{done}</p>}
      <div className="row">
        <button className={recoverable ? "" : "primary"} onClick={() => { setDone(null); setOpen("recovery"); }}>{recoverable ? "Lấy mã mới" : "Lấy mã khôi phục"}</button>
        <button onClick={() => { setDone(null); setOpen("name"); }}>Đổi tên</button>
        <button onClick={() => { setDone(null); setOpen("password"); }}>Đổi mật khẩu</button>
      </div>
    </>
  );
}

/** Gửi biểu mẫu: khóa nút lúc chờ, có lỗi thì hiện. */
function useSend(send: () => Promise<void>) {
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (busy) return;
    setError(null);
    setBusy(true);
    await send().catch((cause: Error) => { setError(cause.message); setBusy(false); });
  };
  return { error: error && <p className="warn" role="alert">{error}</p>, busy, submit };
}

function PasswordForm({ client, onBack, onDone }: { client: GameClient; onBack: () => void; onDone: () => void }) {
  const [old, setOld] = useState("");
  const [password, setPassword] = useState("");
  const { error, busy, submit } = useSend(async () => {
    const checked = PasswordBody.safeParse({ old, password });
    if (!checked.success) throw new Error(checked.error.issues[0]!.message);
    await client.changePassword(old, password);
    onDone();
  });
  return (
    <form className="block" onSubmit={submit} noValidate>
      <label className="field">Mật khẩu hiện tại<input type="password" value={old} onChange={(e) => setOld(e.target.value)} autoComplete="current-password" autoFocus /></label>
      <label className="field">Mật khẩu mới<input type="password" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="new-password" /></label>
      <p className="muted">Đổi xong thì mọi máy khác đang đăng nhập sẽ bị đăng xuất.</p>
      {error}
      <div className="row"><button className="primary" disabled={busy}>Đổi mật khẩu</button><button type="button" onClick={onBack}>Quay lại</button></div>
    </form>
  );
}

function RenameForm({ client, name, onBack, onDone }: { client: GameClient; name: string; onBack: () => void; onDone: (name: string) => void }) {
  const [next, setNext] = useState(name);
  const [password, setPassword] = useState("");
  const { error, busy, submit } = useSend(async () => {
    const checked = RenameBody.safeParse({ name: next, password });
    if (!checked.success) throw new Error(checked.error.issues[0]!.message);
    await client.rename(checked.data.name, password);
    onDone(checked.data.name);
  });
  return (
    <form className="block" onSubmit={submit} noValidate>
      <label className="field">Tên mới<input value={next} onChange={(e) => setNext(e.target.value)} autoComplete="username" maxLength={20} autoFocus /></label>
      <label className="field">Mật khẩu hiện tại<input type="password" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="current-password" /></label>
      <p className="muted">Tên mới cũng là tên đăng nhập. Đổi miễn phí, mỗi {RENAME.days} ngày một lần.</p>
      {error}
      <div className="row"><button className="primary" disabled={busy}>Đổi tên</button><button type="button" onClick={onBack}>Quay lại</button></div>
    </form>
  );
}

function RecoveryForm({ client, again, onBack, onCode }: { client: GameClient; again: boolean; onBack: () => void; onCode: (code: string) => void }) {
  const [password, setPassword] = useState("");
  const { error, busy, submit } = useSend(async () => {
    if (!password) throw new Error("Bạn điền mật khẩu hiện tại nhé.");
    onCode(await client.renewRecovery(password));
  });
  return (
    <form className="block" onSubmit={submit} noValidate>
      <label className="field">Nhập mật khẩu để lấy mã<input type="password" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="current-password" autoFocus /></label>
      {again && <p className="muted">Lấy mã mới thì mã cũ hết dùng được.</p>}
      {error}
      <div className="row"><button className="primary" disabled={busy}>Hiện mã</button><button type="button" onClick={onBack}>Quay lại</button></div>
    </form>
  );
}

function CodeCard({ name, code, onClose }: { name: string; code: string; onClose: () => void }) {
  const [copied, setCopied] = useState(false);
  const shown = showCode(code);
  return (
    <div className="block">
      <p>Mã khôi phục của <b>{name}</b>:</p>
      <output className="recovery-code">{shown}</output>
      <p className="warn">Mã chỉ hiện một lần này. Chụp màn hình hoặc chép ra giấy, và đừng đưa cho ai.</p>
      <div className="row">
        {/* Trình duyệt chỉ cho chép khi mở qua HTTPS. */}
        {navigator.clipboard && <button onClick={() => void navigator.clipboard.writeText(`Kỷ Nguyên Bá Chủ, ${name}: ${shown}`).then(() => setCopied(true), () => {})}>{copied ? "Đã chép" : "Chép mã"}</button>}
        <button className="primary" onClick={onClose}>Tôi đã lưu mã</button>
      </div>
    </div>
  );
}
