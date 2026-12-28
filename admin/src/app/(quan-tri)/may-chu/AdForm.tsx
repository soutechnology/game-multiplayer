"use client";

import { Paper, SimpleGrid, Switch, Text, TextInput } from "@mantine/core";
import { useState } from "react";
import { RESOURCES, RESOURCE_NAME, type Bag, type Setting } from "@game/shared";
import { SaveBar } from "./SaveBar.tsx";
import { typed } from "./words.ts";

const asText = (bag: Bag) => Object.fromEntries(RESOURCES.map((r) => [r, String(bag[r])])) as Record<keyof Bag, string>;
const asBag = (text: Record<keyof Bag, string>) => Object.fromEntries(RESOURCES.map((r) => [r, typed(text[r])])) as Bag;

export function AdForm({ version, value }: { version: number; value: Setting<"quang_cao"> }) {
  const [on, setOn] = useState(value.bat);
  const [views, setViews] = useState(String(value.toi_da_ngay));
  const [wait, setWait] = useState(String(value.cach_phut));
  const [minutes, setMinutes] = useState(() => asText(value.san_xuat));
  const [floor, setFloor] = useState(() => asText(value.toi_thieu));
  // Giá dùng Lửa Thiêng không chỉnh ở đây vì không còn được phát, giữ nguyên số đang có.
  const draft = { ...value, bat: on, toi_da_ngay: typed(views), cach_phut: typed(wait), san_xuat: asBag(minutes), toi_thieu: asBag(floor) };

  return (
    <>
      <Paper component="section" withBorder className="panel pad">
        <Switch label="Cho người chơi xem quảng cáo để nhận" checked={on} onChange={(e) => setOn(e.currentTarget.checked)} mb="md" />
        <SimpleGrid cols={{ base: 1, sm: 2 }} spacing="md">
          <TextInput label="Số lượt mỗi ngày" type="number" min={0} value={views} onChange={(e) => setViews(e.target.value)} />
          <TextInput label="Hai lượt cách nhau, phút" type="number" min={0} value={wait} onChange={(e) => setWait(e.target.value)} />
        </SimpleGrid>
        <Text size="sm" mt="md" mb="xs">Mỗi lượt hợp lệ tặng 1 Thẻ đổi tên và số phút sản lượng của chính trại người xem, không dưới mức tối thiểu. Để cả hai ô là 0 thì không tặng loại đó.</Text>
        <SimpleGrid cols={{ base: 1, sm: 2 }} spacing="sm">
          {RESOURCES.flatMap((r) => [
            <TextInput key={`p${r}`} label={`${RESOURCE_NAME[r]}: số phút sản lượng`} type="number" min={0} value={minutes[r]} onChange={(e) => setMinutes({ ...minutes, [r]: e.target.value })} />,
            <TextInput key={`m${r}`} label={`${RESOURCE_NAME[r]}: tối thiểu`} type="number" min={0} value={floor[r]} onChange={(e) => setFloor({ ...floor, [r]: e.target.value })} />,
          ])}
        </SimpleGrid>
      </Paper>
      <SaveBar name="quang_cao" version={version} value={value} draft={draft} />
    </>
  );
}
