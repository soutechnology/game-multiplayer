"use client";

import { Alert, Button, Group, NumberInput, SimpleGrid, Stack, TextInput } from "@mantine/core";
import { useState, useTransition, type FormEvent } from "react";
import { INVITE, InviteCreate } from "@game/shared";
import { Panel } from "../../../lib/ui.tsx";
import { newInvites } from "../../../lib/actions.ts";

export function InviteForm() {
  const [count, setCount] = useState<number | string>(10);
  const [maxUses, setMaxUses] = useState<number | string>(1);
  const [note, setNote] = useState("");
  const [result, setResult] = useState<{ ok: boolean; text: string } | null>(null);
  const [pending, start] = useTransition();

  const submit = (event: FormEvent) => {
    event.preventDefault();
    const body = InviteCreate.safeParse({ count: Number(count), maxUses: Number(maxUses), note });
    if (!body.success) return setResult({ ok: false, text: body.error.issues[0]!.message });
    start(async () => {
      const done = await newInvites(body.data).catch(() => ({ error: "Mất kết nối. Tải lại trang để xem mã đã tạo chưa." }));
      if ("error" in done) return setResult({ ok: false, text: done.error });
      setResult({ ok: true, text: `Đã tạo: ${done.codes.join("  ")}` });
    });
  };

  return (
    <Panel pad>
      <Stack component="form" gap="sm" onSubmit={submit}>
        <SimpleGrid cols={{ base: 1, xs: 3 }} spacing="sm">
          <NumberInput label="Số mã cần tạo" min={1} max={INVITE.maxBatch} allowDecimal={false} allowNegative={false} value={count} onChange={setCount} />
          <NumberInput label="Mỗi mã cho mấy người" min={1} max={INVITE.maxUses} allowDecimal={false} allowNegative={false} value={maxUses} onChange={setMaxUses} />
          <TextInput label="Ghi chú (mời ai)" value={note} maxLength={INVITE.noteLength} onChange={(e) => setNote(e.target.value)} />
        </SimpleGrid>
        {result && <Alert color={result.ok ? "teal" : "red"} py={8} role="alert">{result.text}</Alert>}
        <Group><Button type="submit" disabled={pending}>{pending ? "Đang tạo…" : "Tạo mã mời"}</Button></Group>
      </Stack>
    </Panel>
  );
}
