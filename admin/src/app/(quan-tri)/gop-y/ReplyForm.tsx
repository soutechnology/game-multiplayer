"use client";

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
    <form onSubmit={submit}>
      <label>Trả lời (không bắt buộc)<textarea rows={2} maxLength={500} placeholder="Người gửi đọc được trong Nhật ký của game" value={reply} onChange={(e) => setReply(e.target.value)} /></label>
      {error && <p className="error" role="alert">{error}</p>}
      <div className="buttons"><button className={reply.trim() ? "primary" : ""} disabled={pending}>{reply.trim() ? "Trả lời và đóng" : "Đóng, không trả lời"}</button></div>
    </form>
  );
}
