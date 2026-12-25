import Link from "next/link";
import type { ReactNode } from "react";
import { logout } from "../../lib/actions.ts";
import { load } from "../../lib/api.ts";

export default async function Layout({ children }: { children: ReactNode }) {
  const { data, error } = await load<{ name: string }>("/me");
  return (
    <>
      <header className="bar">
        <strong>Quản trị Triều Rút</strong>
        <nav><Link href="/">Người chơi</Link><Link href="/chi-so">Chỉ số trận</Link><Link href="/may-chu">Máy chủ</Link><Link href="/nhat-ky">Nhật ký tặng quà</Link></nav>
        {data && <form action={logout}><span>{data.name}</span><button>Đăng xuất</button></form>}
      </header>
      <main className="page">{error ? <p className="error" role="alert">{error}</p> : children}</main>
    </>
  );
}
