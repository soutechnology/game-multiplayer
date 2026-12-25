"use client";

import Image from "next/image";
import { useState, useTransition, type FormEvent } from "react";
import { GIFT, GiftBody, RESOURCES, RESOURCE_NAME, type Resource } from "@game/shared";
import { give } from "../../../../lib/actions.ts";
import { giftText, num } from "../../../../lib/format.ts";
import { ICON } from "../../../../lib/icons.ts";

type Field = Resource | "minutes";
const FIELDS: readonly { key: Field; label: string }[] = [...RESOURCES.map((key) => ({ key, label: RESOURCE_NAME[key] })), { key: "minutes", label: "Phút rút ngắn" }];
const EMPTY: Record<Field, string> = { luong: "", go: "", da: "", quang: "", minutes: "" };

export function GiftForm({ playerId, name, firstId }: { playerId: string; name: string; firstId: string }) {
  // Mã giữ nguyên tới khi tặng xong, nên bấm hai lần hay gửi lại lúc mất mạng cũng chỉ cộng một lần.
  const [id, setId] = useState(firstId);
  const [amounts, setAmounts] = useState(EMPTY);
  const [note, setNote] = useState("");
  const [reason, setReason] = useState("");
  const [checking, setChecking] = useState<GiftBody | null>(null);
  const [message, setMessage] = useState<{ good: boolean; text: string } | null>(null);
  const [pending, start] = useTransition();

  const type = (key: Field, text: string) => {
    const digits = text.replace(/\D/g, "").slice(0, 9);
    setAmounts((a) => ({ ...a, [key]: digits && num(Number(digits)) }));
  };
  const check = (event: FormEvent) => {
    event.preventDefault();
    const value = (key: Field) => Number(amounts[key].replace(/\D/g, ""));
    const gift = GiftBody.safeParse({ id, note, reason, minutes: value("minutes"), bag: Object.fromEntries(RESOURCES.filter(value).map((r) => [r, value(r)])) });
    setMessage(gift.success ? null : { good: false, text: gift.error.issues[0]!.message });
    setChecking(gift.data ?? null);
  };
  const send = (gift: GiftBody) => start(async () => {
    const result = await give(playerId, gift).catch(() => ({ error: "Mất kết nối. Bấm tặng lại với cùng nội dung thì cũng chỉ cộng một lần." }));
    if ("error" in result) return setMessage({ good: false, text: result.error });
    setMessage({ good: true, text: `Đã tặng ${name}: ${giftText(gift.bag, gift.minutes)}.` });
    setId(result.nextId);
    setAmounts(EMPTY);
    setNote("");
    setReason("");
    setChecking(null);
  });

  return (
    <section className="card gift">
      <h2>Tặng quà cho {name}</h2>
      {checking ? (
        <>
          <dl className="confirm">
            <dt>Cộng</dt><dd><strong>{giftText(checking.bag, checking.minutes)}</strong></dd>
            <dt>Lời nhắn</dt><dd>{checking.note || "Dùng lời nhắn có sẵn"}</dd>
            <dt>Lý do</dt><dd>{checking.reason}</dd>
          </dl>
          <p className="muted">Quà vào trại ngay và không lấy lại được.</p>
          {message && <p className="error" role="alert">{message.text}</p>}
          <div className="buttons">
            <button className="primary" disabled={pending} onClick={() => send(checking)}>{pending ? "Đang tặng…" : `Tặng ${name}`}</button>
            <button disabled={pending} onClick={() => { setChecking(null); setMessage(null); }}>Sửa lại</button>
          </div>
        </>
      ) : (
        <form onSubmit={check}>
          <div className="amounts">
            {FIELDS.map(({ key, label }) => (
              <label key={key}>
                <span><Image src={ICON[key]} alt="" width={22} height={22} unoptimized />{label}</span>
                <input inputMode="numeric" autoComplete="off" placeholder="0" value={amounts[key]} onChange={(e) => type(key, e.target.value)} />
              </label>
            ))}
          </div>
          <label>Lời nhắn cho người chơi (không bắt buộc)<input value={note} maxLength={GIFT.noteLength} onChange={(e) => setNote(e.target.value)} placeholder="Cảm ơn bạn đã giới thiệu game!" /></label>
          <label>Lý do tặng (chỉ quản trị viên thấy)<input value={reason} maxLength={GIFT.noteLength} onChange={(e) => setReason(e.target.value)} placeholder="Đăng video quảng cáo game" /></label>
          {message && <p className={message.good ? "good" : "error"} role={message.good ? "status" : "alert"}>{message.text}</p>}
          <button className="primary">Xem lại trước khi tặng</button>
        </form>
      )}
    </section>
  );
}
