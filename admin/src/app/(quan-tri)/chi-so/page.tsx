import type { Metadata } from "next";
import type { TuningList } from "@game/shared";
import { load } from "../../../lib/api.ts";
import { when } from "../../../lib/format.ts";
import { Views } from "./Views.tsx";
import { TuningEditor } from "./TuningEditor.tsx";

export const metadata: Metadata = { title: "Chỉ số trận" };

export default async function Page({ searchParams }: PageProps<"/chi-so">) {
  const { nhom } = await searchParams;
  const { data, error } = await load<TuningList>("/tuning");
  const live = data?.versions[0];
  return (
    <>
      <div className="head">
        <div>
          <h1>Chỉ số trận</h1>
          {live && <p className="muted">{live.version === 0 ? "Đang dùng bộ số có sẵn của game." : `Đang dùng bản ${live.version}, ${live.admin} áp dụng lúc ${when(live.at)}.`} Sửa số thoải mái, chưa bấm áp dụng thì game chưa đổi gì.</p>}
        </div>
        <Views at="chinh" />
      </div>
      {/* Bản mới được áp dụng thì dựng lại từ đầu, để ô nhập luôn bắt đầu từ bản đang dùng. */}
      {data ? <TuningEditor key={data.live} list={data} open={typeof nhom === "string" ? nhom : undefined} /> : <p className="error" role="alert">{error}</p>}
    </>
  );
}
