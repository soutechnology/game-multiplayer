"use client";

import { Button, Group, Paper, SimpleGrid, TextInput } from "@mantine/core";
import { useState } from "react";
import { CRAFT, CRAFTS, DEED, DEEDS, DEFAULT_CRAFT_RULES, type Deed, type Setting } from "@game/shared";
import { SaveBar } from "./SaveBar.tsx";
import { typed } from "./words.ts";

type Rules = Setting<"nghe">;
/** Phần trăm viết trong ô nhập, không để lộ sai số của số thực. */
const percent = (n: number) => String(Math.round(n * 1e6) / 1e4);
const texts = (rules: Rules) => ({
  points: Object.fromEntries(DEEDS.map((d) => [d, String(rules.points[d])])) as Record<Deed, string>,
  daily: String(rules.daily), markPoints: percent(rules.markPoints), markCost: percent(rules.markCost),
});

export function CraftForm({ version, value }: { version: number; value: Rules }) {
  const [text, setText] = useState(texts(value));
  const draft: Rules = {
    points: Object.fromEntries(DEEDS.map((d) => [d, typed(text.points[d])])) as Rules["points"],
    daily: typed(text.daily), markPoints: typed(text.markPoints) / 100, markCost: typed(text.markCost) / 100,
  };
  return (
    <>
      <Paper component="section" withBorder className="panel pad">
      <SimpleGrid cols={{ base: 1, sm: 3 }} spacing="md">
        <TextInput label="Điểm tính đủ mỗi nghề mỗi ngày" type="number" min={10} max={10_000} value={text.daily} onChange={(e) => setText({ ...text, daily: e.target.value })} description="Chừng ấy điểm nữa tính một nửa, sau đó thôi" />
        <TextInput label="Điểm để lên Bậc Trại, %" type="number" min={10} max={1_000} step="any" value={text.markPoints} onChange={(e) => setText({ ...text, markPoints: e.target.value })} description="100 là như thiết kế, 50 là nhanh gấp đôi" />
        <TextInput label="Tài nguyên để lên Bậc Trại, %" type="number" min={10} max={1_000} step="any" value={text.markCost} onChange={(e) => setText({ ...text, markCost: e.target.value })} />
      </SimpleGrid>
      {CRAFTS.map((c) => (
        <details key={c} className="box">
          <summary>Điểm của nghề {CRAFT[c].name}</summary>
          <SimpleGrid cols={{ base: 1, sm: 3 }} spacing="md">
            {DEEDS.filter((d) => DEED[d].craft === c).map((d) => (
              <TextInput key={d} label={DEED[d].name} type="number" min={0} max={1_000} step="any" value={text.points[d]} onChange={(e) => setText({ ...text, points: { ...text.points, [d]: e.target.value } })} />
            ))}
          </SimpleGrid>
        </details>
      ))}
      <Group><Button variant="default" onClick={() => setText(texts(DEFAULT_CRAFT_RULES))}>Điền số mặc định</Button></Group>
      </Paper>
      <SaveBar name="nghe" version={version} value={value} draft={draft} />
    </>
  );
}
