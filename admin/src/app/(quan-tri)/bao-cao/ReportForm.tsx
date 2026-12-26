"use client";

import { useState, useTransition } from "react";
import type { ReportAnswer } from "@game/shared";
import { PenaltyFields, daysOf } from "../../../lib/PenaltyFields.tsx";
import { answerReport } from "../../../lib/actions.ts";

export function ReportForm({ line }: { line: string }) {
  const [muting, setMuting] = useState(false);
  const [term, setTerm] = useState("1");
  const [reason, setReason] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const send = (answer: ReportAnswer) => start(async () => {
    const result = await answerReport(line, answer).catch(() => ({ error: "Mất kết nối. Tải lại trang rồi thử lại." }));
    setError(result?.error ?? null);
  });
  return (
    <>
      {muting && <PenaltyFields term={term} reason={reason} onTerm={setTerm} onReason={setReason} />}
      {error && <p className="error" role="alert">{error}</p>}
      <div className="buttons">
        {muting ? (
          <>
            <button className="danger" disabled={pending} onClick={() => send({ verdict: "cam_chat", days: daysOf(term), reason })}>Xóa dòng và cấm chat</button>
            <button disabled={pending} onClick={() => { setMuting(false); setError(null); }}>Thôi</button>
          </>
        ) : (
          <>
            <button className="primary" disabled={pending} onClick={() => send({ verdict: "xoa" })}>Xóa dòng này</button>
            <button disabled={pending} onClick={() => setMuting(true)}>Xóa và cấm chat…</button>
            <button disabled={pending} onClick={() => send({ verdict: "bo_qua" })}>Không sao, bỏ qua</button>
          </>
        )}
      </div>
    </>
  );
}
