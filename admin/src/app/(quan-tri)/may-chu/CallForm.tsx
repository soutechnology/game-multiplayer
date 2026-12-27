"use client";

import { Alert, Button, Checkbox, Group, NativeSelect, Paper, Text, Title } from "@mantine/core";
import { useState, useTransition } from "react";
import { DISASTER, DISASTERS, NATURE, type Disaster } from "@game/shared";
import { changeSetting } from "../../../lib/actions.ts";

/** Gọi thử một đợt thiên tai ngay bây giờ, để xem trước mà không phải chờ tới thứ Tư. */
export function CallForm({ version }: { version: number }) {
  const [kind, setKind] = useState<Disaster>("lu_tuyet_tan");
  const [level, setLevel] = useState(1);
  const [sure, setSure] = useState(false);
  const [failed, setFailed] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const call = () => start(async () => {
    const result = await changeSetting({ key: "goi_thien_tai", base: version, value: { luc: Date.now(), loai: kind, cap: level }, note: "" }).catch(() => ({ error: "Mất kết nối. Tải lại trang để xem đã gọi chưa." }));
    setFailed(result?.error ?? null);
    setSure(false);
  });
  return (
    <Paper component="section" withBorder className="panel pad">
      <Title order={2}>Gọi thử một đợt thiên tai</Title>
      <Text c="dimmed">Còi báo kêu ngay, {NATURE.callNotice} phút sau thiên tai ập tới và kéo dài {NATURE.callLasts} phút, trên cả bản đồ và kèm bão biển. Đây là thiên tai thật: ai không phòng sẽ mất tài nguyên, kể cả người mới.</Text>
      <Group gap="sm">
        <NativeSelect label="Loại" w={220} value={kind} onChange={(e) => setKind(e.target.value as Disaster)} data={DISASTERS.map((d) => ({ value: d, label: DISASTER[d].name }))} />
        <NativeSelect label="Cấp" w={120} value={level} onChange={(e) => setLevel(Number(e.target.value))} data={[1, 2, 3].map((n) => ({ value: String(n), label: `Cấp ${n}` }))} />
      </Group>
      <Checkbox checked={sure} onChange={(e) => setSure(e.target.checked)} label="Tôi hiểu mọi người chơi đều bị ảnh hưởng" />
      {failed && <Alert color="red" py={8} role="alert">{failed}</Alert>}
      <Group><Button disabled={!sure || pending} onClick={call}>{pending ? "Đang gọi…" : `Gọi ${DISASTER[kind].name} cấp ${level}`}</Button></Group>
    </Paper>
  );
}
