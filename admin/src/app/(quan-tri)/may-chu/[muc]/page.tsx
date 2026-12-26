import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import type { ServerSettings } from "@game/shared";
import { Icon } from "../../../../lib/Icon.tsx";
import { load } from "../../../../lib/api.ts";
import { when } from "../../../../lib/format.ts";
import { SettingForm } from "../SettingForm.tsx";
import { SETTING, findPage, said } from "../words.ts";

export async function generateMetadata({ params }: PageProps<"/may-chu/[muc]">): Promise<Metadata> {
  const key = findPage((await params).muc);
  return { title: key ? SETTING[key].name : "Cài đặt máy chủ" };
}

export default async function Page({ params }: PageProps<"/may-chu/[muc]">) {
  const key = findPage((await params).muc);
  if (!key) notFound();
  const { data, error } = await load<ServerSettings>("/settings");
  const changes = data?.changes.filter((c) => c.key === key || SETTING[c.key].page === key) ?? [];
  return (
    <>
      <Link href="/may-chu" className="back"><Icon name="lui" />Cài đặt máy chủ</Link>
      <div><h1>{SETTING[key].name}</h1><p className="lead">{SETTING[key].about}</p></div>
      {data ? <SettingForm name={key} age={data.age} week={data.week} live={data.live} /> : <p className="error" role="alert">{error}</p>}
      {changes.length > 0 && (
        <section className="panel">
          <header><h2>Đã đổi mục này</h2></header>
          <ul className="log">
            {changes.map((c) => (
              <li key={`${c.key}.${c.version}`}>
                <div>
                  <b>{c.note || SETTING[c.key].name}</b>
                  <details><summary>Xem trước và sau</summary><p><strong>Trước:</strong> {said(c.key, c.before)}</p><p><strong>Sau:</strong> {said(c.key, c.after)}</p></details>
                </div>
                <span className="muted">{c.admin}, {when(c.at)}</span>
              </li>
            ))}
          </ul>
        </section>
      )}
    </>
  );
}
