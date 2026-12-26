import { useState } from "react";
import { FEEDBACK, FEEDBACK_NAME, type FeedbackKind } from "@game/shared";
import { Icon, Sheet, type Run } from "./common.tsx";

const HINT: Record<FeedbackKind, string> = {
  loi: "Bạn đang làm gì thì gặp lỗi, và game hiện ra thế nào?",
  gop_y: "Bạn muốn game thêm, bớt hay đổi điều gì?",
};

/** Bản game, cỡ màn hình và trình duyệt: đủ để dò lỗi, không có gì riêng tư hơn. */
const deviceNow = () => `${__VERSION__} · ${innerWidth}x${innerHeight}@${devicePixelRatio} · ${navigator.userAgent}`.slice(0, 240);

export function FeedbackPanel({ run, onDone, onClose }: { run: Run; onDone: (text: string) => void; onClose: () => void }) {
  const [kind, setKind] = useState<FeedbackKind>("loi");
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const short = text.trim().length < FEEDBACK.minLength;
  return (
    <Sheet title="Góp ý, báo lỗi" icon={<Icon name="hiep_dinh" size={52} />} onClose={onClose}>
      <form className="block" onSubmit={async (e) => {
        e.preventDefault();
        if (busy || short) return;
        setBusy(true);
        if (await run({ t: "feedback", kind, text: text.trim(), device: deviceNow() })) {
          onDone("Đã gửi cho ban quản trị. Cảm ơn bạn!");
          onClose();
        } else setBusy(false);
      }}>
        <div className="choices" role="group" aria-label="Loại">
          {FEEDBACK.kinds.map((k) => <button key={k} type="button" className={k === kind ? "on" : ""} aria-pressed={k === kind} onClick={() => setKind(k)}>{FEEDBACK_NAME[k]}</button>)}
        </div>
        <label className="field">{HINT[kind]}<textarea rows={5} value={text} onChange={(e) => setText(e.target.value)} maxLength={FEEDBACK.maxLength} /></label>
        <p className="muted">Gửi kèm bản game, loại trình duyệt và cỡ màn hình để dò lỗi. Trả lời của ban quản trị nằm trong Nhật ký.</p>
        <button className="primary" disabled={short || busy}>Gửi</button>
      </form>
    </Sheet>
  );
}
