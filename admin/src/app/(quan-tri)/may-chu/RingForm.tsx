"use client";

import { Button, Group, Paper, SimpleGrid, TextInput } from "@mantine/core";
import { useState } from "react";
import { MAX_SETTING_DAYS, RING, RINGS, SEASON_ONE, type Ring, type Setting } from "@game/shared";
import { SaveBar } from "./SaveBar.tsx";
import { opensIn } from "./words.ts";

const typed = (value: Setting<"ngay_mo_vung">) => Object.fromEntries([...RINGS, "mua" as const].map((r) => [r, String(value[r])])) as Record<Ring | "mua", string>;

export function RingForm({ age, version, value }: { age: number; version: number; value: Setting<"ngay_mo_vung"> }) {
  const [text, setText] = useState(typed(value));
  const draft = Object.fromEntries([...RINGS, "mua" as const].map((r) => [r, text[r].trim() === "" ? NaN : Number(text[r])])) as Setting<"ngay_mo_vung">;
  const opened = (day: number) => age >= day - 1;
  const closing = RINGS.filter((r) => opened(value[r]) && !opened(draft[r])).map((r) => RING[r].name);

  return (
    <>
      <Paper component="section" withBorder className="panel pad">
      <SimpleGrid cols={{ base: 2, sm: 4 }} spacing="md">
        <TextInput label="Mùa dài (ngày)" type="number" min={1} max={MAX_SETTING_DAYS} value={text.mua} onChange={(e) => setText({ ...text, mua: e.target.value })} description={!(draft.mua >= 1) ? "Hãy nhập số ngày" : age >= draft.mua ? "Mùa sẽ kết thúc ngay" : `Còn ${Math.ceil(draft.mua - age)} ngày`} />
        {RINGS.map((r) => (
          <TextInput key={r} label={RING[r].name} type="number" min={1} max={MAX_SETTING_DAYS} value={text[r]} onChange={(e) => setText({ ...text, [r]: e.target.value })} description={opensIn(draft[r], age, "Đang mở")} />
        ))}
      </SimpleGrid>
      <Group><Button variant="default" onClick={() => setText(typed(SEASON_ONE.ngay_mo_vung))}>Điền theo kịch bản mùa 1</Button></Group>
      </Paper>
      <SaveBar name="ngay_mo_vung" version={version} value={value} draft={draft}
        warning={closing.length > 0 ? `${closing.join(", ")} đang mở sẽ đóng lại. Quân và trại đang ở trong đó không bị mất, nhưng không ai đưa quân tới đó được cho tới ngày mở. Vành nào không có trại hay cờ thì biển dâng lại, thuyền và quân ở đó tự lùi về.` : null} />
    </>
  );
}
