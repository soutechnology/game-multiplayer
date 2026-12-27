"use client";

import { Paper, SimpleGrid, Switch, TextInput } from "@mantine/core";
import { useState } from "react";
import { MAX_PASS_CREW, MAX_PASS_MINUTES, PASS_NAME, RINGS, type Ring, type Setting } from "@game/shared";
import { SaveBar } from "./SaveBar.tsx";

const number = (text: string) => (text.trim() === "" ? NaN : Number(text));

export function PassForm({ version, value }: { version: number; value: Setting<"cua_ai"> }) {
  const [on, setOn] = useState(value.bat);
  const [hours, setHours] = useState(value.khung_gio);
  const [crew, setCrew] = useState(String(value.nguoi));
  const [text, setText] = useState(Object.fromEntries(RINGS.map((r) => [r, String(value.phut[r])])) as Record<Ring, string>);
  const phut = Object.fromEntries(RINGS.map((r) => [r, number(text[r])])) as Setting<"cua_ai">["phut"];

  return (
    <>
      <Paper component="section" withBorder className="panel pad">
        <Switch label="Hội phải công ải thì phe mới vào được vùng giữa" checked={on} onChange={(e) => setOn(e.currentTarget.checked)} />
        <Switch label="Chỉ công được trong Khung Giờ Chiến (tối thứ Ba, thứ Năm, Chủ nhật)" checked={hours} onChange={(e) => setHours(e.currentTarget.checked)} />
        <TextInput label="Ít nhất mấy người cùng công" type="number" min={1} max={MAX_PASS_CREW} value={crew} onChange={(e) => setCrew(e.target.value)} />
        <SimpleGrid cols={{ base: 1, sm: 3 }} spacing="md">
          {RINGS.map((r) => (
            <TextInput key={r} label={`${PASS_NAME[r]}: cổng bền mấy phút`} type="number" min={1} max={MAX_PASS_MINUTES} value={text[r]} onChange={(e) => setText({ ...text, [r]: e.target.value })} />
          ))}
        </SimpleGrid>
      </Paper>
      <SaveBar name="cua_ai" version={version} value={value} draft={{ bat: on, nguoi: number(crew), khung_gio: hours, phut }} warning={null} />
    </>
  );
}
