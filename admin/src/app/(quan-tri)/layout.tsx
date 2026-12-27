import { Alert } from "@mantine/core";
import type { ReactNode } from "react";
import type { Inbox, Notices, WorldRow } from "@game/shared";
import { cookies } from "next/headers";
import { Shell } from "../../lib/Shell.tsx";
import { MENU_COOKIE } from "../../lib/menu.ts";
import { WORLD_COOKIE, load } from "../../lib/api.ts";

export default async function Layout({ children }: { children: ReactNode }) {
  const [{ data, error }, { data: inbox }, { data: worlds }, { data: notices }] = await Promise.all([load<{ name: string }>("/me"), load<Inbox>("/inbox"), load<WorldRow[]>("/the-gioi"), load<Notices>("/notices")]);
  const jar = await cookies();
  return (
    <Shell waiting={{ reports: inbox?.reports ?? 0, feedback: inbox?.feedback ?? 0, signs: inbox?.signs ?? 0 }} startNarrow={jar.get(MENU_COOKIE)?.value === "1"}
      worlds={worlds} chosen={Number(jar.get(WORLD_COOKIE)?.value ?? 1)} name={data?.name ?? null} notices={notices}>
      {error ? <Alert color="red" role="alert">{error}</Alert> : children}
    </Shell>
  );
}
