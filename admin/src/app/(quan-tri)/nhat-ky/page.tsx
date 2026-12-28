import { Text } from "@mantine/core";
import type { Metadata } from "next";
import { couponText, type GiftLine } from "@game/shared";
import { Icon } from "../../../lib/Icon.tsx";
import { load } from "../../../lib/api.ts";
import { giftText, when } from "../../../lib/format.ts";
import { Empty, PageHead, Panel, Say, TextLink } from "../../../lib/ui.tsx";

export const metadata: Metadata = { title: "Quà đã tặng" };

export default async function Page() {
  const { data, error } = await load<GiftLine[]>("/gifts");
  return (
    <>
      <PageHead title="Quà đã tặng" lead={<>200 lần gần nhất ở thế giới đang chọn, gồm quà tặng tay và lượt nhập mã quà. Không sửa hay xóa được. Muốn tặng thêm thì <TextLink href="/nguoi-choi">mở trang của người chơi</TextLink>.</>} />
      {!data ? <Say tone="bad">{error}</Say> : (
        <Panel>
          {data.length === 0 ? <Empty>Chưa tặng ai và chưa ai nhập mã quà.</Empty> : (
            <ul className="list">
              {data.map((g) => (
                <li key={g.id} className="row">
                  <Icon name="tang_qua" />
                  <div><b>{g.playerId ? <TextLink href={`/nguoi-choi/${g.playerId}`}>{g.player}</TextLink> : g.player} nhận {g.code ? couponText(g.items!) : giftText(g.bag, g.minutes, g.items)}</b><Text>{g.reason}</Text></div>
                  <Text c="dimmed" className="meta">{g.code ? `Mã của ${g.admin}` : g.admin}, {when(g.at)}</Text>
                </li>
              ))}
            </ul>
          )}
        </Panel>
      )}
    </>
  );
}
