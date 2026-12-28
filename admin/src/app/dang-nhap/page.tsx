import type { AdminLoginMode } from "@game/shared";
import type { Metadata } from "next";
import { call } from "../../lib/api.ts";
import { LoginForm } from "./LoginForm.tsx";

export const metadata: Metadata = { title: "Đăng nhập" };

export default async function Page() {
  const { data } = await call<AdminLoginMode>("/login");
  return (
    <main className="login">
      <LoginForm passwordOnly={data?.passwordOnly ?? false} />
    </main>
  );
}
