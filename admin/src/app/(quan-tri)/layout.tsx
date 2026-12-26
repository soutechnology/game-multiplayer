import type { ReactNode } from "react";
import type { Inbox, WorldRow } from "@game/shared";
import { cookies } from "next/headers";
import { Side } from "../../lib/Side.tsx";
import { WorldPicker } from "../../lib/WorldPicker.tsx";
import { logout } from "../../lib/actions.ts";
import { WORLD_COOKIE, load } from "../../lib/api.ts";

export default async function Layout({ children }: { children: ReactNode }) {
  const [{ data, error }, { data: inbox }, { data: worlds }] = await Promise.all([load<{ name: string }>("/me"), load<Inbox>("/inbox"), load<WorldRow[]>("/the-gioi")]);
  const chosen = Number((await cookies()).get(WORLD_COOKIE)?.value ?? 1);
  return (
    <div className="shell">
      <Side reports={inbox?.reports ?? 0} feedback={inbox?.feedback ?? 0} signs={inbox?.signs ?? 0}>
        {worlds && (worlds.length > 1 || chosen !== 1) && <WorldPicker worlds={worlds} chosen={chosen} />}
        {data && <form className="me" action={logout}><span>{data.name}</span><button>Đăng xuất</button></form>}
      </Side>
      <main className="page">{error ? <p className="error" role="alert">{error}</p> : children}</main>
    </div>
  );
}
