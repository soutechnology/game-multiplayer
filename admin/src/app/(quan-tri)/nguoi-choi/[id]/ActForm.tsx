"use client";

import { useState, useTransition, type FormEvent } from "react";
import { GIFT, showCode, type ActKind, type Penalty, type PlayerAct } from "@game/shared";
import { PenaltyFields, daysOf } from "../../../../lib/PenaltyFields.tsx";
import { act } from "../../../../lib/actions.ts";
import { ACT_NAME, until } from "../../../../lib/format.ts";

const EFFECT: Record<ActKind, string> = {
  khoa: "Người này bị ngắt ngay và không đăng nhập được. Trại vẫn nằm trên bản đồ, người khác vẫn đánh được.",
  cam_chat: "Người này vẫn chơi bình thường nhưng không gửi được lời nào ở mọi kênh.",
  mo_khoa: "Người này đăng nhập lại được ngay.",
  cho_chat: "Người này nói chuyện lại được ngay.",
  cap_ma: "Chỉ cấp khi chắc đây đúng là chủ tài khoản, vì ai có mã cũng đặt được mật khẩu mới. Mã khôi phục cũ hết dùng được, mật khẩu hiện tại vẫn còn.",
};

export function ActForm({ playerId, name, penalties, recoverable }: { playerId: string; name: string; penalties: readonly Penalty[]; recoverable: boolean }) {
  const [open, setOpen] = useState<ActKind | null>(null);
  const [term, setTerm] = useState("3");
  const [reason, setReason] = useState("");
  const [message, setMessage] = useState<{ good: boolean; text: string } | null>(null);
  const [code, setCode] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const has = (kind: Penalty["kind"]) => penalties.some((p) => p.kind === kind);
  const punishing = open === "khoa" || open === "cam_chat";

  const choose = (next: ActKind | null) => { setOpen(next); setMessage(null); setReason(""); setTerm("3"); setCode(null); };
  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (!open) return;
    const order: PlayerAct = open === "khoa" || open === "cam_chat" ? { act: open, days: daysOf(term), reason } : { act: open, reason };
    start(async () => {
      const result = await act(playerId, order).catch(() => ({ error: "Mất kết nối. Tải lại trang để xem việc đã xong chưa." }));
      if ("error" in result) return setMessage({ good: false, text: result.error });
      choose(null);
      setCode(result.code);
      setMessage({ good: true, text: `${ACT_NAME[order.act]}: đã xong với ${name}.` });
    });
  };

  return (
    <section className="card act">
      <h2>Xử lý tài khoản</h2>
      {penalties.map((p) => <p key={p.kind} className="error">{p.kind === "khoa" ? "Đang bị khóa" : "Đang bị cấm chat"}, {until(p.until)}. Lý do: {p.reason}</p>)}
      <p className="muted">{recoverable ? "Người này đã có mã khôi phục." : "Người này chưa có mã khôi phục."}</p>
      {message && <p className={message.good ? "good" : "error"} role={message.good ? "status" : "alert"}>{message.text}</p>}
      {code && <><p>Gửi mã này cho người chơi. Mã chỉ hiện một lần và dùng được một lần, ở mục “Quên mật khẩu?” trên màn đăng nhập.</p><output className="recovery">{showCode(code)}</output></>}
      {!open ? (
        <div className="buttons">
          <button onClick={() => choose("khoa")}>{has("khoa") ? "Đổi hạn khóa" : "Khóa tài khoản"}</button>
          {has("khoa") && <button onClick={() => choose("mo_khoa")}>Mở khóa</button>}
          <button onClick={() => choose("cam_chat")}>{has("cam_chat") ? "Đổi hạn cấm chat" : "Cấm chat"}</button>
          {has("cam_chat") && <button onClick={() => choose("cho_chat")}>Cho chat lại</button>}
          <button onClick={() => choose("cap_ma")}>Cấp mã khôi phục</button>
        </div>
      ) : (
        <form onSubmit={submit}>
          <p><strong>{ACT_NAME[open]}: {name}.</strong> {EFFECT[open]}</p>
          {punishing
            ? <PenaltyFields term={term} reason={reason} onTerm={setTerm} onReason={setReason} />
            : <label>Lý do (chỉ quản trị viên thấy)<input value={reason} maxLength={GIFT.noteLength} onChange={(e) => setReason(e.target.value)} /></label>}
          <div className="buttons"><button className="primary" disabled={pending}>{pending ? "Đang làm…" : ACT_NAME[open]}</button><button type="button" disabled={pending} onClick={() => choose(null)}>Thôi</button></div>
        </form>
      )}
    </section>
  );
}
