import type { Metadata } from "next";
import { LoginForm } from "./LoginForm.tsx";

export const metadata: Metadata = { title: "Đăng nhập" };

export default function Page() {
  return (
    <main className="login">
      <LoginForm />
    </main>
  );
}
