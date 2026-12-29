"use client";

import { Alert, Button, Checkbox, Group, NativeSelect, Paper, SimpleGrid, Switch, Text, TextInput, Title } from "@mantine/core";
import { useState, useTransition } from "react";
import { BOSS, BOSSES, BOSS_RULE, type Boss, type Setting } from "@game/shared";
import { changeSetting } from "../../../lib/actions.ts";
import { SaveBar } from "./SaveBar.tsx";
import { typed } from "./words.ts";

/** Giờ mở và máu của trùm thứ Bảy và trùm dạo. */
export function BossForm({ version, value }: { version: number; value: Setting<"trum"> }) {
  const [on, setOn] = useState(value.bat);
  const [hours, setHours] = useState(value.gio.join(", "));
  const [roam, setRoam] = useState(value.gio_dao.join(", "));
  const [health, setHealth] = useState(String(Math.round(value.mau * 100)));
  const [good, setGood] = useState(String(Math.round(value.ti_le.tot * 1000) / 10));
  const [rare, setRare] = useState(String(Math.round(value.ti_le.quy * 1000) / 10));
  return (
    <>
      <Paper component="section" withBorder className="panel pad">
      <Switch checked={on} onChange={(e) => setOn(e.target.checked)} label="Bật trùm theo lịch" />
      <SimpleGrid cols={{ base: 1, sm: 2 }} spacing="md">
        <TextInput label="Giờ mở trong ngày" value={hours} onChange={(e) => setHours(e.target.value)} description="Giờ Việt Nam, cách nhau bằng dấu phẩy. Mỗi người chỉ nhận thưởng một lần trong tuần" />
        <TextInput label="Giờ trùm dạo mỗi ngày" value={roam} onChange={(e) => setRoam(e.target.value)} description="Tàn ảnh trùm vòng ngoài, thưởng nhỏ mỗi lượt. Ngày có trùm thứ Bảy thì nghỉ. Để trống là tắt" />
        <TextInput label="Máu trùm (%)" type="number" min={5} max={500} value={health} onChange={(e) => setHealth(e.target.value)} description="100 là như kịch bản, máu tự tính theo số người còn chơi và sức quân trung bình của máy chủ" />
        <TextInput label="Trang bị rớt ra bậc Tốt (%)" type="number" step="any" min={0} max={100} value={good} onChange={(e) => setGood(e.target.value)} description="Phần còn lại sau Tốt và Quý là bậc Thường" />
        <TextInput label="Trang bị rớt ra bậc Quý (%)" type="number" step="any" min={0} max={100} value={rare} onChange={(e) => setRare(e.target.value)} description="Bốn món liền chưa có Quý thì món thứ năm chắc chắn Quý" />
      </SimpleGrid>
      </Paper>
      <SaveBar name="trum" version={version} value={value} draft={{ bat: on, gio: hours.split(",").map(typed), gio_dao: roam.trim() ? roam.split(",").map(typed) : [], mau: typed(health) / 100, ti_le: { tot: typed(good) / 100, quy: typed(rare) / 100 } }} />
    </>
  );
}

/** Gọi thử một trùm ngay bây giờ, để xem trước mà không phải chờ tới thứ Bảy. */
export function BossCallForm({ version }: { version: number }) {
  const [boss, setBoss] = useState<Boss>("tuong_canh_nut");
  const [sure, setSure] = useState(false);
  const [failed, setFailed] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const call = () => start(async () => {
    const result = await changeSetting({ key: "goi_trum", base: version, value: { luc: Date.now(), trum: boss }, note: "" }).catch(() => ({ error: "Mất kết nối. Tải lại trang để xem đã gọi chưa." }));
    setFailed(result?.error ?? null);
    setSure(false);
  });
  return (
    <Paper component="section" withBorder className="panel pad">
      <Title order={2}>Gọi thử một trùm</Title>
      <Text c="dimmed">Trùm hiện trên bản đồ ngay và mở đánh sau {BOSS_RULE.callNotice} phút, kéo dài tối đa {BOSS_RULE.lasts} phút. Người chơi vẫn nhận thưởng thật, nhưng phe không được cộng Điểm Triều.</Text>
      <NativeSelect label="Trùm" w={240} value={boss} onChange={(e) => setBoss(e.target.value as Boss)} data={BOSSES.map((b) => ({ value: b, label: BOSS[b].name }))} />
      <Checkbox checked={sure} onChange={(e) => setSure(e.target.checked)} label="Tôi hiểu mọi người chơi đều thấy trùm này" />
      {failed && <Alert color="red" py={8} role="alert">{failed}</Alert>}
      <Group><Button disabled={!sure || pending} onClick={call}>{pending ? "Đang gọi…" : `Gọi ${BOSS[boss].name}`}</Button></Group>
    </Paper>
  );
}
