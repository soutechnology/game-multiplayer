"use client";

import { Paper, SimpleGrid, Switch, TextInput } from "@mantine/core";
import { useState } from "react";
import { MAX_AID_FEE, MAX_MARKS, type Setting } from "@game/shared";
import { SaveBar } from "./SaveBar.tsx";
import { typed } from "./words.ts";

export function AidForm({ version, value }: { version: number; value: Setting<"vien_tro"> }) {
  const [on, setOn] = useState(value.bat);
  const [fee, setFee] = useState(String(Math.round(value.fee * 1_000) / 10));
  const [marks, setMarks] = useState(String(value.marks));
  const draft = { bat: on, fee: typed(fee) / 100, marks: typed(marks) };

  return (
    <>
      <Paper component="section" withBorder className="panel pad">
      <Switch label="Cho đồng minh gửi tài nguyên, không giới hạn số lượng" checked={on} onChange={(e) => setOn(e.currentTarget.checked)} mb="md" />
      <SimpleGrid cols={{ base: 1, sm: 2 }} spacing="md">
        <TextInput label="Hao dọc đường, %" type="number" min={0} max={MAX_AID_FEE * 100} step="any" value={fee} onChange={(e) => setFee(e.target.value)}
          description={draft.fee >= 0 && draft.fee <= MAX_AID_FEE ? `Gửi 1.000 thì tới ${new Intl.NumberFormat("vi-VN").format(Math.floor(1_000 * (1 - draft.fee)))}` : undefined} />
        <TextInput label="Bậc Trại mấy mới được gửi" type="number" min={0} max={MAX_MARKS} value={marks} onChange={(e) => setMarks(e.target.value)} description="Tính theo Bậc Trại của người gửi" />
      </SimpleGrid>
      </Paper>
      <SaveBar name="vien_tro" version={version} value={value} draft={draft} />
    </>
  );
}
