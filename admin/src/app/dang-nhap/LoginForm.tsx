"use client";

import { useActionState } from "react";
import { login } from "../../lib/actions.ts";

export function LoginForm() {
  const [error, submit, pending] = useActionState(login, null);
  return (
    <form action={submit} className="card">
      <h1>Quản trị Kỷ Nguyên Bá Chủ</h1>
      <label>Tên quản trị viên<input name="name" autoComplete="username" autoCapitalize="none" required maxLength={40} autoFocus /></label>
      <label>Mật khẩu<input name="password" type="password" autoComplete="current-password" required maxLength={200} /></label>
      <label>Mã 6 số trong ứng dụng xác thực<input name="code" className="code" inputMode="numeric" autoComplete="one-time-code" required pattern="[0-9 ]{6,7}" maxLength={7} /></label>
      {error && <p className="error" role="alert">{error}</p>}
      <button className="primary" disabled={pending}>{pending ? "Đang đăng nhập…" : "Đăng nhập"}</button>
    </form>
  );
}
