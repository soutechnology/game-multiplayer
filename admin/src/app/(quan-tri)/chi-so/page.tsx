import type { Metadata } from "next";
import type { Suggestion, TuningList } from "@game/shared";
import { load } from "../../../lib/api.ts";
import { when } from "../../../lib/format.ts";
import { SuggestionBox } from "./SuggestionBox.tsx";
import { Views } from "./Views.tsx";
import { TuningEditor } from "./TuningEditor.tsx";

export const metadata: Metadata = { title: "Chỉ số trận" };

export default async function Page({ searchParams }: PageProps<"/chi-so">) {
  const { nhom, "goi-y": target, ngay } = await searchParams;
  const theo = nhom === "tuong" ? "tuong" : "quan";
  const asked = typeof target === "string" ? new URLSearchParams({ theo, ma: target, ...(typeof ngay === "string" && { ngay }) }) : null;
  const [{ data, error }, advice] = await Promise.all([load<TuningList>("/tuning"), asked && load<Suggestion>(`/battle-suggest?${asked}`)]);
  // Bản vừa đổi giữa hai lần đọc thì bỏ gợi ý, vì nó tính trên số cũ.
  const suggestion = advice?.data && advice.data.version === data?.live ? advice.data : null;
  const suggested = suggestion?.state === "goi_y" ? suggestion : undefined;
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
      {advice?.error && <p className="error" role="alert">{advice.error}</p>}
      {suggestion && <SuggestionBox theo={theo} ma={String(target)} suggestion={suggestion} />}
      {/* Bản mới được áp dụng thì dựng lại từ đầu, để ô nhập luôn bắt đầu từ bản đang dùng. */}
      {data ? <TuningEditor key={`${data.live}:${suggested?.path ?? ""}`} list={data} suggested={suggested} open={typeof nhom === "string" ? nhom : undefined} /> : <p className="error" role="alert">{error}</p>}
    </>
  );
}
