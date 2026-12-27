"use client";

import { Group, Paper, Radio, RadioGroup, SimpleGrid, Table, TableScrollContainer, TableTbody, TableTd, TableTh, TableThead, TableTr, Text, TextInput } from "@mantine/core";
import { useState } from "react";
import { MAX_SETTING_DAYS, SETTINGS, newbieDays, type Setting } from "@game/shared";
import { SaveBar } from "./SaveBar.tsx";
import { days, fixedDays, typed } from "./words.ts";

const SAMPLE_AGES = [0, 7, 30, 60, 120];

export function NewbieForm({ age, version, value }: { age: number; version: number; value: Setting<"bao_ve_nguoi_moi"> }) {
  const fixed = fixedDays(value);
  const [mode, setMode] = useState<"share" | "fixed">(fixed === null ? "share" : "fixed");
  const [share, setShare] = useState(String(fixed === null ? Math.round(value.share * 1_000) / 10 : 50));
  const [min, setMin] = useState(String(fixed === null ? value.minDays : 3));
  const [max, setMax] = useState(fixed === null && value.maxDays !== null ? String(value.maxDays) : "");
  const [straight, setStraight] = useState(String(fixed ?? 7));

  const draft = mode === "fixed" ? { share: 0, minDays: typed(straight), maxDays: typed(straight) }
    : { share: typed(share) / 100, minDays: typed(min), maxDays: max.trim() === "" ? null : Number(max) };
  const good = SETTINGS.bao_ve_nguoi_moi.safeParse(draft).success;
  const cell = (serverDays: number) => (good ? days(newbieDays(serverDays, draft)) : "…");

  return (
    <>
      <Paper component="section" withBorder className="panel pad">
      <RadioGroup label="Cách tính" value={mode} onChange={(v) => setMode(v as typeof mode)}>
        <Group gap="lg" mt={6}><Radio value="share" label="Theo tuổi máy chủ" /><Radio value="fixed" label="Nhập thẳng số ngày" /></Group>
      </RadioGroup>
      {mode === "share" ? (
        <SimpleGrid cols={{ base: 1, sm: 3 }} spacing="md">
          <TextInput label="Tỷ lệ, %" type="number" min={0} max={100} step="any" value={share} onChange={(e) => setShare(e.target.value)} />
          <TextInput label="Tối thiểu, ngày" type="number" min={0} max={MAX_SETTING_DAYS} step="any" value={min} onChange={(e) => setMin(e.target.value)} />
          <TextInput label="Tối đa, ngày" type="number" min={0} max={MAX_SETTING_DAYS} step="any" value={max} placeholder="Không có trần" onChange={(e) => setMax(e.target.value)} />
        </SimpleGrid>
      ) : (
        <TextInput label="Số ngày" type="number" min={0} max={MAX_SETTING_DAYS} step="any" value={straight} onChange={(e) => setStraight(e.target.value)} maw={260} />
      )}
      <Text>Người vào hôm nay được bảo vệ <strong>{cell(age)}</strong>.</Text>
      <TableScrollContainer minWidth={480}>
        <Table withTableBorder>
          <TableThead><TableTr><TableTh>Máy chủ đã mở</TableTh>{SAMPLE_AGES.map((n) => <TableTh key={n}>{n === 0 ? "Vừa mở" : days(n)}</TableTh>)}</TableTr></TableThead>
          <TableTbody><TableTr><TableTh>Được bảo vệ</TableTh>{SAMPLE_AGES.map((n) => <TableTd key={n}>{cell(n)}</TableTd>)}</TableTr></TableTbody>
        </Table>
      </TableScrollContainer>
      </Paper>
      <SaveBar name="bao_ve_nguoi_moi" version={version} value={value} draft={draft} />
    </>
  );
}
