"use client";

import { Button, Group, NativeSelect, Paper, SimpleGrid, Switch, Table, TableScrollContainer, TableTbody, TableTd, TableTh, TableThead, TableTr, Text, TextInput } from "@mantine/core";
import { useState } from "react";
import { DISASTER, DISASTERS, FACTIONS, FACTION_NAME, HOME_SCHEDULE, SEASON_WEEKS, SPIRAL, type Disaster, type Faction, type Setting } from "@game/shared";
import { SaveBar } from "./SaveBar.tsx";
import { typed } from "./words.ts";

type Spiral = Setting<"vong_xoay">;
/** Ô phần trăm lưu thành số từ 0 đến 1. */
const share = (n: number) => String(Math.round(n * 1_000) / 10);
const texts = (s: Spiral) => ({
  hoi_luong: String(s.hoi.luong), hoi_khoe: String(s.hoi.khoe), hai_qua_tay: String(s.hai_qua_tay), nai: String(s.nai),
  giup_luong: String(s.giup.luong), giup_khoe: String(s.giup.khoe), doi_luong: String(s.doi.luong), doi_khoe: String(s.doi.khoe),
  lay: String(s.lay), om: share(s.om), giam_phong: share(s.giam_phong), doan: String(s.doan), cuop: share(s.cuop),
});
const hits = (s: Spiral) => Object.fromEntries(DISASTERS.map((d) => [d, { luong: String(s.trung[d].luong), khoe: String(s.trung[d].khoe) }])) as Record<Disaster, { luong: string; khoe: string }>;
const WEEKS = Array.from({ length: SEASON_WEEKS - 1 }, (_, i) => i + 2);

/** Vòng xoáy thiên tai, đói, dịch, loạn: mức hồi, mức trừ, đoàn chạy đói và lịch riêng của từng phe. */
export function SpiralForm({ version, value, week }: { version: number; value: Spiral; week: number }) {
  const [on, setOn] = useState(value.bat);
  const [text, setText] = useState(texts(value));
  const [hit, setHit] = useState(hits(value));
  const [homes, setHomes] = useState(value.lich_nha);
  const draft: Spiral = {
    bat: on, hoi: { luong: typed(text.hoi_luong), khoe: typed(text.hoi_khoe) }, hai_qua_tay: typed(text.hai_qua_tay), nai: typed(text.nai),
    giup: { luong: typed(text.giup_luong), khoe: typed(text.giup_khoe) }, doi: { luong: typed(text.doi_luong), khoe: typed(text.doi_khoe) },
    lay: typed(text.lay), om: typed(text.om) / 100, giam_phong: typed(text.giam_phong) / 100, doan: typed(text.doan), cuop: typed(text.cuop) / 100,
    trung: Object.fromEntries(DISASTERS.map((d) => [d, { luong: typed(hit[d].luong), khoe: typed(hit[d].khoe) }])) as Spiral["trung"], lich_nha: homes,
  };
  const field = (key: keyof typeof text, label: string, max: number, hint: string) => (
    <TextInput label={label} description={hint} type="number" min={0} max={max} step="any" value={text[key]} onChange={(e) => setText({ ...text, [key]: e.target.value })} />
  );
  const PLANS = [{ value: "", label: "Yên" }, ...DISASTERS.flatMap((d) => [1, 2, 3].map((cap) => ({ value: `${d}:${cap}`, label: `${DISASTER[d].name} ${cap}` })))];
  /** Giá trị mỗi ô lịch là "loại:cấp", trống là tuần đó yên. */
  const plan = (faction: Faction, tuan: number, chosen: string) => {
    const [loai, cap] = chosen.split(":") as [Disaster, string];
    const others = homes[faction].filter((r) => r.tuan !== tuan);
    setHomes({ ...homes, [faction]: chosen ? [...others, { tuan, loai, cap: Number(cap) }].sort((a, b) => a.tuan - b.tuan) : others });
  };
  return (
    <>
      <Paper component="section" withBorder className="panel pad">
      <Switch checked={on} onChange={(e) => setOn(e.target.checked)} label="Bật đói, dịch và loạn" />
      <Text c="dimmed">Tắt thì vùng nhà của năm phe lại chung một lịch thiên tai.</Text>
      <details className="box"><summary>Điểm cộng mỗi ngày</summary>
      <SimpleGrid cols={{ base: 1, sm: 3 }} spacing="md">
        {field("hoi_luong", "Lương tự hồi", 20, "Điểm mỗi ngày")}
        {field("hoi_khoe", "Sức khỏe tự hồi", 20, "Chỉ khi vùng không đói")}
        {field("giup_luong", "Người chơi chở lương, tối đa", 20, "Điểm mỗi ngày của cả vùng")}
        {field("giup_khoe", "Người chơi đưa thuốc, tối đa", 20, "Điểm mỗi ngày của cả vùng")}
        {field("nai", "Có đàn Nai Rêu", 20, "Lương thêm mỗi ngày")}
        {field("doi_luong", "Vùng đói bớt miệng ăn", 20, "Lương thêm mỗi ngày khi đang đỏ")}
      </SimpleGrid>
      </details>
      <details className="box"><summary>Điểm trừ mỗi ngày</summary>
      <SimpleGrid cols={{ base: 1, sm: 3 }} spacing="md">
        {field("hai_qua_tay", "Hái và săn quá tay", 20, "Lương mất tối đa mỗi ngày")}
        {field("doi_khoe", "Đói sinh bệnh", 20, "Sức khỏe mất mỗi ngày khi đang đói")}
        {field("lay", "Lây từ mỗi vùng bên có dịch", 20, "Sức khỏe mất mỗi ngày")}
        {field("om", "Lính ốm trong vùng dịch (%)", 20, "Mỗi ngày, tính vào trần thiệt hại tuần")}
      </SimpleGrid>
      </details>
      <details className="box"><summary>Đoàn chạy đói</summary>
      <SimpleGrid cols={{ base: 1, sm: 3 }} spacing="md">
        {field("doan", "Số đoàn rời mỗi vùng đói", 6, "Mỗi ngày")}
        {field("cuop", "Không ai giúp thì thành cướp (%)", 100, "Số còn lại nhập vào vùng mới")}
      </SimpleGrid>
      </details>
      <details className="box"><summary>Thiên tai làm vùng mất bao nhiêu</summary>
      <TableScrollContainer minWidth={560}>
        <Table verticalSpacing={4}>
          <TableThead><TableTr><TableTh>Ở cấp 2</TableTh>{DISASTERS.map((d) => <TableTh key={d}>{DISASTER[d].name}</TableTh>)}</TableTr></TableThead>
          <TableTbody>
            {(["luong", "khoe"] as const).map((gauge) => (
              <TableTr key={gauge}>
                <TableTd>{gauge === "luong" ? "Lương" : "Sức khỏe"}</TableTd>
                {DISASTERS.map((d) => <TableTd key={d}><TextInput size="xs" type="number" min={0} max={100} step="any" aria-label={`${DISASTER[d].name} trừ ${gauge === "luong" ? "lương" : "sức khỏe"}`} value={hit[d][gauge]} onChange={(e) => setHit({ ...hit, [d]: { ...hit[d], [gauge]: e.target.value } })} /></TableTd>)}
              </TableTr>
            ))}
          </TableTbody>
        </Table>
      </TableScrollContainer>
      <SimpleGrid cols={{ base: 1, sm: 3 }}>{field("giam_phong", "Cả vùng cùng phòng thì đỡ (%)", 100, "Một nửa số trại phòng thì đỡ một nửa mức này")}</SimpleGrid>
      </details>
      <details className="box"><summary>Lịch riêng của năm vùng nhà</summary>
      <TableScrollContainer minWidth={860}>
        <Table verticalSpacing={4}>
          <TableThead><TableTr><TableTh>Tuần</TableTh>{FACTIONS.map((f) => <TableTh key={f}>{FACTION_NAME[f]}</TableTh>)}</TableTr></TableThead>
          <TableTbody>
            {WEEKS.map((w) => (
              <TableTr key={w} className={w === week ? "now" : ""}>
                <TableTd>{w}{w === week && " (tuần này)"}</TableTd>
                {FACTIONS.map((f) => {
                  const row = homes[f].find((r) => r.tuan === w);
                  return <TableTd key={f}><NativeSelect size="xs" aria-label={`${FACTION_NAME[f]} tuần ${w}`} value={row ? `${row.loai}:${row.cap}` : ""} onChange={(e) => plan(f, w, e.target.value)} data={PLANS} /></TableTd>;
                })}
              </TableTr>
            ))}
            <TableTr><TableTd><b>Tổng cấp</b></TableTd>{FACTIONS.map((f) => <TableTd key={f}><b>{homes[f].reduce((sum, r) => sum + r.cap, 0)}</b></TableTd>)}</TableTr>
          </TableTbody>
        </Table>
      </TableScrollContainer>
      <Text c="dimmed">Giữ tổng cấp của năm phe bằng nhau cho công bằng. Vùng giữa vẫn theo lịch ở mục Thiên tai, và một nửa số vùng bị muộn hơn một tuần nếu tuần đó còn trống.</Text>
      <Group><Button variant="default" onClick={() => setHomes(HOME_SCHEDULE)}>Điền lịch theo kịch bản mùa 1</Button></Group>
      </details>
      </Paper>
      <SaveBar name="vong_xoay" version={version} value={value} draft={draft} />
    </>
  );
}
