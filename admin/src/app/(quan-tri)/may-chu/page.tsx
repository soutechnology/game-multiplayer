import type { Metadata } from "next";
import Link from "next/link";
import type { ServerSettings, Setting } from "@game/shared";
import { Icon } from "../../../lib/Icon.tsx";
import { load } from "../../../lib/api.ts";
import { when } from "../../../lib/format.ts";
import { GROUPS, PAGE, PAGES, SETTING, pageOf, type Page, type PageKey } from "./words.ts";

export const metadata: Metadata = { title: "Cài đặt máy chủ" };

function Row<K extends PageKey>({ name, value }: { name: K; value: Setting<K> }) {
  const { name: title, short, on, brief }: Page<K> = PAGE[name];
  const running = on?.(value);
  return (
    <li><Link href={`/may-chu/${name}`}>
      <span className="what"><b>{title}</b><span className="wrap">{short}</span></span>
      <span className="end">{running !== false && brief(value)}{running !== undefined && <span className={`tag ${running ? "on" : "off"}`}>{running ? "Đang bật" : "Đang tắt"}</span>}</span>
      <Icon name="toi" />
    </Link></li>
  );
}

export default async function Settings() {
  const { data, error } = await load<ServerSettings>("/settings");
  return (
    <>
      <div>
        <h1>Cài đặt máy chủ</h1>
        <p className="muted">{data && `Hôm nay là ngày thứ ${Math.floor(data.age) + 1} của máy chủ. `}Chọn mục cần đổi. Bấm lưu là có tác dụng ngay, không phải tắt game.</p>
      </div>
      {error && <p className="error" role="alert">{error}</p>}
      {data && GROUPS.map((group) => (
        <section key={group} className="panel">
          <header><h2>{group}</h2></header>
          <ul className="rows settings">{PAGES.filter((k) => PAGE[k].group === group).map((k) => <Row key={k} name={k} value={data.live[k].value} />)}</ul>
        </section>
      ))}
      {data && data.changes.length > 0 && (
        <section className="panel">
          <header><h2>Đổi gần đây</h2></header>
          <ul className="log">
            {data.changes.slice(0, 8).map((c) => (
              <li key={`${c.key}.${c.version}`}><div><b><Link href={`/may-chu/${pageOf(c.key)}`}>{SETTING[c.key].name}</Link></b>{c.note && <span>{c.note}</span>}</div><span className="muted">{c.admin}, {when(c.at)}</span></li>
            ))}
          </ul>
        </section>
      )}
    </>
  );
}
