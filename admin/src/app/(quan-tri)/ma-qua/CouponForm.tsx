"use client";

import { Alert, Button, Checkbox, Fieldset, Group, NumberInput, SimpleGrid, Stack, TextInput } from "@mantine/core";
import { useState, useTransition, type FormEvent } from "react";
import { COUPON, COUPON_CHOICES, COUPON_GROUPS, CouponCreate, type CouponItem } from "@game/shared";
import { Panel } from "../../../lib/ui.tsx";
import { newCoupon } from "../../../lib/actions.ts";

export function CouponForm() {
  const [code, setCode] = useState("");
  /** Món đã tick và số lượng đang gõ. */
  const [picked, setPicked] = useState<Partial<Record<CouponItem, number | string>>>({});
  const [maxUses, setMaxUses] = useState<number | string>(1000);
  const [days, setDays] = useState<number | string>(30);
  const [note, setNote] = useState("");
  const [result, setResult] = useState<{ ok: boolean; text: string } | null>(null);
  const [pending, start] = useTransition();

  const tick = (id: CouponItem, on: boolean) => setPicked((all) => {
    const { [id]: _, ...rest } = all;
    return on ? { ...rest, [id]: 1 } : rest;
  });
  const submit = (event: FormEvent) => {
    event.preventDefault();
    const body = CouponCreate.safeParse({
      code, note, maxUses: Number(maxUses), expiresAt: Date.now() + Number(days) * 86_400_000,
      items: Object.fromEntries(Object.entries(picked).map(([id, n]) => [id, Number(n)])),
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
        {COUPON_GROUPS.map((group) => (
          <Fieldset key={group} legend={group}>
            <SimpleGrid cols={{ base: 1, xs: 2, md: 3 }} spacing="xs">
              {COUPON_CHOICES.filter((c) => c.group === group).map((c) => (
                <Group key={c.id} gap="xs" justify="space-between" wrap="nowrap" mih={36}>
                  <Checkbox label={c.name} checked={c.id in picked} onChange={(e) => tick(c.id, e.currentTarget.checked)} />
                  {c.id in picked && <NumberInput aria-label={`Số ${c.name}`} w={110} min={1} max={c.max} allowDecimal={false} allowNegative={false} thousandSeparator="." decimalSeparator="," value={picked[c.id]} onChange={(n) => setPicked((all) => ({ ...all, [c.id]: n }))} />}
                </Group>
              ))}
            </SimpleGrid>
          </Fieldset>
        ))}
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
