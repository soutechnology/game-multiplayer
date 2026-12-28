"use client";

import { Alert, Button, Group, NumberInput, SimpleGrid, Stack, TextInput } from "@mantine/core";
import { useState, useTransition, type FormEvent } from "react";
import { COUPON, CouponCreate } from "@game/shared";
import { ItemPicker, pickedItems, type Picked } from "../../../lib/ItemPicker.tsx";
import { Panel } from "../../../lib/ui.tsx";
import { newCoupon } from "../../../lib/actions.ts";

export function CouponForm() {
  const [code, setCode] = useState("");
  const [picked, setPicked] = useState<Picked>({});
  const [maxUses, setMaxUses] = useState<number | string>(1000);
  const [days, setDays] = useState<number | string>(30);
  const [note, setNote] = useState("");
  const [result, setResult] = useState<{ ok: boolean; text: string } | null>(null);
  const [pending, start] = useTransition();

  const submit = (event: FormEvent) => {
    event.preventDefault();
    const body = CouponCreate.safeParse({
      code, note, maxUses: Number(maxUses), expiresAt: Date.now() + Number(days) * 86_400_000,
      items: pickedItems(picked),
    });
    if (!body.success) return setResult({ ok: false, text: body.error.issues[0]!.message });
    start(async () => {
      const done = await newCoupon(body.data).catch(() => ({ error: "Mất kết nối. Tải lại trang để xem mã đã tạo chưa." }));
      if ("error" in done) return setResult({ ok: false, text: done.error });
      setResult({ ok: true, text: `Đã tạo mã ${done.code}.` });
      setCode("");
      setPicked({});
    });
  };

  return (
    <Panel pad>
      <Stack component="form" gap="sm" onSubmit={submit}>
        <ItemPicker picked={picked} onChange={setPicked} />
        <SimpleGrid cols={{ base: 1, xs: 3 }} spacing="sm">
          <TextInput label="Mã (bỏ trống để tự sinh)" value={code} maxLength={COUPON.maxLength} onChange={(e) => setCode(e.target.value.toUpperCase())} placeholder="TETVUIVE" />
          <NumberInput label="Số lượt nhận" min={1} max={COUPON.maxUses} allowDecimal={false} allowNegative={false} value={maxUses} onChange={setMaxUses} />
          <NumberInput label="Dùng được trong (ngày)" min={1} max={3650} allowDecimal={false} allowNegative={false} value={days} onChange={setDays} />
        </SimpleGrid>
        <TextInput label="Lời nhắn cho người chơi (không bắt buộc)" value={note} maxLength={COUPON.noteLength} onChange={(e) => setNote(e.target.value)} />
        {result && <Alert color={result.ok ? "teal" : "red"} py={8} role="alert">{result.text}</Alert>}
        <Group><Button type="submit" disabled={pending}>{pending ? "Đang tạo…" : "Tạo mã"}</Button></Group>
      </Stack>
    </Panel>
  );
}
