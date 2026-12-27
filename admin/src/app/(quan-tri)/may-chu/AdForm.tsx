"use client";

import { Paper, SimpleGrid, Switch, TextInput } from "@mantine/core";
import { useState } from "react";
import { FLAME_NAME, type Setting } from "@game/shared";
import { SaveBar } from "./SaveBar.tsx";
import { typed } from "./words.ts";

const FIELDS = [
  ["moi_lan", `${FLAME_NAME} mỗi lượt xem`], ["toi_da_ngay", "Số lượt mỗi ngày"], ["cach_phut", "Hai lượt cách nhau, phút"], ["kho", "Giữ nhiều nhất"],
  ["phut", `Một ${FLAME_NAME} rút mấy phút`], ["nghien_cuu", "Một Lửa trả mấy chuyến khi học, 0 là tắt"], ["mau_tuong", "Một Lửa hồi mấy máu tướng, 0 là tắt"],
] as const;

export function AdForm({ version, value }: { version: number; value: Setting<"quang_cao"> }) {
  const [on, setOn] = useState(value.bat);
  const [text, setText] = useState(() => ({
    ...Object.fromEntries(FIELDS.map(([k]) => [k, String(value[k])])) as Record<(typeof FIELDS)[number][0], string>,
    su_thi: String(value.hoi_sinh.su_thi), huyen_thoai: String(value.hoi_sinh.huyen_thoai),
  }));
  const draft = {
    bat: on, ...Object.fromEntries(FIELDS.map(([k]) => [k, typed(text[k])])) as Record<(typeof FIELDS)[number][0], number>,
    hoi_sinh: { su_thi: typed(text.su_thi), huyen_thoai: typed(text.huyen_thoai) },
  };
  const input = (key: keyof typeof text, label: string) => <TextInput key={key} label={label} type="number" min={0} value={text[key]} onChange={(e) => setText({ ...text, [key]: e.target.value })} />;

  return (
    <>
      <Paper component="section" withBorder className="panel pad">
        <Switch label="Cho người chơi xem quảng cáo để nhận" checked={on} onChange={(e) => setOn(e.currentTarget.checked)} mb="md" />
        <SimpleGrid cols={{ base: 1, sm: 3 }} spacing="md">
          {FIELDS.map(([key, label]) => input(key, label))}
          {input("su_thi", "Gọi lại tướng sử thi, 0 là tắt")}
          {input("huyen_thoai", "Gọi lại tướng huyền thoại, 0 là tắt")}
        </SimpleGrid>
      </Paper>
      <SaveBar name="quang_cao" version={version} value={value} draft={draft} />
    </>
  );
}
