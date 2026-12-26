"use client";

import { useEffect, useRef, type ReactNode } from "react";

/** Hộp hiện giữa trang. busy: đang gửi, hoặc có thứ chỉ hiện một lần, nên không cho lỡ tay đóng. */
export function Dialog({ title, busy = false, onClose, children }: { title: string; busy?: boolean; onClose: () => void; children: ReactNode }) {
  const box = useRef<HTMLDialogElement>(null);
  useEffect(() => { box.current?.showModal(); }, []);
  return (
    <dialog ref={box} aria-label={title} onCancel={(e) => { if (busy) e.preventDefault(); }} onClose={onClose}>
      <h2>{title}</h2>
      {children}
    </dialog>
  );
}
