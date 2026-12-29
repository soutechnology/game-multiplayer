"use client";

import { ActionIcon, Button, Checkbox, Group, NativeSelect, Paper, SimpleGrid, Switch, Table, TableScrollContainer, TableTbody, TableTd, TableTh, TableThead, TableTr, Text, TextInput, Title } from "@mantine/core";
import { useState } from "react";
import { EVENT_GOAL, EVENT_GOALS, EVENT_MAX, SEASONS, SEASON_LAST_START, SEASON_NAME, seasonEvents, type Season, type SeasonEvent, type EventGoal, type Setting } from "@game/shared";
import { SaveBar } from "./SaveBar.tsx";
import { typed } from "./words.ts";

const NUMBERS = [
  ["moc", "Mốc", 90], ["ngay", "Ngày mở", 80], ["so_ngay", "Số ngày", 70],
  ["chuyen", "Chuyến", 70], ["phut", "Phút", 70], ["manh", "Mảnh", 70], ["lenh", "Lệnh dời", 70],
] as const;
const CAPS = [["chuyen", "Chuyến tài nguyên", EVENT_MAX.chuyen], ["phut", "Phút rút ngắn", EVENT_MAX.phut], ["manh", "Mảnh tướng sử thi", EVENT_MAX.manh], ["lenh", "Lệnh Dời Trại", EVENT_MAX.lenh]] as const;
const GOALS = EVENT_GOALS.map((g) => ({ value: g, label: EVENT_GOAL[g].name }));

interface Row { id: string; ten: string; viec: EventGoal; bat: boolean; moc: string; ngay: string; so_ngay: string; chuyen: string; phut: string; manh: string; lenh: string }
const toRow = (e: SeasonEvent): Row => ({ ...e, moc: String(e.moc), ngay: String(e.ngay), so_ngay: String(e.so_ngay), chuyen: String(e.chuyen), phut: String(e.phut), manh: String(e.manh), lenh: String(e.lenh) });
const SEASON_CHOICES = SEASONS.map((s) => ({ value: s, label: `Mùa ${SEASON_NAME[s]}` }));

/** Trần thưởng mỗi tuần và danh sách sự kiện. age: máy chủ đã mở bao nhiêu ngày. */
export function EventForm({ age, version, value }: { age: number; version: number; value: Setting<"su_kien"> }) {
  const today = Math.floor(age) + 1;
  const [on, setOn] = useState(value.bat);
  const [hunt, setHunt] = useState(value.hang_ngay.bat);
  const [scale, setScale] = useState(String(Math.round(value.hang_ngay.he_so * 100)));
  const [cap, setCap] = useState(() => ({ chuyen: String(value.tran.chuyen), phut: String(value.tran.phut), manh: String(value.tran.manh), lenh: String(value.tran.lenh) }));
  const [rows, setRows] = useState<Row[]>(() => value.danh_sach.map(toRow));
  const [season, setSeason] = useState<Season>("ha");
  const [first, setFirst] = useState(String(Math.min(today, SEASON_LAST_START)));
  const start = typed(first);
  const startOk = Number.isInteger(start) && start >= 1 && start <= SEASON_LAST_START;
  const edit = (id: string, part: Partial<Row>) => setRows((all) => all.map((r) => (r.id === id ? { ...r, ...part } : r)));
  const add = () => setRows((all) => [{ id: `tu_tao_${Date.now().toString(36)}`, ten: "Sự kiện mới", viec: "wins", bat: true, moc: "5", ngay: String(today), so_ngay: "2", chuyen: "1", phut: "10", manh: "0", lenh: "0" }, ...all]);
  const draft = {
    bat: on,
    hang_ngay: { bat: hunt, he_so: typed(scale) / 100 },
    tran: { chuyen: typed(cap.chuyen), phut: typed(cap.phut), manh: typed(cap.manh), lenh: typed(cap.lenh) },
    danh_sach: rows.map((r) => ({ id: r.id, ten: r.ten, viec: r.viec, bat: r.bat, moc: typed(r.moc), ngay: typed(r.ngay), so_ngay: typed(r.so_ngay), chuyen: typed(r.chuyen), phut: typed(r.phut), manh: typed(r.manh), lenh: typed(r.lenh) })),
  };

  return (
    <>
      <Paper component="section" withBorder className="panel pad">
        <Switch checked={on} onChange={(e) => setOn(e.target.checked)} label="Bật sự kiện" />
        <Switch mt="sm" checked={hunt} onChange={(e) => setHunt(e.target.checked)} label="Săn kho mỗi ngày" />
        <TextInput mt="xs" w={220} label="Mức thưởng săn kho (%)" type="number" min={25} max={300} value={scale} onChange={(e) => setScale(e.target.value)} description="Nhân vào chuyến, phút và mảnh tướng. Thấy của cải phình nhanh thì hạ xuống" />
        <Title order={2} size="h5" mt="md" mb="xs">Mỗi người nhận tối đa mỗi tuần</Title>
        <SimpleGrid cols={{ base: 1, sm: 4 }} spacing="md">
          {CAPS.map(([k, label, max]) => <TextInput key={k} label={label} type="number" min={0} max={max} value={cap[k]} onChange={(e) => setCap({ ...cap, [k]: e.target.value })} />)}
        </SimpleGrid>
      </Paper>
      <Paper component="section" withBorder className="panel pad">
        <Group justify="space-between" mb="xs">
          <Text c="dimmed">Hôm nay là ngày {today} của máy chủ. Muốn mở ngay thì để ngày mở là {today}.</Text>
          <Button variant="default" onClick={add} disabled={rows.length >= EVENT_MAX.list}>Thêm sự kiện</Button>
        </Group>
        <Group align="end" gap="xs" mb="sm">
          <NativeSelect label="Lịch có sẵn" value={season} onChange={(e) => setSeason(e.target.value as Season)} data={SEASON_CHOICES} />
          <TextInput label="Ngày đầu mùa" type="number" min={1} max={SEASON_LAST_START} w={130} value={first} onChange={(e) => setFirst(e.target.value)} />
          <Button variant="default" disabled={!startOk} onClick={() => setRows(seasonEvents(season, start).map(toRow))}>Thay danh sách bằng lịch này</Button>
        </Group>
        <Text c="dimmed" size="sm" mb="sm">Thay xong vẫn sửa được. Chỉ áp dụng khi bấm Lưu.</Text>
        <TableScrollContainer minWidth={980}>
          <Table verticalSpacing={4} horizontalSpacing={6}>
            <TableThead>
              <TableTr><TableTh>Bật</TableTh><TableTh>Tên</TableTh><TableTh>Việc phải làm</TableTh>{NUMBERS.map(([k, label]) => <TableTh key={k}>{label}</TableTh>)}<TableTh /></TableTr>
            </TableThead>
            <TableTbody>
              {rows.map((r) => (
                <TableTr key={r.id}>
                  <TableTd><Checkbox aria-label={`Bật ${r.ten}`} checked={r.bat} onChange={(e) => edit(r.id, { bat: e.target.checked })} /></TableTd>
                  <TableTd><TextInput size="xs" miw={170} aria-label="Tên sự kiện" maxLength={60} value={r.ten} onChange={(e) => edit(r.id, { ten: e.target.value })} /></TableTd>
                  <TableTd><NativeSelect size="xs" aria-label={`Việc phải làm của ${r.ten}`} value={r.viec} onChange={(e) => edit(r.id, { viec: e.target.value as EventGoal })} data={GOALS} /></TableTd>
                  {NUMBERS.map(([k, label, width]) => <TableTd key={k}><TextInput size="xs" w={width} type="number" aria-label={`${label} của ${r.ten}`} value={r[k]} onChange={(e) => edit(r.id, { [k]: e.target.value })} /></TableTd>)}
                  <TableTd><ActionIcon variant="subtle" color="red" aria-label={`Xóa ${r.ten}`} onClick={() => setRows((all) => all.filter((x) => x.id !== r.id))}>✕</ActionIcon></TableTd>
                </TableTr>
              ))}
            </TableTbody>
          </Table>
        </TableScrollContainer>
      </Paper>
      <SaveBar name="su_kien" version={version} value={value} draft={draft} />
    </>
  );
}
