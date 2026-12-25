"use client";

import { useState, useTransition } from "react";
import { GIFT, SETTINGS, type Setting, type SettingKey } from "@game/shared";
import { changeSetting } from "../../../lib/actions.ts";
import { said } from "./words.ts";

/** Phần cuối của mỗi ô cấu hình: báo lỗi, ghi chú và nút lưu. */
export function SaveBar<K extends SettingKey>({ name, version, value, draft, warning }: { name: K; version: number; value: Setting<K>; draft: Setting<NoInfer<K>>; warning?: string | null }) {
  const [note, setNote] = useState("");
  const [failed, setFailed] = useState<string | null>(null);
  const [pending, start] = useTransition();

  const checked = SETTINGS[name].safeParse(draft);
  const changed = said(name, value) !== said(name, draft);
  const save = () => start(async () => {
    const result = await changeSetting({ key: name, base: version, value: draft, note }).catch(() => ({ error: "Mất kết nối. Tải lại trang để xem đã lưu chưa." }));
    setFailed(result?.error ?? null);
  });
  if (!checked.success) return <p className="error" role="alert">{checked.error.issues[0]!.message}</p>;
  if (!changed) return <p className="muted">Đang dùng đúng các số này.</p>;
  return (
    <>
      {warning && <p className="warn">{warning}</p>}
      <label>Ghi chú cho lần đổi này (không bắt buộc)<input value={note} maxLength={GIFT.noteLength} onChange={(e) => setNote(e.target.value)} /></label>
      {failed && <p className="error" role="alert">{failed}</p>}
      <div className="buttons"><button className="primary" disabled={pending} onClick={save}>{pending ? "Đang lưu…" : "Lưu và áp dụng"}</button></div>
    </>
  );
}
