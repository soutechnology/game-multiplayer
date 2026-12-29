"use client";

import { Alert, Button, Checkbox, Group, Paper, Text, TextInput, Title } from "@mantine/core";
import { useState, useTransition } from "react";
import { MAX_SETTING_DAYS } from "@game/shared";
import { skipToDay } from "../../../lib/actions.ts";

/** Cho máy chủ già đi ngay, để thử các vùng và sự kiện mở muộn. */
export function SkipDayForm({ today }: { today: number }) {
  const [text, setText] = useState("");
  const [sure, setSure] = useState(false);
  const [failed, setFailed] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const day = Number(text);
  const valid = Number.isInteger(day) && day > today && day <= MAX_SETTING_DAYS;
  const skip = () => start(async () => {
    const result = await skipToDay(day).catch(() => ({ error: "Mất kết nối. Tải lại trang để xem đã tua chưa." }));
    setFailed(result?.error ?? null);
    setSure(false);
    if (!result) setText("");
  });
  return (
    <Paper component="section" withBorder className="panel pad">
      <Title order={2}>Tua ngày</Title>
      <Text c="dimmed">Dùng để thử game. Máy chủ nhảy ngay tới ngày bạn chọn: vùng tới hạn thì mở, thiên tai, trùm và sự kiện tính theo ngày mới. Nhà đang xây, quân đang đi và tài nguyên không nhanh thêm. Không tua lùi lại được. Chỉ tua thế giới đang chọn.</Text>
      <TextInput label="Tua tới ngày thứ" type="number" w={220} min={today + 1} max={MAX_SETTING_DAYS} value={text} onChange={(e) => { setText(e.target.value); setSure(false); }} description={`Hôm nay là ngày thứ ${today}`} />
      <Checkbox checked={sure} onChange={(e) => setSure(e.target.checked)} label="Tôi hiểu không tua lùi lại được" />
      {failed && <Alert color="red" py={8} role="alert">{failed}</Alert>}
      <Group><Button disabled={!valid || !sure || pending} onClick={skip}>{pending ? "Đang tua…" : "Tua ngày"}</Button></Group>
    </Paper>
  );
}
