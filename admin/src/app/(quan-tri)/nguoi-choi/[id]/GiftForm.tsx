"use client";

import Image from "next/image";
import { Alert, Button, Group, SimpleGrid, Stack, Text, TextInput } from "@mantine/core";
import { useState, useTransition, type FormEvent } from "react";
import { GIFT, GiftBody, RESOURCES, RESOURCE_NAME, type Resource } from "@game/shared";
import { Dialog } from "../../../../lib/Dialog.tsx";
import { give } from "../../../../lib/actions.ts";
import { giftText, num } from "../../../../lib/format.ts";
import { ICON } from "../../../../lib/icons.ts";

type Field = Resource | "minutes";
const FIELDS: readonly { key: Field; label: string }[] = [...RESOURCES.map((key) => ({ key, label: RESOURCE_NAME[key] })), { key: "minutes", label: "Phút rút ngắn" }];
const EMPTY: Record<Field, string> = { luong: "", go: "", da: "", quang: "", minutes: "" };

export function GiftForm({ playerId, name, id, onClose, onDone }: { playerId: string; name: string; id: string; onClose: () => void; onDone: (text: string, nextId: string) => void }) {
  const [amounts, setAmounts] = useState(EMPTY);
  const [note, setNote] = useState("");
  const [reason, setReason] = useState("");
  const [checking, setChecking] = useState<GiftBody | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();

  const type = (key: Field, text: string) => {
    const digits = text.replace(/\D/g, "").slice(0, 9);
    setAmounts((a) => ({ ...a, [key]: digits && num(Number(digits)) }));
  };
  const check = (event: FormEvent) => {
    event.preventDefault();
    const value = (key: Field) => Number(amounts[key].replace(/\D/g, ""));
    const gift = GiftBody.safeParse({ id, note, reason, minutes: value("minutes"), bag: Object.fromEntries(RESOURCES.filter(value).map((r) => [r, value(r)])) });
    setError(gift.success ? null : gift.error.issues[0]!.message);
    setChecking(gift.data ?? null);
  };
  const send = (gift: GiftBody) => start(async () => {
    const result = await give(playerId, gift).catch(() => ({ error: "Mất kết nối. Bấm tặng lại với cùng nội dung thì cũng chỉ cộng một lần." }));
    if ("error" in result) setError(result.error);
    else onDone(`Đã tặng ${name}: ${giftText(gift.bag, gift.minutes)}.`, result.nextId);
  });

  return (
    <Dialog title={checking ? `Kiểm tra lại quà cho ${name}` : `Tặng quà cho ${name}`} busy={pending} onClose={onClose}>
      {checking ? (
        <>
          <dl className="confirm">
            <dt>Cộng</dt><dd><strong>{giftText(checking.bag, checking.minutes)}</strong></dd>
            <dt>Lời nhắn</dt><dd>{checking.note || "Dùng lời nhắn có sẵn"}</dd>
            <dt>Lý do</dt><dd>{checking.reason}</dd>
          </dl>
          <Alert color="yellow" py={8}>Quà vào trại ngay và không lấy lại được.</Alert>
          {error && <Alert color="red" py={8} role="alert">{error}</Alert>}
          <Group gap="xs">
            <Button disabled={pending} onClick={() => send(checking)}>{pending ? "Đang tặng…" : "Tặng ngay"}</Button>
            <Button variant="default" disabled={pending} onClick={() => { setChecking(null); setError(null); }}>Sửa lại</Button>
          </Group>
        </>
      ) : (
        <Stack component="form" gap="sm" onSubmit={check}>
          <SimpleGrid cols={{ base: 2, xs: 3 }} spacing="sm">
            {FIELDS.map(({ key, label }) => (
              <TextInput key={key} label={<Text span inherit className="with-icon"><Image src={ICON[key]} alt="" width={18} height={18} unoptimized />{label}</Text>} inputMode="numeric" autoComplete="off" placeholder="0" value={amounts[key]} onChange={(e) => type(key, e.target.value)} />
            ))}
          </SimpleGrid>
          <TextInput label="Lý do tặng (chỉ quản trị viên thấy)" value={reason} maxLength={GIFT.noteLength} onChange={(e) => setReason(e.target.value)} placeholder="Đền bù lỗi mất chuyến hàng" />
          <TextInput label="Lời nhắn cho người chơi (không bắt buộc)" value={note} maxLength={GIFT.noteLength} onChange={(e) => setNote(e.target.value)} placeholder="Cảm ơn bạn đã báo lỗi!" />
          {error && <Alert color="red" py={8} role="alert">{error}</Alert>}
          <Group gap="xs"><Button type="submit">Xem lại trước khi tặng</Button><Button variant="default" onClick={onClose}>Thôi</Button></Group>
        </Stack>
      )}
    </Dialog>
  );
}
