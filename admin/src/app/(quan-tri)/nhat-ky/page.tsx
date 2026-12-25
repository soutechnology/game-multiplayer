import type { Metadata } from "next";
import type { GiftLine } from "@game/shared";
import { GiftTable } from "../../../lib/GiftTable.tsx";
import { load } from "../../../lib/api.ts";

export const metadata: Metadata = { title: "Nhật ký tặng quà" };

export default async function Page() {
  const { data, error } = await load<GiftLine[]>("/gifts");
  return (
    <>
      <h1>Nhật ký tặng quà</h1>
      <p className="muted">200 lần tặng gần nhất. Không ai sửa hay xóa được ở trang này.</p>
      {data ? <GiftTable gifts={data} showPlayer empty="Chưa tặng ai lần nào." /> : <p className="error" role="alert">{error}</p>}
    </>
  );
}
