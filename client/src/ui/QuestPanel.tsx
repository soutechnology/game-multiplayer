import { CRAFT, CRAFTS, DAILY_GOAL, DAILY_REWARD, RESOURCE_NAME, dailyClaimed, dailyReady, pointsToday, tripsToBag, CHAPTERS, questDone, questProgress, questReward, openChapters, type CampState, type Quest } from "@game/shared";
import { Cost, Icon, Progress, Sheet, num, type Run } from "./common.tsx";

export function QuestPanel({ camp, pace, run, onGo, onClose }: { camp: CampState; pace: number; run: Run; onGo: (quest: Quest) => void; onClose: () => void }) {
  const open = openChapters(camp);
  return (
    <Sheet title="Nhiệm vụ" icon={<Icon name="nhiem_vu" size={52} />} onClose={onClose} wide>
      <section className="chapter">
        <h3>Việc hôm nay</h3>
        <p className="muted">Mỗi nghề một việc, làm mới lúc 5 giờ sáng. Phần thưởng mỗi việc: {Object.entries(tripsToBag(camp, DAILY_REWARD.trips)).map(([r, n]) => `${num(n)} ${RESOURCE_NAME[r as keyof typeof RESOURCE_NAME].toLowerCase()}`).join(", ")} và {DAILY_REWARD.minutes} phút rút ngắn.</p>
        {CRAFTS.map((id) => {
          const have = pointsToday(camp, id, pace);
          const claimed = dailyClaimed(camp, id, pace);
          return (
            <article key={id} className={claimed ? "quest claimed" : "quest"}>
              <div>
                <strong>{CRAFT[id].name}: được {DAILY_GOAL[id]} điểm</strong>
                {!claimed && <><p className="muted">{CRAFT[id].how}</p><Progress share={have / DAILY_GOAL[id]} /><small>{num(Math.min(have, DAILY_GOAL[id]))} / {DAILY_GOAL[id]}</small></>}
              </div>
              {claimed ? <span className="done">Đã nhận</span> : dailyReady(camp, id, pace) && <button className="primary" onClick={() => run({ t: "claim_daily", craft: id })}><Icon name="kho_do" />Nhận thưởng</button>}
            </article>
          );
        })}
      </section>
      {CHAPTERS.map((chapter, i) => (
        <section key={chapter.name} className="chapter">
          <h3>Chương {i + 1}: {chapter.name}</h3>
          {i >= open ? <p className="muted">Mở khi nhận hết thưởng việc chính của chương trước.</p> : chapter.quests.map((quest) => {
            const claimed = camp.claimed.includes(quest.id);
            const { have, need } = questProgress(camp, quest);
            const { bag, minutes } = questReward(camp, quest.id);
            return (
              <article key={quest.id} className={claimed ? "quest claimed" : "quest"}>
                <div>
                  <strong>{quest.title}</strong>{quest.side && <small className="muted"> Làm thêm, bỏ qua được</small>}
                  {!claimed && <><p className="muted">{quest.why}</p><Progress share={have / need} /><small>{num(Math.min(have, need))} / {num(need)}</small></>}
                  {!claimed && <div className="reward"><Cost cost={bag} camp={{ ...camp, resources: { luong: Infinity, go: Infinity, da: Infinity, quang: Infinity } }} /><span>+{minutes} phút rút ngắn</span></div>}
                </div>
                {claimed ? <span className="done">Đã nhận</span>
                  : questDone(camp, quest) ? <button className="primary" onClick={() => run({ t: "claim", quest: quest.id })}><Icon name="kho_do" />Nhận thưởng</button>
                  : quest.goal.kind !== "bothDevices" && <button onClick={() => onGo(quest)}>Đi tới</button>}
              </article>
            );
          })}
        </section>
      ))}
    </Sheet>
  );
}
