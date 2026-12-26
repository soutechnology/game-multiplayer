"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { closeSigns, scanSigns } from "../../../lib/actions.ts";

const LOST = { error: "Mất kết nối. Tải lại trang rồi thử lại." };

export function ScanButton() {
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const scan = () => start(async () => setError((await scanSigns().catch(() => LOST))?.error ?? null));
  return <div><button disabled={pending} onClick={scan}>{pending ? "Đang dò…" : "Dò lại ngay"}</button>{error && <p className="error" role="alert">{error}</p>}</div>;
}

export function CloseForm({ ids, playerId, other, inBook = false }: { ids: string[]; /** Đang đứng ở sổ của người này. */ inBook?: boolean; playerId: string; other: { id: string; name: string } | null }) {
  const [asking, setAsking] = useState(false);
  const [note, setNote] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const send = () => start(async () => setError((await closeSigns(ids, note).catch(() => LOST))?.error ?? null));
  return (
    <>
      {asking && <label>Ghi lại kết quả xem, để lần sau còn nhớ<input value={note} onChange={(e) => setNote(e.target.value)} maxLength={200} placeholder="Ví dụ: hai anh em chung nhà, không sao" autoFocus /></label>}
      {error && <p className="error" role="alert">{error}</p>}
      <div className="buttons">
        {asking ? (
          <><button className="primary" disabled={pending} onClick={send}>Lưu, đã xem xong</button><button disabled={pending} onClick={() => setAsking(false)}>Thôi</button></>
        ) : (
          <>
            {!inBook && <Link className="button primary" href={`/nguoi-choi/${playerId}/so`}>Xem sổ của cải</Link>}
            {other && <Link className="button" href={`/nguoi-choi/${other.id}/so`}>Sổ của {other.name}</Link>}
            <Link className="button" href={`/nguoi-choi/${playerId}`}>Khóa hoặc cấm chat</Link>
            <button onClick={() => setAsking(true)}>Đã xem xong…</button>
          </>
        )}
      </div>
    </>
  );
}
