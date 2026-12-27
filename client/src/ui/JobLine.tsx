import { FLAME_NAME, canFinishFree, flameRules, flamesToFinish, type CampState, type Job } from "@game/shared";
import { Icon, Progress, duration, type Run } from "./common.tsx";

const JOB_ICON: Record<Job["kind"], string> = { build: "tho_xay", train: "toc_do", learn: "kinh_nghiem", heal: "benh", study: "kinh_nghiem" };

/** Một việc đang chạy, kèm nút rút ngắn cày được từ nhiệm vụ và săn thú. */
export function JobLine({ job, title, camp, now, run }: { job: Job; title: string; camp: CampState; now: number; run: Run }) {
  const waiting = job.startAt > now;
  const left = (job.endAt - now) / 1000;
  const need = Math.max(1, Math.ceil(left / 60));
  // Kho có thể còn lẻ giây. Đủ số giây còn lại thì xong ngay, máy chủ chỉ trừ đúng chừng đó.
  const enough = camp.speedupMinutes * 60 >= Math.ceil(left);
  const minutes = enough ? need : Math.floor(camp.speedupMinutes);
  const full = flamesToFinish(job, now);
  const flames = Math.min(full, camp.flames.held);
  return (
    <div className="job">
      <div className="job-head"><strong className="with-icon"><Icon name={JOB_ICON[job.kind]} size={24} />{title}</strong><span>{waiting ? "Đang chờ" : `Còn ${duration(left)}`}</span></div>
      {job.helpers && <small className="muted">{job.helpers.length} đồng minh đã giúp</small>}
      <Progress share={waiting ? 0 : 1 - (job.endAt - now) / (job.endAt - job.startAt)} />
      <div className="row">
        {canFinishFree(camp, job, now) ? (
          <button className="primary" onClick={() => run({ t: "finish", jobId: job.id })}>Xong ngay, miễn phí</button>
        ) : !waiting && (
          <button disabled={minutes < 1} onClick={() => run({ t: "speedup", jobId: job.id, minutes })}>
            {enough ? `Xong ngay, tốn ${duration(Math.ceil(left))}` : minutes < 1 ? "Hết phút rút ngắn" : `Rút ngắn ${minutes} phút`}
          </button>
        )}
        {!waiting && flames > 0 && !canFinishFree(camp, job, now) && (
          <button onClick={() => run({ t: "flameJob", jobId: job.id, count: flames })}>
            {flames === full ? `Xong ngay, tốn ${flames} ${FLAME_NAME}` : `Dùng ${flames} ${FLAME_NAME}, bớt ${duration(flames * flameRules().phut * 60)}`}
          </button>
        )}
        {job.kind === "learn" && <button onClick={() => run({ t: "cancel", jobId: job.id })}>Hủy, trả lại một nửa</button>}
        {job.kind === "train" && <button onClick={() => run({ t: "cancel", jobId: job.id })}>Hủy, trả lại đủ</button>}
      </div>
    </div>
  );
}
