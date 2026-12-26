import Link from "next/link";
import type { ReactNode } from "react";
import type { Inbox, WorldRow } from "@game/shared";
import { cookies } from "next/headers";
import { chooseWorld, logout } from "../../lib/actions.ts";
import { WORLD_COOKIE, load } from "../../lib/api.ts";
import { num } from "../../lib/format.ts";

export default async function Layout({ children }: { children: ReactNode }) {
  const [{ data, error }, { data: inbox }, { data: worlds }] = await Promise.all([load<{ name: string }>("/me"), load<Inbox>("/inbox"), load<WorldRow[]>("/the-gioi")]);
  const chosen = Number((await cookies()).get(WORLD_COOKIE)?.value ?? 1);
  const waiting = (n: number | undefined) => (n ? ` (${num(n)})` : "");
  return (
    <>
      <header className="bar">
        <strong>Quản trị Kỷ Nguyên Bá Chủ</strong>
        <nav><Link href="/">Người chơi</Link><Link href="/bao-cao">Báo cáo chat{waiting(inbox?.reports)}</Link><Link href="/gop-y">Góp ý{waiting(inbox?.feedback)}</Link><Link href="/chi-so">Chỉ số trận</Link><Link href="/may-chu">Máy chủ</Link><Link href="/nhat-ky">Nhật ký tặng quà</Link></nav>
        {data && <form action={logout}><span>{data.name}</span><button>Đăng xuất</button></form>}
      </header>
      {/* Mỗi thế giới có người chơi, báo cáo và cấu hình riêng, nên luôn thấy mình đang sửa thế giới nào. */}
      {worlds && (worlds.length > 1 || chosen !== 1) && (
        <form className="worlds" aria-label="Chọn thế giới">
          {worlds.map((w) => (
            <button key={w.world} formAction={chooseWorld.bind(null, w.world)} aria-pressed={w.world === chosen}>
              Thế giới {w.world}
              <small>{w.up ? `${num(w.total)} người, ${num(w.online)} đang chơi${w.waiting ? `, ${num(w.waiting)} việc chờ` : ""}` : "Đang ngừng"}</small>
            </button>
          ))}
        </form>
      )}
      <main className="page">{error ? <p className="error" role="alert">{error}</p> : children}</main>
    </>
  );
}
