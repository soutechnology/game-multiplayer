"use client";

import { useState, useTransition, type FormEvent } from "react";
import { GIFT, showCode, type ActKind, type Penalty, type PlayerAct } from "@game/shared";
import { Dialog } from "../../../../lib/Dialog.tsx";
import { PenaltyFields, daysOf } from "../../../../lib/PenaltyFields.tsx";
import { act } from "../../../../lib/actions.ts";
import { ACT_NAME, until } from "../../../../lib/format.ts";
import { GiftForm } from "./GiftForm.tsx";

const EFFECT: Record<ActKind, string> = {
  khoa: "Người này bị ngắt ngay và không đăng nhập được. Trại vẫn nằm trên bản đồ, người khác vẫn đánh được.",
  cam_chat: "Người này vẫn chơi bình thường nhưng không gửi được lời nào ở mọi kênh.",
  mo_khoa: "Người này đăng nhập lại được ngay.",
  cho_chat: "Người này nói chuyện lại được ngay.",
  cap_ma: "Chỉ cấp khi chắc đây đúng là chủ tài khoản, vì ai có mã cũng đặt được mật khẩu mới. Mã khôi phục cũ hết dùng được, mật khẩu hiện tại vẫn còn.",
};
const PENALTY = { khoa: { now: "Đang bị khóa", lift: "mo_khoa" }, cam_chat: { now: "Đang bị cấm chat", lift: "cho_chat" } } as const;

/** Mọi việc làm được với một người chơi. Mỗi việc mở một hộp riêng. */
export function Actions({ playerId, name, penalties, firstId }: { playerId: string; name: string; penalties: readonly Penalty[]; firstId: string }) {
  const [open, setOpen] = useState<ActKind | "tang" | null>(null);
  // Mã quà giữ nguyên tới khi tặng xong, nên bấm hai lần hay gửi lại lúc mất mạng cũng chỉ cộng một lần.
  const [giftId, setGiftId] = useState(firstId);
  const [done, setDone] = useState<string | null>(null);
  const [code, setCode] = useState<string | null>(null);
  const has = (kind: Penalty["kind"]) => penalties.some((p) => p.kind === kind);
  const choose = (next: typeof open) => { setOpen(next); setDone(null); };

  return (
    <>
      <div className="buttons">
        <button className="primary" onClick={() => choose("tang")}>Tặng quà</button>
        {!has("cam_chat") && <button onClick={() => choose("cam_chat")}>Cấm chat</button>}
        {!has("khoa") && <button onClick={() => choose("khoa")}>Khóa tài khoản</button>}
        <button onClick={() => choose("cap_ma")}>Cấp mã khôi phục</button>
      </div>
      {done && <p className="good" role="status">{done}</p>}
      {penalties.map((p) => (
        <div key={p.kind} className="penalty">
          <p><strong>{PENALTY[p.kind].now}, {until(p.until)}.</strong> Lý do: {p.reason}</p>
          <div className="buttons">
            <button onClick={() => choose(PENALTY[p.kind].lift)}>{ACT_NAME[PENALTY[p.kind].lift]}</button>
            <button onClick={() => choose(p.kind)}>Đổi thời hạn</button>
          </div>
        </div>
      ))}
      {open === "tang" && <GiftForm playerId={playerId} name={name} id={giftId} onClose={() => setOpen(null)} onDone={(text, nextId) => { setGiftId(nextId); setDone(text); setOpen(null); }} />}
      {open && open !== "tang" && (
        <ActDialog key={open} kind={open} playerId={playerId} name={name} onClose={() => setOpen(null)}
          onDone={(given) => { setOpen(null); setCode(given); setDone(`${ACT_NAME[open]}: đã xong với ${name}.`); }} />
      )}
      {code && (
        <Dialog title={`Mã khôi phục của ${name}`} busy onClose={() => setCode(null)}>
          <p>Gửi mã này cho người chơi. Mã chỉ hiện một lần và dùng được một lần, ở mục “Quên mật khẩu?” trên màn đăng nhập.</p>
          <output className="recovery">{showCode(code)}</output>
          <div className="buttons"><button className="primary" onClick={() => setCode(null)}>Tôi đã chép mã</button></div>
        </Dialog>
      )}
    </>
  );
}

function ActDialog({ kind, playerId, name, onClose, onDone }: { kind: ActKind; playerId: string; name: string; onClose: () => void; onDone: (code: string | null) => void }) {
  const [term, setTerm] = useState("3");
  const [reason, setReason] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const punishing = kind === "khoa" || kind === "cam_chat";
  const submit = (event: FormEvent) => {
    event.preventDefault();
    const order: PlayerAct = punishing ? { act: kind, days: daysOf(term), reason } : { act: kind, reason };
    start(async () => {
      const result = await act(playerId, order).catch(() => ({ error: "Mất kết nối. Tải lại trang để xem việc đã xong chưa." }));
      if ("error" in result) setError(result.error);
      else onDone(result.code);
    });
  };
  return (
    <Dialog title={`${ACT_NAME[kind]}: ${name}`} busy={pending} onClose={onClose}>
      <p>{EFFECT[kind]}</p>
      <form onSubmit={submit}>
        {punishing
          ? <PenaltyFields term={term} reason={reason} onTerm={setTerm} onReason={setReason} />
          : <label>Lý do (chỉ quản trị viên thấy)<input value={reason} maxLength={GIFT.noteLength} onChange={(e) => setReason(e.target.value)} /></label>}
        {error && <p className="error" role="alert">{error}</p>}
        <div className="buttons"><button className={punishing ? "danger" : "primary"} disabled={pending}>{pending ? "Đang làm…" : ACT_NAME[kind]}</button><button type="button" disabled={pending} onClick={onClose}>Thôi</button></div>
      </form>
    </Dialog>
  );
}
