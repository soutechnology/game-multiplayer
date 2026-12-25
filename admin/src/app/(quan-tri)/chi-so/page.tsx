import type { Metadata } from "next";
import type { TuningList } from "@game/shared";
import { load } from "../../../lib/api.ts";
import { TuningEditor } from "./TuningEditor.tsx";

export const metadata: Metadata = { title: "Chỉ số trận" };

export default async function Page() {
  const { data, error } = await load<TuningList>("/tuning");
  return (
    <>
      <h1>Chỉ số trận</h1>
      {/* Bản mới được áp dụng thì dựng lại từ đầu, để ô nhập luôn bắt đầu từ bản đang dùng. */}
      {data ? <TuningEditor key={data.live} list={data} /> : <p className="error" role="alert">{error}</p>}
    </>
  );
}
