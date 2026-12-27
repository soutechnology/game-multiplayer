"use client";

import { Paper, SimpleGrid, TextInput } from "@mantine/core";
import { useState } from "react";
import { MAX_AID_FEE, MAX_AID_TRIPS, MAX_MARKS, type Setting } from "@game/shared";
import { SaveBar } from "./SaveBar.tsx";
import { typed } from "./words.ts";

export function AidForm({ version, value }: { version: number; value: Setting<"vien_tro"> }) {
  const [trips, setTrips] = useState(String(value.trips));
  const [fee, setFee] = useState(String(Math.round(value.fee * 1_000) / 10));
  const [marks, setMarks] = useState(String(value.marks));
  const draft = { trips: typed(trips), fee: typed(fee) / 100, marks: typed(marks) };

  return (
    <>
      <Paper component="section" withBorder className="panel pad">
      <SimpleGrid cols={{ base: 1, sm: 3 }} spacing="md">
        <TextInput label="Mỗi ngày nhận tối đa, chuyến" type="number" min={0} max={MAX_AID_TRIPS} step="any" value={trips} onChange={(e) => setTrips(e.target.value)}
          description={draft.trips === 0 ? "Đang tắt viện trợ" : "Để 0 là tắt viện trợ"} />
        <TextInput label="Hao dọc đường, %" type="number" min={0} max={MAX_AID_FEE * 100} step="any" value={fee} onChange={(e) => setFee(e.target.value)}
          description={draft.fee >= 0 && draft.fee <= MAX_AID_FEE ? `Gửi 1.000 thì tới ${new Intl.NumberFormat("vi-VN").format(Math.floor(1_000 * (1 - draft.fee)))}` : undefined} />
        <TextInput label="Bậc Trại mấy mới được gửi" type="number" min={0} max={MAX_MARKS} value={marks} onChange={(e) => setMarks(e.target.value)} description="Tính theo Bậc Trại của người gửi" />
      </SimpleGrid>
      </Paper>
      <SaveBar name="vien_tro" version={version} value={value} draft={draft} />
    </>
  );
}
