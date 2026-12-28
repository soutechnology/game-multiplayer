"use client";

import { Alert } from "@mantine/core";
import { createContext, useState, type ReactNode } from "react";
import type { ServerSettings, SettingKey } from "@game/shared";
import { AdForm } from "./AdForm.tsx";
import { AidForm } from "./AidForm.tsx";
import { BossCallForm, BossForm } from "./BossForm.tsx";
import { CallForm } from "./CallForm.tsx";
import { ChoForm } from "./ChoForm.tsx";
import { CraftForm } from "./CraftForm.tsx";
import { EventForm } from "./EventForm.tsx";
import { NatureForm } from "./NatureForm.tsx";
import { NewbieForm } from "./NewbieForm.tsx";
import { PassForm } from "./PassForm.tsx";
import { RegionalForm } from "./RegionalForm.tsx";
import { RingForm } from "./RingForm.tsx";
import { SpiralForm } from "./SpiralForm.tsx";
import { TitheForm } from "./TitheForm.tsx";
import { SupplyForm } from "./SupplyForm.tsx";
import type { PageKey } from "./words.ts";

/** Để thanh lưu ở cuối mỗi mục báo về đây. */
export const Editing = createContext({ undo: () => {}, saved: (_: string) => {} });

type Live = ServerSettings["live"];
/** Ô nhập của từng mục. Thêm một mục cấu hình thì thêm một dòng ở đây và một dòng ở SETTING trong words.ts. */
const FORMS: Record<PageKey, (live: Live, age: number, week: number) => ReactNode> = {
  bao_ve_nguoi_moi: (live, age) => <NewbieForm age={age} {...live.bao_ve_nguoi_moi} />,
  tai_nguyen: (live) => <SupplyForm {...live.tai_nguyen} />,
  quang_cao: (live) => <AdForm {...live.quang_cao} />,
  vien_tro: (live) => <AidForm {...live.vien_tro} />,
  cho: (live) => <ChoForm {...live.cho} />,
  lien_minh: (live) => <TitheForm {...live.lien_minh} />,
  nghe: (live) => <CraftForm {...live.nghe} />,
  ngay_mo_vung: (live, age) => <RingForm age={age} {...live.ngay_mo_vung} />,
  cua_ai: (live) => <PassForm {...live.cua_ai} />,
  ngay_quan_vung: (live, age) => <RegionalForm age={age} {...live.ngay_quan_vung} />,
  thien_tai: (live, _, week) => <NatureForm week={week} {...live.thien_tai} />,
  vong_xoay: (live, _, week) => <SpiralForm week={week} {...live.vong_xoay} />,
  trum: (live) => <BossForm {...live.trum} />,
  su_kien: (live, age) => <EventForm age={age} {...live.su_kien} />,
};
/** Nút gọi thử, nằm dưới ô nhập của mục cùng loại. */
const CALLS: Partial<Record<PageKey, { key: SettingKey; form: (version: number) => ReactNode }>> = {
  thien_tai: { key: "goi_thien_tai", form: (version) => <CallForm version={version} /> },
  trum: { key: "goi_trum", form: (version) => <BossCallForm version={version} /> },
};

export function SettingForm({ name, age, week, live }: { name: PageKey; age: number; week: number; live: Live }) {
  const [round, setRound] = useState(0);
  const [done, setDone] = useState<string | null>(null);
  const call = CALLS[name];
  return (
    <Editing value={{ undo: () => { setRound(round + 1); setDone(null); }, saved: setDone }}>
      {done && <Alert color="teal" py={8} role="status">{done}</Alert>}
      {/* Có bản mới hoặc bỏ thay đổi thì dựng lại từ đầu, để ô nhập luôn bắt đầu từ số đang dùng. */}
      <div key={`${live[name].version}.${round}`} className="setting">{FORMS[name](live, age, week)}</div>
      {call && <div key={`g${live[call.key].version}`}>{call.form(live[call.key].version)}</div>}
    </Editing>
  );
}
