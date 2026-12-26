import type { Metadata } from "next";
import type { ServerSettings } from "@game/shared";
import { load } from "../../../lib/api.ts";
import { when } from "../../../lib/format.ts";
import { AidForm } from "./AidForm.tsx";
import { BossCallForm, BossForm } from "./BossForm.tsx";
import { CallForm } from "./CallForm.tsx";
import { CraftForm } from "./CraftForm.tsx";
import { NatureForm } from "./NatureForm.tsx";
import { NewbieForm } from "./NewbieForm.tsx";
import { RegionalForm } from "./RegionalForm.tsx";
import { RingForm } from "./RingForm.tsx";
import { SpiralForm } from "./SpiralForm.tsx";
import { SETTING_NAME, said } from "./words.ts";

export const metadata: Metadata = { title: "Máy chủ" };

export default async function Page() {
  const { data, error } = await load<ServerSettings>("/settings");
  if (!data) return <><h1>Máy chủ</h1><p className="error" role="alert">{error}</p></>;
  const { age, week, live, changes } = data;
  return (
    <>
      <h1>Máy chủ</h1>
      <p className="muted">Hôm nay là ngày thứ {Math.floor(age) + 1} của máy chủ này. Bấm lưu là có tác dụng ngay, không cần tắt game.</p>
      {/* Có bản mới thì dựng lại từ đầu, để ô nhập luôn bắt đầu từ số đang dùng. */}
      <NewbieForm key={`n${live.bao_ve_nguoi_moi.version}`} age={age} {...live.bao_ve_nguoi_moi} />
      <RingForm key={`r${live.ngay_mo_vung.version}`} age={age} {...live.ngay_mo_vung} />
      <RegionalForm key={`q${live.ngay_quan_vung.version}`} age={age} {...live.ngay_quan_vung} />
      <CraftForm key={`c${live.nghe.version}`} {...live.nghe} />
      <AidForm key={`v${live.vien_tro.version}`} {...live.vien_tro} />
      <NatureForm key={`t${live.thien_tai.version}`} week={week} {...live.thien_tai} />
      <SpiralForm key={`x${live.vong_xoay.version}`} week={week} {...live.vong_xoay} />
      <CallForm key={`g${live.goi_thien_tai.version}`} version={live.goi_thien_tai.version} />
      <BossForm key={`b${live.trum.version}`} {...live.trum} />
      <BossCallForm key={`k${live.goi_trum.version}`} version={live.goi_trum.version} />

      <h2>Các lần đổi gần nhất</h2>
      {changes.length === 0 ? <p className="empty">Chưa ai đổi gì, máy chủ đang dùng số mặc định.</p> : (
        <div className="scroll"><table>
          <thead><tr><th>Lúc</th><th>Người đổi</th><th>Mục</th><th>Trước</th><th>Sau</th><th>Ghi chú</th></tr></thead>
          <tbody>
            {changes.map((c) => (
              <tr key={`${c.key}.${c.version}`}>
                <td className="time">{when(c.at)}</td><td>{c.admin}</td><td>{SETTING_NAME[c.key]}</td>
                <td>{said(c.key, c.before)}</td><td>{said(c.key, c.after)}</td><td>{c.note}</td>
              </tr>
            ))}
          </tbody>
        </table></div>
      )}
    </>
  );
}
