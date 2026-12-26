import Link from "next/link";
import type { ReactNode } from "react";
import type { Inbox } from "@game/shared";
import { logout } from "../../lib/actions.ts";
import { load } from "../../lib/api.ts";
import { num } from "../../lib/format.ts";

export default async function Layout({ children }: { children: ReactNode }) {
  const [{ data, error }, { data: inbox }] = await Promise.all([load<{ name: string }>("/me"), load<Inbox>("/inbox")]);
  const waiting = (n: number | undefined) => (n ? ` (${num(n)})` : "");
  return (
    <>
      <header className="bar">
        <strong>Quản trị Triều Rút</strong>
        <nav><Link href="/">Người chơi</Link><Link href="/bao-cao">Báo cáo chat{waiting(inbox?.reports)}</Link><Link href="/gop-y">Góp ý{waiting(inbox?.feedback)}</Link><Link href="/chi-so">Chỉ số trận</Link><Link href="/may-chu">Máy chủ</Link><Link href="/nhat-ky">Nhật ký tặng quà</Link></nav>
        {data && <form action={logout}><span>{data.name}</span><button>Đăng xuất</button></form>}
      </header>
      <main className="page">{error ? <p className="error" role="alert">{error}</p> : children}</main>
    </>
  );
}
