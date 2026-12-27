"use client";

import { Button, Checkbox, Group, NativeSelect, Paper, SimpleGrid, Switch, Table, TableScrollContainer, TableTbody, TableTd, TableTh, TableThead, TableTr, Text, TextInput } from "@mantine/core";
import { useState } from "react";
import { DISASTER, DISASTERS, MAX_SEVERITY, SPRING, ZONES, type SeasonRow, type Setting, type Zone } from "@game/shared";
import { SaveBar } from "./SaveBar.tsx";
import { typed, zoneTitle } from "./words.ts";

type Nature = Setting<"thien_tai">;
const texts = (s: Nature) => ({ muc: String(Math.round(s.muc * 100)), tran_chuyen: String(s.tran_chuyen), tran_linh: String(Math.round(s.tran_linh * 1000) / 10), mien_ngay: String(s.mien_ngay) });

/** Lịch mười tuần, mức độ và trần thiệt hại của thiên tai. */
export function NatureForm({ version, value, week }: { version: number; value: Nature; week: number }) {
  const [on, setOn] = useState(value.bat);
  const [text, setText] = useState(texts(value));
  const [rows, setRows] = useState<SeasonRow[]>(value.lich);
  const draft: Nature = { bat: on, muc: typed(text.muc) / 100, tran_chuyen: typed(text.tran_chuyen), tran_linh: typed(text.tran_linh) / 100, mien_ngay: typed(text.mien_ngay), lich: rows };
  const edit = (i: number, change: Partial<SeasonRow>) => setRows(rows.map((r, at) => (at === i ? { ...r, ...change } : r)));
  const field = (key: keyof typeof text, label: string, max: number, hint: string) => (
    <TextInput label={label} description={hint} type="number" min={0} max={max} step="any" value={text[key]} onChange={(e) => setText({ ...text, [key]: e.target.value })} />
  );
  const LEVELS = [{ value: "0", label: "Không" }, ...[1, 2, 3].map((n) => ({ value: String(n), label: `Cấp ${n}` }))];
  const KINDS = [{ value: "", label: "Yên lành" }, { value: "dien_tap", label: "Chỉ diễn tập" }, ...DISASTERS.map((d) => ({ value: d, label: DISASTER[d].name }))];
  return (
    <>
      <Paper component="section" withBorder className="panel pad">
      <Switch checked={on} onChange={(e) => setOn(e.target.checked)} label="Bật thiên tai theo lịch" />
      <SimpleGrid cols={{ base: 1, sm: 2, lg: 4 }} spacing="md">
        {field("muc", "Mức độ (%)", MAX_SEVERITY * 100, "100 là như kịch bản, 50 là nhẹ một nửa")}
        {field("tran_chuyen", "Mất tối đa mỗi tuần (chuyến)", 50, "Gồm hàng hỏng và tiền sửa nhà")}
        {field("tran_linh", "Lính chết tối đa mỗi tuần (%)", 20, "Tính trên toàn quân của một người")}
        {field("mien_ngay", "Miễn cho người mới (ngày)", 365, "Tính từ lúc họ lập trại")}
      </SimpleGrid>
      <details className="box"><summary>Lịch mười tuần</summary>
      <TableScrollContainer minWidth={860}>
        <Table verticalSpacing={4}>
          <TableThead><TableTr><TableTh>Tuần</TableTh><TableTh>Thiên tai</TableTh>{ZONES.map((z) => <TableTh key={z}>{zoneTitle(z)}</TableTh>)}<TableTh>Bão biển</TableTh></TableTr></TableThead>
          <TableTbody>
            {rows.map((row, i) => (
              <TableTr key={i} className={i + 1 === week ? "now" : ""}>
                <TableTd>{i + 1}{i + 1 === week && " (tuần này)"}</TableTd>
                <TableTd><NativeSelect size="xs" aria-label={`Thiên tai tuần ${i + 1}`} value={row.loai ?? ""} onChange={(e) => edit(i, { loai: (e.target.value || null) as SeasonRow["loai"] })} data={KINDS} /></TableTd>
                {ZONES.map((z: Zone) => (
                  <TableTd key={z}><NativeSelect size="xs" aria-label={`Cấp ở ${zoneTitle(z)} tuần ${i + 1}`} value={row.cap[z]} disabled={row.loai === null || row.loai === "dien_tap"} onChange={(e) => edit(i, { cap: { ...row.cap, [z]: Number(e.target.value) } })} data={LEVELS} /></TableTd>
                ))}
                <TableTd><Checkbox aria-label={`Bão biển tuần ${i + 1}`} checked={row.bao_bien} onChange={(e) => edit(i, { bao_bien: e.target.checked })} /></TableTd>
              </TableTr>
            ))}
          </TableTbody>
        </Table>
      </TableScrollContainer>
      <Text c="dimmed">Hết tuần 10 mà chưa sang mùa mới thì lịch chạy lại từ tuần 2.</Text>
      <Group><Button variant="default" onClick={() => setRows(SPRING)}>Điền lịch theo kịch bản mùa 1</Button></Group>
      </details>
      </Paper>
      <SaveBar name="thien_tai" version={version} value={value} draft={draft} />
    </>
  );
}
