"use client";

import { Alert, Button, Group, Stack, Text, Textarea } from "@mantine/core";
import { useState, useTransition } from "react";
import { AnnouncementBody, CHAT, type AnnouncementResult } from "@game/shared";
import { Dialog } from "../../../lib/Dialog.tsx";
import { Panel } from "../../../lib/ui.tsx";
import { announce, retract } from "../../../lib/actions.ts";

const missedText = ({ missed }: AnnouncementResult) => `Thế giới ${missed.join(", ")} chưa nhận được.`;
const LOST = { error: "Mất kết nối. Tải lại trang để xem đã xong chưa." };

export function AnnounceForm() {
  const [text, setText] = useState("");
  /** Mã của lần gửi này: gửi lại sau khi hụt thì không thành hai thông báo. */
  const [id, setId] = useState<string | null>(null);
  const [confirming, setConfirming] = useState(false);
  const [result, setResult] = useState<{ ok: boolean; text: string } | null>(null);
  const [pending, start] = useTransition();

  const send = () => start(async () => {
    const sending = id ?? crypto.randomUUID();
    setId(sending);
    const done = await announce({ id: sending, text }).catch(() => LOST);
    setConfirming(false);
    if ("error" in done) return setResult({ ok: false, text: done.error });
    if (done.missed.length) return setResult({ ok: false, text: `${missedText(done)} Bấm gửi lại để thử tiếp.` });
    setResult({ ok: true, text: "Đã gửi tới người chơi." });
    setText("");
    setId(null);
  });

  return (
    <Panel pad>
      <Stack component="form" gap="sm" onSubmit={(e) => {
        e.preventDefault();
        const body = AnnouncementBody.shape.text.safeParse(text);
        if (!body.success) return setResult({ ok: false, text: body.error.issues[0]!.message });
        setResult(null);
        setConfirming(true);
      }}>
        <Textarea label="Nội dung" description={`Tối đa ${CHAT.noticeLength} ký tự`} autosize minRows={3} maxLength={CHAT.noticeLength} value={text}
          onChange={(e) => { setText(e.target.value); setId(null); }} placeholder="Ví dụ: 22 giờ tối nay máy chủ bảo trì khoảng 15 phút." />
        {result && <Alert color={result.ok ? "teal" : "red"} py={8} role="alert">{result.text}</Alert>}
        <Group><Button type="submit" disabled={pending || !text.trim()}>Gửi thông báo</Button></Group>
      </Stack>
      {confirming && (
        <Dialog title="Gửi cho toàn bộ người chơi?" busy={pending} onClose={() => setConfirming(false)}>
          <Text>{text.trim()}</Text>
          <Group>
            <Button onClick={send} disabled={pending}>{pending ? "Đang gửi…" : "Gửi ngay"}</Button>
            <Button variant="default" onClick={() => setConfirming(false)} disabled={pending}>Sửa lại</Button>
          </Group>
        </Dialog>
      )}
    </Panel>
  );
}

export function RetractButton({ id }: { id: string }) {
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  return (
    <Stack gap={4} align="flex-end">
      <Button size="xs" variant="default" color="red" disabled={pending} onClick={() => start(async () => {
        const done = await retract(id).catch(() => LOST);
        setError("error" in done ? done.error : done.missed.length ? missedText(done) : null);
      })}>Gỡ</Button>
      {error && <Text c="red">{error}</Text>}
    </Stack>
  );
}
