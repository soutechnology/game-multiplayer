"use client";

import { use, useState, useTransition } from "react";
import { GIFT, SETTINGS, type Setting, type SettingKey } from "@game/shared";
import { changeSetting } from "../../../lib/actions.ts";
import { Editing } from "./SettingForm.tsx";
import { said } from "./words.ts";

/** Thanh lưu, chỉ hiện khi có gì khác với số đang dùng. */
export function SaveBar<K extends SettingKey>({ name, version, value, draft, warning }: { name: K; version: number; value: Setting<K>; draft: Setting<NoInfer<K>>; warning?: string | null }) {
  const { undo, saved } = use(Editing);
  const [note, setNote] = useState("");
  const [failed, setFailed] = useState<string | null>(null);
  const [pending, start] = useTransition();

  const checked = SETTINGS[name].safeParse(draft);
  if (checked.success && said(name, value) === said(name, draft)) return null;
  const save = () => start(async () => {
    const result = await changeSetting({ key: name, base: version, value: draft, note }).catch(() => ({ error: "Mất kết nối. Tải lại trang để xem đã lưu chưa." }));
    if (result?.error) setFailed(result.error);
    else saved("Đã lưu. Máy chủ đang dùng số mới.");
  });
  return (
    <section className="save" aria-label="Lưu thay đổi">
      {!checked.success && <p className="error" role="alert">{checked.error.issues[0]!.message}</p>}
      {checked.success && warning && <p className="warn">{warning}</p>}
      {failed && <p className="error" role="alert">{failed}</p>}
      <div>
        <input value={note} maxLength={GIFT.noteLength} onChange={(e) => setNote(e.target.value)} placeholder="Ghi chú vì sao đổi (không bắt buộc)" aria-label="Ghi chú vì sao đổi, không bắt buộc" />
        <button type="button" disabled={pending} onClick={undo}>Bỏ thay đổi</button>
        <button className="primary" disabled={pending || !checked.success} onClick={save}>{pending ? "Đang lưu…" : "Lưu và áp dụng"}</button>
      </div>
    </section>
  );
}
