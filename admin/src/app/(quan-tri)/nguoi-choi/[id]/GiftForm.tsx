"use client";

import { Alert, Button, Group, Stack, TextInput } from "@mantine/core";
import { useState, useTransition, type FormEvent } from "react";
import { GIFT, GiftBody, splitItems } from "@game/shared";
import { ItemPicker, pickedItems, type Picked } from "../../../../lib/ItemPicker.tsx";
import { Dialog } from "../../../../lib/Dialog.tsx";
import { give } from "../../../../lib/actions.ts";
import { giftText } from "../../../../lib/format.ts";

export function GiftForm({ playerId, name, id, onClose, onDone }: { playerId: string; name: string; id: string; onClose: () => void; onDone: (text: string, nextId: string) => void }) {
  const [picked, setPicked] = useState<Picked>({});
  const [note, setNote] = useState("");
  const [reason, setReason] = useState("");
  const [checking, setChecking] = useState<GiftBody | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();

  const check = (event: FormEvent) => {
    event.preventDefault();
    const { bag, minutes, rest } = splitItems(pickedItems(picked));
    const gift = GiftBody.safeParse({ id, note, reason, bag, minutes, items: rest });
    setError(gift.success ? null : gift.error.issues[0]!.message);
    setChecking(gift.data ?? null);
  };
  const send = (gift: GiftBody) => start(async () => {
    const result = await give(playerId, gift).catch(() => ({ error: "Mất kết nối. Bấm tặng lại với cùng nội dung thì cũng chỉ cộng một lần." }));
    if ("error" in result) setError(result.error);
    else onDone(`Đã tặng ${name}: ${giftText(gift.bag, gift.minutes, gift.items)}.`, result.nextId);
  });

  return (
    <Dialog title={checking ? `Kiểm tra lại quà cho ${name}` : `Tặng quà cho ${name}`} busy={pending} onClose={onClose}>
      {checking ? (
        <>
          <dl className="confirm">
            <dt>Cộng</dt><dd><strong>{giftText(checking.bag, checking.minutes, checking.items)}</strong></dd>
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
          <ItemPicker picked={picked} onChange={setPicked} />
          <TextInput label="Lý do tặng (chỉ quản trị viên thấy)" value={reason} maxLength={GIFT.noteLength} onChange={(e) => setReason(e.target.value)} placeholder="Đền bù lỗi mất chuyến hàng" />
          <TextInput label="Lời nhắn cho người chơi (không bắt buộc)" value={note} maxLength={GIFT.noteLength} onChange={(e) => setNote(e.target.value)} placeholder="Cảm ơn bạn đã báo lỗi!" />
          {error && <Alert color="red" py={8} role="alert">{error}</Alert>}
          <Group gap="xs"><Button type="submit">Xem lại trước khi tặng</Button><Button variant="default" onClick={onClose}>Thôi</Button></Group>
        </Stack>
      )}
    </Dialog>
  );
}
