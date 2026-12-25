import { CHAPTERS, questDone, questProgress, questReward, openChapters, tripsToBag, type CampState, type Quest } from "@game/shared";
import { Cost, Progress, Sheet, num, type Run } from "./common.tsx";

export function QuestPanel({ camp, run, onGo, onClose }: { camp: CampState; run: Run; onGo: (quest: Quest) => void; onClose: () => void }) {
  const open = openChapters(camp);
  return (
    <Sheet title="Nhiệm vụ tân thủ" icon={<img className="sheet-icon" src="/svg/icon_nhiem_vu.svg" alt="" />} onClose={onClose} wide>
      {CHAPTERS.map((chapter, i) => (
        <section key={chapter.name} className="chapter">
          <h3>Chương {i + 1}: {chapter.name}</h3>
          {i >= open ? <p className="muted">Mở khi nhận hết thưởng của chương trước.</p> : chapter.quests.map((quest) => {
            const claimed = camp.claimed.includes(quest.id);
            const { have, need } = questProgress(camp, quest);
            const { trips, minutes } = questReward(quest.id);
            return (
              <article key={quest.id} className={claimed ? "quest claimed" : "quest"}>
                <div>
                  <strong>{quest.title}</strong>
                  {!claimed && <><p className="muted">{quest.why}</p><Progress share={have / need} /><small>{num(Math.min(have, need))} / {num(need)}</small></>}
                  {!claimed && <div className="reward"><Cost cost={tripsToBag(camp, trips)} camp={{ ...camp, resources: { luong: Infinity, go: Infinity, da: Infinity, quang: Infinity } }} /><span>+{minutes} phút rút ngắn</span></div>}
                </div>
                {claimed ? <span className="done">Đã nhận</span>
                  : questDone(camp, quest) ? <button className="primary" onClick={() => run({ t: "claim", quest: quest.id })}>Nhận thưởng</button>
                  : quest.goal.kind !== "bothDevices" && <button onClick={() => onGo(quest)}>Đi tới</button>}
              </article>
            );
          })}
        </section>
      ))}
      <p className="muted">Các nhiệm vụ về liên minh, tướng và trùm sẽ có khi những phần đó ra mắt.</p>
    </Sheet>
  );
}
