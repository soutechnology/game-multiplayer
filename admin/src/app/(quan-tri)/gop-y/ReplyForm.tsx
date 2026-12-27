"use client";

import { Alert, Button, Group, Stack, Textarea } from "@mantine/core";
import { useState, useTransition, type FormEvent } from "react";
import { answerFeedback } from "../../../lib/actions.ts";

export function ReplyForm({ id }: { id: string }) {
  const [reply, setReply] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const submit = (event: FormEvent) => {
    event.preventDefault();
    start(async () => {
      const result = await answerFeedback(id, { reply }).catch(() => ({ error: "Mất kết nối. Tải lại trang rồi thử lại." }));
      setError(result?.error ?? null);
    });
  };
  return (
    <Stack component="form" gap="sm" onSubmit={submit}>
      <Textarea label="Trả lời (không bắt buộc)" autosize minRows={2} maxLength={500} placeholder="Người gửi đọc được trong Nhật ký của game" value={reply} onChange={(e) => setReply(e.target.value)} />
      {error && <Alert color="red" py={8} role="alert">{error}</Alert>}
      <Group><Button type="submit" variant={reply.trim() ? "filled" : "default"} disabled={pending}>{reply.trim() ? "Trả lời và đóng" : "Đóng, không trả lời"}</Button></Group>
    </Stack>
  );
}
