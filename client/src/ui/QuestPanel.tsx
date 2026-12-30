import { useState, type ReactNode } from "react";
import { GOODS, CRAFT, CRAFTS, DAILY_GOAL, DAILY_REWARD, dailyClaimed, dailyReady, pointsToday, rewardBag, CHAPTERS, questDone, questProgress, questReward, openChapters, type CampState, type Goods, type Quest, EVENT_GOAL, eventBag, eventDay, eventReady, HOMESTEAD, homesteadReady, nextStep, eventsFor, type EventView, isHunt, INNER_TASKS, INNER_TASK_IDS, innerClaimed, innerDone, innerReady } from "@game/shared";
import { Icon, Prize, Progress, num, type Run } from "./common.tsx";
import { SceneStage } from "./SceneStage.tsx";
import "./questBook.css";

type Page = "chinh" | "khai_hoang" | "hom_nay" | "su_kien";
const BOOK_PAGES = {
  chinh: { title: "Việc chính", icon: "nhiem_vu" },
  khai_hoang: { title: "Khai hoang", icon: "xay_dung" },
  hom_nay: { title: "Hôm nay", icon: "thoi_gian" },
  su_kien: { title: "Sự kiện", icon: "kho_do" },
} as const;

export function QuestPanel({ camp, pace, run, onGo, onClose }: { camp: CampState; pace: number; run: Run; onGo: (quest: Quest) => void; onClose: () => void }) {
  const open = openChapters(camp);
  const events = eventsFor(camp, Date.now());
  const waiting: Record<Page, boolean> = {
    chinh: CHAPTERS.slice(0, open).some((c) => c.quests.some((q) => !camp.claimed.includes(q.id) && questDone(camp, q))),
    khai_hoang: homesteadReady(camp),
    hom_nay: CRAFTS.some((id) => dailyReady(camp, id, pace)) || INNER_TASK_IDS.some((id) => innerReady(camp, id, pace)),
    su_kien: events.some(eventReady),
  };
  // Mở ở trang đang có thưởng chờ nhận, không có thì ở việc chính.
  const [page, setPage] = useState<Page>(() => (["chinh", "khai_hoang", "hom_nay", "su_kien"] as const).find((p) => waiting[p]) ?? "chinh");
  const pages: Page[] = ["chinh", "khai_hoang", "hom_nay"];
  if (events.length) pages.push("su_kien");
  const active = pages.includes(page) ? page : "chinh";
  const current = BOOK_PAGES[active];
  return (
    <SceneStage scene="quest" title="Nhiệm vụ" icon="nhiem_vu" onClose={onClose}>
      <div className="quest-book">
        <nav className="quest-book-nav" aria-label="Mục nhiệm vụ">
          {pages.map((id) => (
            <button key={id} type="button" aria-pressed={id === active}
              aria-label={waiting[id] ? `${BOOK_PAGES[id].title}, có thưởng chờ nhận` : undefined}
              onClick={(event) => {
                setPage(id);
                event.currentTarget.closest(".scene-body")?.scrollTo({ top: 0 });
              }}>
              <Icon name={BOOK_PAGES[id].icon} size={26} />
              <span>{BOOK_PAGES[id].title}</span>
              {waiting[id] && <i className="quest-book-dot" aria-hidden="true" />}
            </button>
          ))}
        </nav>
        <div className="quest-book-page" aria-label={current.title}>
          <div className="quest-book-cover" data-page={active}>
            <Icon name={current.icon} size={34} />
            <h3>{current.title}</h3>
          </div>
          {active === "chinh" && <Chapters camp={camp} run={run} onGo={onGo} />}
          {active === "khai_hoang" && <Homestead camp={camp} run={run} onGo={onGo} />}
          {active === "hom_nay" && <Daily camp={camp} pace={pace} run={run} />}
          {active === "su_kien" && <Events camp={camp} run={run} events={events} />}
        </div>
      </div>
    </SceneStage>
  );
}

/** Một việc: tên, thanh tiến độ, phần thưởng, và nhiều nhất một nút. */
function Task({ tag, title, timing, note, have, need, claimed, prize, action }: {
  tag?: ReactNode; title: ReactNode; timing?: string; note?: ReactNode; have?: number; need: number; claimed: boolean; prize?: ReactNode; action?: ReactNode;
}) {
  const ready = have !== undefined && have >= need;
  return (
    <article className="quest quest-entry" data-state={claimed ? "claimed" : ready ? "ready" : have === undefined ? "upcoming" : "active"}>
      <div className="quest-entry-heading">
        {tag && <div className="quest-entry-tag">{tag}</div>}
        <h4>{title}</h4>
        {claimed ? <span className="quest-entry-timing">Đã nhận</span> : timing && <span className="quest-entry-timing">{timing}</span>}
      </div>
      {!claimed && <>
        {note && <p className="quest-entry-note">{note}</p>}
        {have !== undefined && <div className="quest-bar"><Progress share={have / need} /><small>{num(Math.min(have, need))} / {num(need)}</small></div>}
        {prize}
        {action && <div className="quest-entry-action">{action}</div>}
      </>}
    </article>
  );
}

const Claim = ({ onClick }: { onClick: () => void }) => <button className="primary" onClick={onClick}><Icon name="kho_do" />Nhận thưởng</button>;

/** Vẽ một nhiệm vụ, dùng cho cả Việc chính và Khai hoang. */
const questTask = (camp: CampState, run: Run, onGo: (quest: Quest) => void) => (quest: Quest, tag?: ReactNode) => {
  const claimed = camp.claimed.includes(quest.id);
  const { have, need } = questProgress(camp, quest);
  const { bag, minutes } = questReward(camp, quest.id);
  return (
    <Task
      key={quest.id} tag={tag} title={<>{quest.title}{quest.side && <small className="muted"> · làm thêm</small>}</>} note={quest.why}
      have={have} need={need} claimed={claimed} prize={<Prize bag={bag} minutes={minutes} />}
      action={questDone(camp, quest) ? <Claim onClick={() => void run({ t: "claim", quest: quest.id })} /> : quest.goal.kind !== "bothDevices" && <button onClick={() => onGo(quest)}>Đi tới</button>}
    />
  );
};

function Chapters({ camp, run, onGo }: { camp: CampState; run: Run; onGo: (quest: Quest) => void }) {
  const open = openChapters(camp);
  const task = questTask(camp, run, onGo);
  const opened = CHAPTERS.slice(0, open).flatMap((c) => c.quests);
  const done = opened.filter((q) => camp.claimed.includes(q.id));
  const later = CHAPTERS[open];
  return (
    <>
      {CHAPTERS.slice(0, open).map((chapter, i) => {
        const left = chapter.quests.filter((q) => !camp.claimed.includes(q.id));
        // Việc đã xong chờ nhận thì đứng trên cùng.
        left.sort((a, b) => Number(questDone(camp, b)) - Number(questDone(camp, a)));
        return left.length > 0 && (
          <section key={chapter.name} className="chapter">
            <h3>Chương {i + 1}: {chapter.name}</h3>
            {left.map((q) => task(q))}
          </section>
        );
      })}
      {later && <p className="muted">Nhận hết thưởng việc chính để mở Chương {open + 1}: {later.name}.</p>}
      {done.length > 0 && (
        <details>
          <summary>Đã xong {done.length} việc</summary>
          <section className="chapter">{done.map((q) => task(q))}</section>
        </details>
      )}
    </>
  );
}

function Homestead({ camp, run, onGo }: { camp: CampState; run: Run; onGo: (quest: Quest) => void }) {
  const task = questTask(camp, run, onGo);
  // Dãy có thưởng chờ nhận đứng trên cùng, dãy đã nhận hết thì ẩn.
  const lines = HOMESTEAD.flatMap((line) => {
    const quest = nextStep(camp, line);
    return quest ? [{ line, quest }] : [];
  }).sort((a, b) => Number(questDone(camp, b.quest)) - Number(questDone(camp, a.quest)));
  return (
    <>
      <p className="muted">Mốc thưởng lớn để dựng trại nhanh trước khi ra vùng giữa. Việc đã làm trước đó vẫn được tính.</p>
      <section className="chapter">
        {lines.map(({ line, quest }) => task(quest, <><span>{line.name}</span><span>mốc {line.quests.indexOf(quest) + 1}/{line.quests.length}</span></>))}
      </section>
      {!lines.length && <p className="muted">Bạn đã nhận hết thưởng Khai hoang.</p>}
    </>
  );
}

function Daily({ camp, pace, run }: { camp: CampState; pace: number; run: Run }) {
  return (
    <section className="chapter">
      <div className="quest-daily-reward">
        <p>Làm mới lúc 5 giờ sáng. Mỗi việc xong được:</p>
        <Prize bag={rewardBag(camp, DAILY_REWARD.trips)} minutes={DAILY_REWARD.minutes} />
      </div>
      {CRAFTS.map((id) => (
        <Task
          key={id} title={`${CRAFT[id].name}: được ${DAILY_GOAL[id]} điểm`} note={CRAFT[id].how}
          have={pointsToday(camp, id, pace)} need={DAILY_GOAL[id]} claimed={dailyClaimed(camp, id, pace)}
          action={dailyReady(camp, id, pace) && <Claim onClick={() => void run({ t: "claim_daily", craft: id })} />}
        />
      ))}
      <h3>Việc vòng trong</h3>
      <p className="muted">Cần vào được Biên viễn trở vào. Mỗi việc thưởng một lần một ngày.</p>
      {INNER_TASK_IDS.map((id) => {
        const { title, note, need, trips, minutes } = INNER_TASKS[id];
        return (
          <div key={id}>
            <Task
              title={title} note={note} have={innerDone(camp, id, pace)} need={need} claimed={innerClaimed(camp, id, pace)}
              action={innerReady(camp, id, pace) && <Claim onClick={() => void run({ t: "claim_inner", task: id })} />}
            />
            <Prize bag={rewardBag(camp, trips)} minutes={minutes} />
          </div>
        );
      })}
    </section>
  );
}

function Events({ camp, run, events }: { camp: CampState; run: Run; events: EventView[] }) {
  const today = eventDay(Date.now());
  const when = ({ event, state }: EventView) => {
    if (state === "sap_toi") return `Mở sau ${event.ngay - today} ngày`;
    if (state === "da_dong") return "Đã đóng, nhận thưởng nốt trong hôm nay";
    const left = event.ngay + event.so_ngay - today;
    return left <= 1 ? "Đóng lúc 5 giờ sáng mai" : `Còn ${left} ngày`;
  };
  return (
    <section className="chapter quest-event-list">
      {events.some(({ event }) => isHunt(event)) && <p className="quest-book-tip"><Icon name="thoi_gian" size={19} /><span>Săn kho đổi chủ đề lúc 5 giờ sáng mỗi ngày. Gom mảnh trang bị để đổi món ở mục Tướng.</span></p>}
      {events.map((view) => {
        const { event, have, claimed, state, reward } = view;
        const bag: Goods = eventBag(camp, reward.chuyen);
        const empty = !GOODS.some((r) => bag[r]) && !reward.phut && !reward.manh && !reward.lenh && !reward.do_manh;
        return (
          <Task
            key={`${event.id}@${event.ngay}`} title={event.ten} timing={when(view)}
            note={`${EVENT_GOAL[event.viec].todo(num(event.moc))}.${empty ? " Tuần này bạn đã nhận đủ thưởng." : ""}`}
            {...(state === "sap_toi" ? {} : { have })} need={event.moc} claimed={claimed}
            prize={<Prize bag={bag} minutes={reward.phut} shards={reward.manh} moveOrders={reward.lenh} gearPieces={reward.do_manh} />}
            action={eventReady(view) && <Claim onClick={() => void run({ t: "claim_event", event: event.id })} />}
          />
        );
      })}
    </section>
  );
}
