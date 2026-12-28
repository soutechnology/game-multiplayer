"use client";

import { Paper, SimpleGrid, TextInput } from "@mantine/core";
import { useState } from "react";
import { MAX_TITHE, type Setting } from "@game/shared";
import { SaveBar } from "./SaveBar.tsx";
import { typed } from "./words.ts";

export function TitheForm({ version, value }: { version: number; value: Setting<"lien_minh"> }) {
  const [phan, setPhan] = useState(String(Math.round(value.phan * 1_000) / 10));
  const draft = { phan: typed(phan) / 100 };

  return (
    <>
      <Paper component="section" withBorder className="panel pad">
        <SimpleGrid cols={{ base: 1, sm: 3 }} spacing="md">
          <TextInput label="Liên minh được hưởng, %" type="number" min={0} max={MAX_TITHE * 100} step="any" value={phan} onChange={(e) => setPhan(e.target.value)}
            description={draft.phan >= 0 && draft.phan <= MAX_TITHE ? `Khai thác 1.000 thì kho liên minh được ${new Intl.NumberFormat("vi-VN").format(Math.floor(1_000 * draft.phan))}` : undefined} />
        </SimpleGrid>
      </Paper>
      <SaveBar name="lien_minh" version={version} value={value} draft={draft} />
    </>
  );
}
