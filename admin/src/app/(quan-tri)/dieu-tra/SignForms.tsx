"use client";

import { Alert, Button, Group, TextInput } from "@mantine/core";
import { useState, useTransition } from "react";
import { closeSigns, scanSigns } from "../../../lib/actions.ts";
import { LinkButton } from "../../../lib/ui.tsx";

const LOST = { error: "Mất kết nối. Tải lại trang rồi thử lại." };

export function ScanButton() {
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const scan = () => start(async () => setError((await scanSigns().catch(() => LOST))?.error ?? null));
  return <div><Button variant="default" disabled={pending} onClick={scan}>{pending ? "Đang dò…" : "Dò lại ngay"}</Button>{error && <Alert color="red" py={8} mt={6} role="alert">{error}</Alert>}</div>;
}

export function CloseForm({ ids, playerId, other, inBook = false }: { ids: string[]; /** Đang đứng ở sổ của người này. */ inBook?: boolean; playerId: string; other: { id: string; name: string } | null }) {
  const [asking, setAsking] = useState(false);
  const [note, setNote] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const send = () => start(async () => setError((await closeSigns(ids, note).catch(() => LOST))?.error ?? null));
  return (
    <>
      {asking && <TextInput label="Ghi lại kết quả xem, để lần sau còn nhớ" value={note} onChange={(e) => setNote(e.target.value)} maxLength={200} placeholder="Ví dụ: hai anh em chung nhà, không sao" autoFocus />}
      {error && <Alert color="red" py={8} role="alert">{error}</Alert>}
      <Group gap="xs">
        {asking ? (
          <><Button disabled={pending} onClick={send}>Lưu, đã xem xong</Button><Button variant="default" disabled={pending} onClick={() => setAsking(false)}>Thôi</Button></>
        ) : (
          <>
            {!inBook && <LinkButton href={`/nguoi-choi/${playerId}/so`} variant="filled">Xem sổ của cải</LinkButton>}
            {other && <LinkButton href={`/nguoi-choi/${other.id}/so`}>Sổ của {other.name}</LinkButton>}
            <LinkButton href={`/nguoi-choi/${playerId}`}>Khóa hoặc cấm chat</LinkButton>
            <Button variant="default" onClick={() => setAsking(true)}>Đã xem xong…</Button>
          </>
        )}
      </Group>
    </>
  );
}
