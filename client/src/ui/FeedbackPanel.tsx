import { useEffect, useState } from "react";
import { FEEDBACK, FEEDBACK_NAME, type FeedbackKind, type MyFeedback } from "@game/shared";
import { duration, Icon, Sheet, Tabs, type Run } from "./common.tsx";

const HINT: Record<FeedbackKind, string> = {
  loi: "Bạn đang làm gì thì gặp lỗi, và game hiện ra thế nào?",
  gop_y: "Bạn muốn game thêm, bớt hay đổi điều gì?",
};

/** Bản game, cỡ màn hình và trình duyệt: đủ để dò lỗi, không có gì riêng tư hơn. */
const deviceNow = () => `${__VERSION__} · ${innerWidth}x${innerHeight}@${devicePixelRatio} · ${navigator.userAgent}`.slice(0, 240);

const time = new Intl.DateTimeFormat("vi-VN", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" });

interface Props {
  items: readonly MyFeedback[]; unread: boolean; onRead: (at: number) => void; wait: number;
  run: Run; onDone: (text: string) => void; onClose: () => void;
}

export function FeedbackPanel({ items, unread, onRead, wait, run, onDone, onClose }: Props) {
  const [inbox, setInbox] = useState(unread);
  useEffect(() => {
    const latest = items.find((item) => item.reply)?.closedAt;
    if (inbox && unread && latest) onRead(latest);
  }, [inbox, items, unread, onRead]);
  const [kind, setKind] = useState<FeedbackKind>("loi");
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const short = text.trim().length < FEEDBACK.minLength;
  return (
    <Sheet title="Góp ý, báo lỗi" tone="letter" icon={<Icon name="hiep_dinh" size={52} />} onClose={onClose}>
      <Tabs value={inbox ? "inbox" : "write"} options={[["write", "Viết góp ý"], ["inbox", "Hộp thư", unread]]} onChange={(next) => setInbox(next === "inbox")} />
      {inbox ? (
        <>
          {!items.length && <p className="muted">Bạn chưa gửi góp ý hay báo lỗi nào.</p>}
          {items.map((item) => (
            <article className="report feedback-letter" key={item.id}>
              <header><strong>{FEEDBACK_NAME[item.kind]}</strong><time>{time.format(item.at)}</time></header>
              <p>{item.text}</p>
              {item.reply && item.closedAt ? (
                <>
                  <header><strong>Ban quản trị</strong><time>{time.format(item.closedAt)}</time></header>
                  <p>{item.reply}</p>
                </>
              ) : <p className="muted">{item.closedAt ? "Đã xử lý" : "Đang chờ xử lý"}</p>}
            </article>
          ))}
          {items.length === FEEDBACK.history && <p className="muted">Hiển thị {FEEDBACK.history} góp ý cập nhật gần nhất.</p>}
        </>
      ) : (
        <form className="block" onSubmit={async (e) => {
          e.preventDefault();
          if (busy || short || wait > 0) return;
          setBusy(true);
          if (await run({ t: "feedback", kind, text: text.trim(), device: deviceNow() })) {
            onDone("Đã gửi cho ban quản trị. Cảm ơn bạn!");
            setText("");
            setInbox(true);
          }
          setBusy(false);
        }}>
          <div className="choices" role="group" aria-label="Loại">
            {FEEDBACK.kinds.map((k) => <button key={k} type="button" className={k === kind ? "on" : ""} aria-pressed={k === kind} onClick={() => setKind(k)}>{FEEDBACK_NAME[k]}</button>)}
          </div>
          <label className="field">{HINT[kind]}<textarea rows={5} value={text} onChange={(e) => setText(e.target.value)} maxLength={FEEDBACK.maxLength} /></label>
          <p className="muted">Gửi kèm bản game, loại trình duyệt và cỡ màn hình để dò lỗi. Bạn có thể đọc phản hồi trong Hộp thư tại đây hoặc trong Nhật ký.</p>
          <button className="primary" disabled={short || busy || wait > 0}>{wait > 0 ? `Chờ ${duration(wait)}` : busy ? "Đang gửi…" : "Gửi"}</button>
        </form>
      )}
    </Sheet>
  );
}
