import { Children, isValidElement, useRef, useState, type KeyboardEvent, type ReactElement, type ReactNode } from "react";
import { createPortal } from "react-dom";

type Option = ReactElement<{ value: string | number; children: ReactNode }>;

/**
 * Danh sách chọn theo kiểu game, thay cho <select> vì danh sách xổ xuống của trình duyệt không tô được.
 * Viết lựa chọn bằng <option> như <select>. Bảng mở ở lớp trên cùng nên không bị cửa sổ cắt mất.
 */
export function Select({ value, onChange, children }: { value: string | number; onChange: (value: string) => void; children: ReactNode }) {
  const options = Children.toArray(children).filter(isValidElement) as Option[];
  const [open, setOpen] = useState(false);
  const trigger = useRef<HTMLButtonElement>(null);
  const pop = useRef<HTMLDialogElement | null>(null);
  const current = options.find((o) => String(o.props.value) === String(value));
  // Đóng hộp trước rồi mới trả tiêu điểm: hộp còn mở thì cả trang đang bị khóa, focus() không ăn.
  const close = () => { pop.current?.close(); setOpen(false); trigger.current?.focus(); };

  /** Đặt bảng ngay dưới ô, không đủ chỗ thì lật lên trên. */
  const place = (box: HTMLDialogElement | null) => {
    pop.current = box;
    if (!box || box.open || !trigger.current) return;
    box.showModal();
    const at = trigger.current.getBoundingClientRect();
    const list = box.firstElementChild as HTMLElement;
    const [below, above] = [innerHeight - at.bottom - 10, at.top - 10];
    const up = below < Math.min(list.scrollHeight, 220) && above > below;
    list.style.left = `${Math.max(8, Math.min(at.left, innerWidth - at.width - 8))}px`;
    list.style.width = `${at.width}px`;
    list.style.maxHeight = `${Math.min(360, up ? above : below)}px`;
    if (up) list.style.bottom = `${innerHeight - at.top + 4}px`;
    else list.style.top = `${at.bottom + 4}px`;
    (list.querySelector<HTMLElement>("[aria-selected=true]") ?? list.querySelector<HTMLElement>("button"))?.focus();
  };

  const keys = (e: KeyboardEvent) => {
    // Esc chỉ đóng bảng chọn, không đóng luôn cửa sổ phía sau.
    e.stopPropagation();
    const items = [...e.currentTarget.querySelectorAll<HTMLElement>("[role=option]")];
    const at = items.indexOf(document.activeElement as HTMLElement);
    const next = { ArrowDown: at + 1, ArrowUp: at - 1, Home: 0, End: items.length - 1 }[e.key];
    if (next === undefined) return;
    e.preventDefault();
    items[Math.max(0, Math.min(items.length - 1, next))]?.focus();
  };

  return (
    <>
      <button
        ref={trigger} type="button" className="sel" aria-haspopup="listbox" aria-expanded={open}
        onClick={() => setOpen(true)} onKeyDown={(e) => { if (e.key === "ArrowDown" || e.key === "ArrowUp") { e.preventDefault(); setOpen(true); } }}
      >
        <span>{current?.props.children}</span>
      </button>
      {open && createPortal(
        <dialog
          className="sel-pop" ref={place} onKeyDown={keys} onCancel={(e) => { e.preventDefault(); close(); }}
          onClick={(e) => { e.stopPropagation(); if (e.target === e.currentTarget) close(); }} onPointerDown={(e) => e.stopPropagation()}
        >
          <div role="listbox">
            {options.map((o) => {
              const picked = String(o.props.value) === String(value);
              return (
                <button key={o.props.value} type="button" role="option" aria-selected={picked} onClick={() => { close(); if (!picked) onChange(String(o.props.value)); }}>
                  {o.props.children}
                </button>
              );
            })}
          </div>
        </dialog>,
        document.body,
      )}
    </>
  );
}
