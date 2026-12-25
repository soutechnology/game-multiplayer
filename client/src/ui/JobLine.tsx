import { canFinishFree, type CampState, type Job } from "@game/shared";
import { Progress, duration, type Run } from "./common.tsx";

/** Một việc đang chạy, kèm nút rút ngắn cày được từ nhiệm vụ và săn thú. */
export function JobLine({ job, title, camp, now, run }: { job: Job; title: string; camp: CampState; now: number; run: Run }) {
  const waiting = job.startAt > now;
  const left = (job.endAt - now) / 1000;
  const need = Math.max(1, Math.ceil(left / 60));
  const minutes = Math.min(need, camp.speedupMinutes);
  return (
    <div className="job">
      <div className="job-head"><strong>{title}</strong><span>{waiting ? "Đang chờ" : `Còn ${duration(left)}`}</span></div>
      <Progress share={waiting ? 0 : 1 - (job.endAt - now) / (job.endAt - job.startAt)} />
      <div className="row">
        {canFinishFree(camp, job, now) ? (
          <button className="primary" onClick={() => run({ t: "finish", jobId: job.id })}>Xong ngay, miễn phí</button>
        ) : !waiting && (
          <button disabled={minutes < 1} onClick={() => run({ t: "speedup", jobId: job.id, minutes })}>
            {minutes < 1 ? "Hết phút rút ngắn" : `Rút ngắn ${minutes} phút`}
          </button>
        )}
        {job.kind === "learn" && <button onClick={() => run({ t: "cancel", jobId: job.id })}>Hủy, trả lại một nửa</button>}
        {job.kind === "train" && <button onClick={() => run({ t: "cancel", jobId: job.id })}>Hủy, trả lại đủ</button>}
      </div>
    </div>
  );
}
