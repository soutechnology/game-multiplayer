import { Text } from "@mantine/core";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import type { ServerSettings } from "@game/shared";
import { load } from "../../../../lib/api.ts";
import { when } from "../../../../lib/format.ts";
import { Back, PageHead, Panel, Say } from "../../../../lib/ui.tsx";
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
      <Back href="/may-chu">Cài đặt máy chủ</Back>
      <PageHead title={SETTING[key].name} lead={SETTING[key].about} />
      {data ? <SettingForm name={key} age={data.age} week={data.week} live={data.live} /> : <Say tone="bad">{error}</Say>}
      {changes.length > 0 && (
        <Panel title="Đã đổi mục này">
          <ul className="list">
            {changes.map((c) => (
              <li key={`${c.key}.${c.version}`} className="row">
                <div>
                  <b>{c.note || SETTING[c.key].name}</b>
                  <details className="more"><summary>Xem trước và sau</summary><Text><strong>Trước:</strong> {said(c.key, c.before)}</Text><Text><strong>Sau:</strong> {said(c.key, c.after)}</Text></details>
                </div>
                <Text c="dimmed" className="meta">{c.admin}, {when(c.at)}</Text>
              </li>
            ))}
          </ul>
        </Panel>
      )}
    </>
  );
}
