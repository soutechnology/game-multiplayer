"use client";

import { Alert, Button, Checkbox, Group, NativeSelect, Paper, Text, TextInput, Title } from "@mantine/core";
import { useState, useTransition } from "react";
import { MAX_SETTING_DAYS, type WorldRow } from "@game/shared";
import { skipToDay } from "../../../lib/actions.ts";

/** Cho máy chủ già đi ngay, để thử các vùng và sự kiện mở muộn. */
export function SkipDayForm({ worlds, viewing }: { worlds: readonly WorldRow[]; viewing: number }) {
  const [picked, setPicked] = useState(viewing);
  const chosen = worlds.find((w) => w.world === picked) ?? worlds[0]!;
  const today = chosen.day;
  const [text, setText] = useState("");
  const [sure, setSure] = useState(false);
  const [failed, setFailed] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const day = Number(text);
  const valid = today > 0 && Number.isInteger(day) && day > today && day <= MAX_SETTING_DAYS;
  const skip = () => start(async () => {
    const result = await skipToDay(chosen.world, day).catch(() => ({ error: "Mất kết nối. Tải lại trang để xem đã tua chưa." }));
    setFailed(result?.error ?? null);
    setSure(false);
    if (!result) setText("");
  });
  return (
    <Paper component="section" withBorder className="panel pad">
      <Title order={2}>Tua ngày</Title>
      <Text c="dimmed">Dùng để thử game. Thế giới bạn chọn nhảy ngay tới ngày bạn chọn: vùng tới hạn thì mở, thiên tai, trùm và sự kiện tính theo ngày mới. Nhà đang xây, quân đang đi và tài nguyên không nhanh thêm. Không tua lùi lại được. Các thế giới khác giữ nguyên.</Text>
      <NativeSelect label="Thế giới cần tua" w={220} value={chosen.world} onChange={(e) => { setPicked(Number(e.target.value)); setText(""); setSure(false); setFailed(null); }}
        data={worlds.map((w) => ({ value: String(w.world), label: `Thế giới ${w.world}${!w.up ? " (đang ngừng)" : w.day ? ` (ngày ${w.day})` : " (chưa mở)"}`, disabled: !w.up }))} />
      <TextInput label="Tua tới ngày thứ" type="number" w={220} min={today + 1} max={MAX_SETTING_DAYS} value={text} onChange={(e) => { setText(e.target.value); setSure(false); }} description={today ? `Thế giới ${chosen.world} đang ở ngày thứ ${today}` : "Thế giới này chưa mở"} />
      <Checkbox checked={sure} onChange={(e) => setSure(e.target.checked)} label={`Tôi hiểu Thế giới ${chosen.world} không tua lùi lại được`} />
      {failed && <Alert color="red" py={8} role="alert">{failed}</Alert>}
      <Group><Button disabled={!valid || !sure || pending} onClick={skip}>{pending ? "Đang tua…" : "Tua ngày"}</Button></Group>
    </Paper>
  );
}
