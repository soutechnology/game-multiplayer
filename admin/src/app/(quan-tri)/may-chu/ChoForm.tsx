"use client";

import { Paper, SimpleGrid, TextInput } from "@mantine/core";
import { useState } from "react";
import { MAX_TRADE_FEE, type Setting } from "@game/shared";
import { SaveBar } from "./SaveBar.tsx";
import { typed } from "./words.ts";

export function ChoForm({ version, value }: { version: number; value: Setting<"cho"> }) {
  const [phi, setPhi] = useState(String(Math.round(value.phi * 1_000) / 10));
  const draft = { phi: typed(phi) / 100 };

  return (
    <>
      <Paper component="section" withBorder className="panel pad">
        <SimpleGrid cols={{ base: 1, sm: 3 }} spacing="md">
          <TextInput label="Phí chợ, %" type="number" min={0} max={MAX_TRADE_FEE * 100} step="any" value={phi} onChange={(e) => setPhi(e.target.value)}
            description={draft.phi >= 0 && draft.phi <= MAX_TRADE_FEE ? `Đổi lấy 1.000 thì về kho ${new Intl.NumberFormat("vi-VN").format(Math.floor(1_000 * (1 - draft.phi)))}` : undefined} />
        </SimpleGrid>
      </Paper>
      <SaveBar name="cho" version={version} value={value} draft={draft} />
    </>
  );
}
