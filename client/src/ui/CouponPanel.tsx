import { useState } from "react";
import { COUPON, readCode } from "@game/shared";
import { Icon, Sheet, type Run } from "./common.tsx";

export function CouponPanel({ run, onDone, onClose }: { run: Run; onDone: (text: string) => void; onClose: () => void }) {
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const short = readCode(code).length < COUPON.minLength;
  return (
    <Sheet title="Mã quà tặng" tone="gift" icon={<Icon name="kho_do" size={52} />} onClose={onClose}>
      <form className="block" onSubmit={async (e) => {
        e.preventDefault();
        if (busy || short) return;
        setBusy(true);
        // Sai mã thì run tự hiện lý do, giữ lại chữ đã gõ để sửa.
        if (await run({ t: "coupon", code: readCode(code) })) {
          onDone("Đã nhận quà.");
          onClose();
        } else setBusy(false);
      }}>
        <label className="field">Nhập mã của bạn<input value={code} onChange={(e) => setCode(e.target.value.toUpperCase())} maxLength={COUPON.maxLength} autoCapitalize="characters" autoComplete="off" spellCheck={false} autoFocus /></label>
        <p className="muted">Mỗi mã chỉ nhận được một lần cho mỗi tài khoản.</p>
        <button className="primary" disabled={short || busy}>Nhận quà</button>
      </form>
    </Sheet>
  );
}
