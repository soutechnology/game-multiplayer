import { useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { FLAME_NAME, REGIONAL_TRAINING, canFinishFree, isPromotion, flameRules, flamesToFinish, type CampState, type Goods, type Job } from "@game/shared";
import { Icon, Prize, Progress, duration, num, type Run } from "./common.tsx";

const JOB_ICON: Record<Job["kind"], string> = { build: "tho_xay", train: "toc_do", learn: "kinh_nghiem", heal: "benh", study: "kinh_nghiem", research: "kinh_nghiem" };

/** Một việc đang chạy. Đồng hồ cát để xong ngay, dấu X để hủy mẻ lính, cả hai đều hỏi lại trước khi làm. */
export function JobLine({ job, title, camp, now, run }: { job: Job; title: string; camp: CampState; now: number; run: Run }) {
  const [asking, setAsking] = useState<"finish" | "cancel" | null>(null);
  const close = () => setAsking(null);
  const waiting = job.startAt > now;
  const left = (job.endAt - now) / 1000;
  const free = canFinishFree(camp, job, now);
  const cancellable = job.kind === "train" || job.kind === "learn";
  return (
    <div className="job">
      <div className="job-head"><strong className="with-icon"><Icon name={JOB_ICON[job.kind]} size={24} />{title}</strong><span>{waiting ? "Đang chờ" : `Còn ${duration(left)}`}</span></div>
      {job.helpers && <small className="muted">{job.helpers.length} đồng minh đã giúp</small>}
      <div className="job-bar">
        <Progress share={waiting ? 0 : 1 - (job.endAt - now) / (job.endAt - job.startAt)} />
        {(free || !waiting) && (
          <FinishButton onClick={() => setAsking("finish")} />
        )}
        {cancellable && (
          <button className="job-act no" onClick={() => setAsking("cancel")} aria-label="Hủy" title="Hủy">
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" /></svg>
          </button>
        )}
      </div>
      {asking === "finish" && <FinishAsk job={job} title={title} camp={camp} now={now} run={run} onClose={close} />}
      {asking === "cancel" && cancellable && <CancelAsk job={job} title={title} run={run} onClose={close} />}
    </div>
  );
}

/** Đồng hồ đếm ngược đặt ngay chỗ nút vừa bấm, kèm đồng hồ cát để xong ngay. Cao bằng nút nên bảng không nhảy. */
export function JobClock({ job, title, camp, now, run }: { job: Job; title: string; camp: CampState; now: number; run: Run }) {
  const [asking, setAsking] = useState(false);
  const waiting = job.startAt > now;
  return (
    <div className="job-clock">
      <div role="timer">
        <span>{waiting ? "Đang chờ" : `Còn ${duration((job.endAt - now) / 1000)}`}{job.helpers && ` · ${job.helpers.length} đồng minh giúp`}</span>
        <Progress share={waiting ? 0 : 1 - (job.endAt - now) / (job.endAt - job.startAt)} />
      </div>
      {(canFinishFree(camp, job, now) || !waiting) && <FinishButton onClick={() => setAsking(true)} />}
      {asking && <FinishAsk job={job} title={title} camp={camp} now={now} run={run} onClose={() => setAsking(false)} />}
    </div>
  );
}

function FinishButton({ onClick }: { onClick: () => void }) {
  return (
    <button className="job-act" onClick={onClick} aria-label="Xong ngay" title="Xong ngay">
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 3h12M6 21h12M7.5 3c0 5 3 6.5 4.5 9-1.5 2.5-4.5 4-4.5 9M16.5 3c0 5-3 6.5-4.5 9 1.5 2.5 4.5 4 4.5 9" /><path d="M9.5 19.5h5L12 16.5z" /></svg>
    </button>
  );
}

/** Hộp hỏi lại, nằm trên mọi cửa sổ. */
function Ask({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  return createPortal(
    <dialog
      className="gift-notice ask" aria-label={title} ref={(box) => { if (box && !box.open) box.showModal(); }}
      // Esc chỉ đóng hộp hỏi, không đóng luôn cửa sổ phía sau.
      onKeyDown={(e) => e.stopPropagation()} onCancel={(e) => { e.preventDefault(); onClose(); }}
    >
      <div>
        <h1>{title}</h1>
        {children}
        <button onClick={onClose}>Thôi</button>
      </div>
    </dialog>,
    document.body,
  );
}

function FinishAsk({ job, title, camp, now, run, onClose }: { job: Job; title: string; camp: CampState; now: number; run: Run; onClose: () => void }) {
  const left = (job.endAt - now) / 1000;
  const need = Math.max(1, Math.ceil(left / 60));
  // Kho có thể còn lẻ giây. Đủ số giây còn lại thì xong ngay, máy chủ chỉ trừ đúng chừng đó.
  const enough = camp.speedupMinutes * 60 >= Math.ceil(left);
  const minutes = enough ? need : Math.floor(camp.speedupMinutes);
  const full = flamesToFinish(job, now);
  const flames = flameRules().dung_khac ? Math.min(full, camp.flames.held) : 0;
  const free = canFinishFree(camp, job, now);
  const send = (order: Parameters<Run>[0]) => { onClose(); void run(order); };
  return (
    <Ask title={`Xong ngay ${title}?`} onClose={onClose}>
      {free ? (
        <>
          <p>Còn ít thời gian nên xong ngay không tốn gì.</p>
          <button className="primary" onClick={() => send({ t: "finish", jobId: job.id })}>Xong ngay</button>
        </>
      ) : (
        <>
          <p>Việc còn {duration(left)}. Đang có {num(Math.floor(camp.speedupMinutes))} phút rút ngắn.</p>
          {minutes >= 1 ? (
            <button className="primary" onClick={() => send({ t: "speedup", jobId: job.id, minutes })}>
              {enough ? `Xong ngay, dùng ${num(need)} phút` : `Dùng ${num(minutes)} phút để bớt thời gian`}
            </button>
          ) : <p className="warn">Hết phút rút ngắn.</p>}
          {flames > 0 && (
            <button onClick={() => send({ t: "flameJob", jobId: job.id, count: flames })}>
              {flames === full ? `Xong ngay, tốn ${flames} ${FLAME_NAME}` : `Dùng ${flames} ${FLAME_NAME}, bớt ${duration(flames * flameRules().phut * 60)}`}
            </button>
          )}
        </>
      )}
    </Ask>
  );
}

function CancelAsk({ job, title, run, onClose }: { job: Extract<Job, { kind: "train" | "learn" }>; title: string; run: Run; onClose: () => void }) {
  // Tính như máy chủ: học quân vùng bỏ giữa chừng chỉ lấy lại một phần, nâng bậc thì đủ.
  const half = job.kind === "learn" && !isPromotion(job);
  const share = half ? REGIONAL_TRAINING.refund : 1;
  const back = Object.fromEntries(Object.entries({ ...job.paid, ...job.materials }).map(([r, n]) => [r, Math.floor(n * share)])) as Goods;
  return (
    <Ask title={`Hủy ${title}?`} onClose={onClose}>
      <p>{half ? "Lính đang đổi về lại như cũ. Trả lại một nửa:" : job.kind === "learn" ? "Lính về lại bậc cũ. Trả lại đủ:" : "Trả lại đủ:"}</p>
      <Prize bag={back} />
      <button className="primary" onClick={() => { onClose(); void run({ t: "cancel", jobId: job.id }); }}>Hủy việc này</button>
    </Ask>
  );
}
