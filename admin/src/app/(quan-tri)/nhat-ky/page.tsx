import type { Metadata } from "next";
import Link from "next/link";
import type { GiftLine } from "@game/shared";
import { Icon } from "../../../lib/Icon.tsx";
import { load } from "../../../lib/api.ts";
import { giftText, when } from "../../../lib/format.ts";

export const metadata: Metadata = { title: "Quà đã tặng" };

export default async function Page() {
  const { data, error } = await load<GiftLine[]>("/gifts");
  return (
    <>
      <div>
        <h1>Quà đã tặng</h1>
        <p className="muted">200 lần gần nhất, không sửa hay xóa được. Muốn tặng thêm thì <Link href="/nguoi-choi">mở trang của người chơi</Link>.</p>
      </div>
      {!data ? <p className="error" role="alert">{error}</p> : (
        <section className="panel">
          {data.length === 0 ? <p className="empty">Chưa tặng ai lần nào.</p> : (
            <ul className="log">
              {data.map((g) => (
                <li key={g.id}>
                  <Icon name="tang_qua" />
                  <div><b>{g.playerId ? <Link href={`/nguoi-choi/${g.playerId}`}>{g.player}</Link> : g.player} nhận {giftText(g.bag, g.minutes)}</b><span>{g.reason}</span></div>
                  <span className="muted">{g.admin}, {when(g.at)}</span>
                </li>
              ))}
            </ul>
          )}
        </section>
      )}
    </>
  );
}
