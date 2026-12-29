import { Text } from "@mantine/core";
import type { Metadata } from "next";
import Link from "next/link";
import { cookies } from "next/headers";
import type { ServerSettings, Setting, WorldRow } from "@game/shared";
import { Icon } from "../../../lib/Icon.tsx";
import { WORLD_COOKIE, load } from "../../../lib/api.ts";
import { when } from "../../../lib/format.ts";
import { PageHead, Panel, Say, Tag, TextLink } from "../../../lib/ui.tsx";
import { OpenWorldForm } from "./OpenWorldForm.tsx";
import { SkipDayForm } from "./SkipDayForm.tsx";
import { GROUPS, PAGE, PAGES, SETTING, pageOf, type Page, type PageKey } from "./words.ts";

export const metadata: Metadata = { title: "Cài đặt máy chủ" };

function Row<K extends PageKey>({ name, value }: { name: K; value: Setting<K> }) {
  const { name: title, short, on, brief }: Page<K> = PAGE[name];
  const running = on?.(value);
  return (
    <li><Link href={`/may-chu/${name}`} className="row">
      <div><b>{title}</b><Text c="dimmed">{short}</Text></div>
      <span className="end">{running !== false && brief(value)}{running !== undefined && <Tag color={running ? "teal" : "gray"}>{running ? "Đang bật" : "Đang tắt"}</Tag>}</span>
      <Icon name="toi" />
    </Link></li>
  );
}

export default async function Settings() {
  const [{ data, error }, worlds] = await Promise.all([load<ServerSettings>("/settings"), load<WorldRow[]>("/the-gioi")]);
  return (
    <>
      <PageHead title="Cài đặt máy chủ" lead={<>{data && `Hôm nay là ngày thứ ${Math.floor(data.age) + 1} của máy chủ. `}Chọn mục cần đổi. Bấm lưu là có tác dụng ngay, không phải tắt game.</>} />
      {error && <Say tone="bad">{error}</Say>}
      {data && GROUPS.map((group) => (
        <Panel key={group} title={group}>
          <ul className="list">{PAGES.filter((k) => PAGE[k].group === group).map((k) => <Row key={k} name={k} value={data.live[k].value} />)}</ul>
        </Panel>
      ))}
      {worlds.data && <OpenWorldForm count={worlds.data.length} />}
      {worlds.data && <SkipDayForm worlds={worlds.data} viewing={Number((await cookies()).get(WORLD_COOKIE)?.value ?? 1)} />}
      {data && data.changes.length > 0 && (
        <Panel title="Đổi gần đây">
          <ul className="list">
            {data.changes.slice(0, 8).map((c) => (
              <li key={`${c.key}.${c.version}`} className="row"><div><b><TextLink href={`/may-chu/${pageOf(c.key)}`}>{SETTING[c.key].name}</TextLink></b>{c.note && <Text>{c.note}</Text>}</div><Text c="dimmed" className="meta">{c.admin}, {when(c.at)}</Text></li>
            ))}
          </ul>
        </Panel>
      )}
    </>
  );
}
