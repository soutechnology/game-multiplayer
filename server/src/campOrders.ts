import { randomUUID } from "node:crypto";
import {
  BUILDING, TIER, TRAINING, addTroops, atMaxLevel, batchLimit, branchUnlocked, canFinishFree, canPay, canPlace, countTroops, freeBuilders,
  healPrice, isStanding, openChapters, CHAPTERS, pay, questDone, questReward, recruitLimit, studyPrice, trainPrice, upgradeNeeds, upgradePrice,
  type CampState, type Command, type Job, type Origin, type Price, type Tier, type Troops,
} from "@game/shared";
import { CommandError } from "./errors.ts";

/** Lệnh chỉ đụng tới trại, không đụng tới bản đồ. */
export type CampOrder = Extract<Command, { t: "build" | "upgrade" | "finish" | "place" | "train" | "cancel" | "speedup" | "dismiss" | "heal" | "study" | "claim" }>;

/** Phần nhanh thêm nhờ nghiên cứu liên minh, 0,1 nghĩa là nhanh hơn 10%. */
export interface Boost { study: number; train: number }

/** Thực hiện lệnh trên bản sao của trại. Báo lỗi thì bản sao bị bỏ, trại không đổi gì. */
export function applyOrder(camp: CampState, order: CampOrder, origin: Origin, now: number, pace: number, boost: Boost): void {
  const start = (price: Price, from = now, faster = 0) => {
    if (!canPay(camp, price.cost)) throw new CommandError("Chưa đủ tài nguyên.");
    pay(camp, price.cost);
    return { id: randomUUID(), startAt: from, endAt: from + Math.ceil((price.seconds * 1000) / pace / (1 + faster)), paid: price.cost };
  };

  if (camp.war.occupied && (order.t === "build" || order.t === "upgrade" || order.t === "train")) throw new CommandError("Trại đang bị chiếm nên không xây và luyện được. Hãy giải vây trước.");
  switch (order.t) {
    case "build":
    case "upgrade": {
      const { building } = order;
      const fresh = camp.buildings[building].level === 0;
      if (order.t === "build" && !fresh) throw new CommandError("Nhà này đã có rồi.");
      if (order.t === "upgrade" && fresh) throw new CommandError("Nhà này chưa dựng. Hãy chọn chỗ dựng trước.");
      if (camp.jobs.some((j) => j.kind === "build" && j.building === building)) throw new CommandError("Nhà này đang được xây.");
      if (atMaxLevel(camp, building)) throw new CommandError("Nhà này đã ở cấp cao nhất.");
      const [need] = upgradeNeeds(camp, building);
      if (need) throw new CommandError(`Cần ${BUILDING[need.building].name} cấp ${need.level} trước.`);
      if (freeBuilders(camp) <= 0) throw new CommandError("Cả hai đội xây đều đang bận.");
      if (order.t === "build") {
        if (!canPlace(camp, building, order.x, order.y)) throw new CommandError("Chỗ này không đặt vừa.");
        Object.assign(camp.buildings[building], { x: order.x, y: order.y });
      }
      camp.jobs.push({ kind: "build", building, ...start(upgradePrice(camp, building, origin)) });
      return;
    }
    case "finish": {
      const job = camp.jobs.find((j) => j.id === order.jobId);
      if (!job) throw new CommandError("Việc này đã xong.");
      if (!canFinishFree(camp, job, now)) throw new CommandError("Việc này chưa xong ngay được. Hãy dùng phút rút ngắn.");
      job.endAt = now;
      return;
    }
    case "place": {
      if (!isStanding(camp, order.building)) throw new CommandError("Nhà này chưa dựng.");
      if (!canPlace(camp, order.building, order.x, order.y)) throw new CommandError("Chỗ này không đặt vừa.");
      Object.assign(camp.buildings[order.building], { x: order.x, y: order.y });
      return;
    }
    case "train": {
      const { barracks, branch, count } = order;
      const tier = order.tier as Tier;
      const queue = trainingQueue(camp, barracks);
      if (!branchUnlocked(camp, branch)) throw new CommandError("Trại chưa đủ cấp để luyện binh chủng này.");
      if (tier > camp.tier) throw new CommandError(`Cần học ${TIER[tier].name} ở Vòng Kể Chuyện trước.`);
      if (queue.length >= TRAINING.queue) throw new CommandError("Trại này đã có một mẻ đang luyện và một mẻ chờ.");
      if (count > batchLimit(camp, barracks)) throw new CommandError(`Mỗi mẻ tối đa ${batchLimit(camp, barracks)} lính.`);
      if (count > recruitLimit(camp)) throw new CommandError("Lính không được nhiều hơn dân. Hãy nâng Lều Thủ Lĩnh để có thêm dân.");
      camp.jobs.push({ kind: "train", barracks, branch, tier, count, ...start(trainPrice(tier, count), queue.at(-1)?.endAt, boost.train) });
      return;
    }
    case "cancel": {
      const job = camp.jobs.find((j) => j.id === order.jobId);
      if (job?.kind !== "train") throw new CommandError("Mẻ luyện này đã xong hoặc không còn.");
      pay(camp, job.paid, 1);
      shiftQueue(camp, job, Math.max(now, job.startAt) - job.endAt);
      camp.jobs.splice(camp.jobs.indexOf(job), 1);
      return;
    }
    case "speedup": {
      const job = camp.jobs.find((j) => j.id === order.jobId);
      if (!job) throw new CommandError("Việc này đã xong.");
      if (job.startAt > now) throw new CommandError("Mẻ này còn đang chờ. Hãy rút ngắn mẻ đang luyện trước.");
      const minutes = Math.min(order.minutes, Math.ceil((job.endAt - now) / 60_000));
      if (minutes > camp.speedupMinutes) throw new CommandError("Bạn không còn đủ phút rút ngắn.");
      camp.speedupMinutes -= minutes;
      const cut = Math.min(minutes * 60_000, job.endAt - now);
      shiftQueue(camp, job, -cut);
      job.endAt -= cut;
      return;
    }
    case "dismiss": {
      requireTroops(camp, order.troops);
      addTroops(camp.troops, order.troops, -1);
      camp.people += countTroops(order.troops);
      return;
    }
    case "heal": {
      if (camp.jobs.some((j) => j.kind === "heal")) throw new CommandError("Thầy lá đang chữa một nhóm rồi.");
      if (camp.buildings.benh_xa.level === 0) throw new CommandError("Cần dựng Lều Lá Thuốc trước.");
      if (countTroops(camp.wounded) === 0) throw new CommandError("Không có ai bị thương.");
      const troops = camp.wounded;
      const job: Job = { kind: "heal", troops, ...start(healPrice(camp, troops, origin)) };
      camp.wounded = {};
      camp.jobs.push(job);
      return;
    }
    case "study": {
      if (camp.jobs.some((j) => j.kind === "study")) throw new CommandError("Đang học một thứ khác rồi.");
      const price = studyPrice(camp, order.study);
      if (!price) throw new CommandError("Nhánh này đã học hết.");
      if (camp.buildings.hoc_vien.level < price.academy) throw new CommandError(`Cần Vòng Kể Chuyện cấp ${price.academy}.`);
      if (camp.buildings.nha_chinh.level < price.main) throw new CommandError(`Cần Lều Thủ Lĩnh cấp ${price.main}.`);
      camp.jobs.push({ kind: "study", study: order.study, ...start(price, now, boost.study) });
      return;
    }
    case "claim": {
      const quest = CHAPTERS.slice(0, openChapters(camp)).flatMap((c) => c.quests).find((q) => q.id === order.quest);
      if (!quest) throw new CommandError("Nhiệm vụ này chưa mở.");
      if (camp.claimed.includes(quest.id)) throw new CommandError("Bạn đã nhận thưởng nhiệm vụ này rồi.");
      if (!questDone(camp, quest)) throw new CommandError("Nhiệm vụ này chưa xong.");
      const { bag, minutes } = questReward(camp, quest.id);
      pay(camp, bag, 1);
      camp.speedupMinutes += minutes;
      camp.claimed.push(quest.id);
      return;
    }
  }
}

export function requireTroops(camp: CampState, troops: Troops): void {
  for (const [key, count] of Object.entries(troops)) {
    if ((camp.troops[key] ?? 0) < count) throw new CommandError("Trong trại không đủ số lính này.");
  }
}

const trainingQueue = (camp: CampState, barracks: string) =>
  camp.jobs.filter((j) => j.kind === "train" && j.barracks === barracks).sort((a, b) => a.startAt - b.startAt);

/** Mẻ đang chờ sau `job` trong cùng trại được kéo sớm lên. */
function shiftQueue(camp: CampState, job: Job, by: number): void {
  if (job.kind !== "train") return;
  for (const next of trainingQueue(camp, job.barracks)) {
    if (next.startAt < job.endAt || next === job) continue;
    next.startAt += by;
    next.endAt += by;
  }
}
