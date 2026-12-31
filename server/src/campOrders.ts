import { randomUUID } from "node:crypto";
import {
  FLAME_NAME, aidLeader, flameRules, flamesToFinish, flamesToStudy, leaderAid, resetBlocked, resetQuirks,
  DAILY_REWARD, INNER_TASKS, innerClaimed, innerReady, markInner, claimEvent, tally, dailyClaimed, dailyReady, markDaily, rewardBag,
  BRANCH, FLYER, GENERAL, SHIP, REGIONAL_TRAINING, TIER, TRAINING, addTroops, batchLimit, breakGear, pickGear, tradeGear, wearGear, batchPart, branchUnlocked, canFinishFree, canPay, canPlace, carve, carveBlocked, chooseQuirk, countTroops, craftSpeed, isShort, thriftPace, cureBlocked, guardBlocked, guardPrice, prepareCamp, repairBlocked, startCure, startRepair, collectYards, doneToday, untidyYards, earn, freeBuilders, healPrice, isFlyer, isRegional, isShip, isStanding, isPromotion, learnPrice, promotable, promoteFrom, promotePrice, raiseSkill, pairsBlocked, regionalBlocked, skillBlocked, troopKey, unlockBlocked, unlockLeader, openQuest, pay, questDone, questReward, quirkBlocked, recruitLimit, resplitBlocked, studyPrice, trainPrice, upgradeBlocked, upgradePrice, PRODUCER, BUILDINGS, MATERIAL_NAME, returnMaterials, materialsHeld, materialsNeeded, takeMaterials, troopMaterial, moveOrderPrice, oathBlocked, perk, researchPrice, trainOath,
  type Barracks, type Branch, type CampState, type Command, type General, type Job, type LearnRules, type NatureEvent, type Zone, type Origin, type Price, type Regional, type Tier, type Troop, type Troops, type Yard, type Materials,
} from "@game/shared";
import { CommandError } from "./errors.ts";

/** Lệnh chỉ đụng tới trại, không đụng tới bản đồ. */
export type CampOrder = Extract<Command, { t: "build" | "upgrade" | "finish" | "place" | "train" | "cancel" | "speedup" | "dismiss" | "heal" | "meal" | "guard" | "repair" | "cure" | "study" | "research" | "oathTrain" | "flameJob" | "flameStudy" | "flameLeader" | "carve" | "quirk" | "quirkReset" | "tidy" | "resplit" | "claim" | "claim_daily" | "claim_inner" | "claim_event" | "learn" | "promote" | "leaderUnlock" | "leaderSkill" | "leaderGround" | "leaderPairs" | "gearWear" | "gearPick" | "gearBreak" | "gearTrade" | "moveOrderCraft" }>;

/** Phần nhanh thêm nhờ nghiên cứu liên minh, 0,1 nghĩa là nhanh hơn 10%. */
export interface Boost { study: number; train: number }
/** seaOpensAt: lúc mở biên viễn, nơi có các Bến Thuyền. worldDay: ngày thứ mấy của thế giới, để tính Đuổi Kịp. */
export interface Rules extends LearnRules {
  seaOpensAt: number; worldDay: number;
  /** Những tướng đang ở ngoài trại. */
  busy: readonly General[];
  /** Đợt thiên tai sắp tới, trại đang ở khu nào, mức độ và số ngày miễn cho người mới. */
  event: NatureEvent | undefined; zone: Zone; severity: number; exemptDays: number;
}

/** Thực hiện lệnh trên bản sao của trại. Báo lỗi thì bản sao bị bỏ, trại không đổi gì. */
export function applyOrder(camp: CampState, order: CampOrder, origin: Origin, boost: Boost, rules: Rules): void {
  const { now, pace } = rules;
  const start = (price: Price, from = now, faster = 0) => {
    if (!canPay(camp, price.cost)) throw new CommandError("Chưa đủ tài nguyên.");
    pay(camp, price.cost);
    return { id: randomUUID(), startAt: from, endAt: from + Math.ceil((price.seconds * 1000) / pace / (1 + faster)), paid: price.cost };
  };

  const trainBoost = (1 + boost.train) * craftSpeed(camp) * thriftPace(camp) * (1 + perk(camp, "train")) - 1;

  if (camp.war.occupied && (order.t === "build" || order.t === "upgrade" || order.t === "train" || order.t === "learn" || order.t === "promote")) throw new CommandError("Trại đang bị chiếm nên không xây và luyện được. Hãy giải vây trước.");
  switch (order.t) {
    case "build":
    case "upgrade": {
      const { building } = order;
      const fresh = camp.buildings[building].level === 0;
      if (order.t === "build" && !fresh) throw new CommandError("Nhà này đã có rồi.");
      if (order.t === "upgrade" && fresh) throw new CommandError("Nhà này chưa dựng. Hãy chọn chỗ dựng trước.");
      if (camp.jobs.some((j) => j.kind === "build" && j.building === building)) throw new CommandError("Nhà này đang được xây.");
      const blocked = upgradeBlocked(camp, building);
      if (blocked) throw new CommandError(blocked);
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
      if (BRANCH[branch].at !== barracks) throw new CommandError("Trại này không luyện loại quân đó.");
      if (isShip(branch)) {
        if (!branchUnlocked(camp, branch)) throw new CommandError(`Cần Bậc Trại ${SHIP[branch].marks} để đóng ${BRANCH[branch].name}.`);
        if (rules.seaOpensAt > now) throw new CommandError("Biên viễn chưa mở nên chưa tới được Bến Thuyền.");
      } else if (isFlyer(branch) && batchLimit(camp, barracks) && !branchUnlocked(camp, branch)) throw new CommandError(`Cần Bậc Trại ${FLYER[branch].marks} để luyện ${BRANCH[branch].name}.`);
      else if (!isRegional(branch) && !branchUnlocked(camp, branch)) throw new CommandError(batchLimit(camp, barracks) ? "Bậc Trại chưa đủ để luyện binh chủng này." : "Bãi tập này chưa dựng.");
      requireBatch(camp, barracks, tier, count);
      if (count > recruitLimit(camp)) throw new CommandError("Lính không được nhiều hơn dân. Hãy nâng Bậc Trại để có thêm chỗ ở.");
      if (isRegional(branch)) requireLore(camp, branch, count, rules);
      else requireMaterials(camp, branch, count);
      const job = start(trainPrice(tier, count), queue.at(-1)?.endAt, trainBoost);
      const materials: Materials | null = troopMaterial(branch) ? takeMaterials(camp, branch, materialsNeeded(count)) : null;
      camp.jobs.push({ kind: "train", barracks, branch, tier, count, part: batchPart(camp, barracks, count), ...(materials && { materials }), ...job });
      return;
    }
    case "learn": {
      const { branch, count } = order;
      const tier = order.tier as Tier;
      const { role, at } = BRANCH[branch];
      const barracks = at as Barracks;
      requireBatch(camp, barracks, tier, count);
      const from = { [troopKey(role as Branch, tier)]: count };
      requireTroops(camp, from);
      requireLore(camp, branch, count, rules);
      const job = start(learnPrice(tier, count), trainingQueue(camp, barracks).at(-1)?.endAt, trainBoost);
      addTroops(camp.troops, from, -1);
      camp.jobs.push({ kind: "learn", barracks, branch, tier, count, part: batchPart(camp, barracks, count), from, materials: takeMaterials(camp, branch, materialsNeeded(count)), ...job });
      return;
    }
    case "promote": {
      const { branch, count } = order;
      const tier = order.tier as Tier;
      const barracks = BRANCH[branch].at;
      requireBatch(camp, barracks, tier, count);
      if (promotable(camp, branch, tier) < count) throw new CommandError("Trong trại không đủ lính bậc thấp để nâng.");
      const from = promoteFrom(camp, branch, tier, count);
      const job = start(promotePrice(tier, from), trainingQueue(camp, barracks).at(-1)?.endAt, trainBoost);
      addTroops(camp.troops, from, -1);
      camp.jobs.push({ kind: "learn", barracks, branch, tier, count, part: batchPart(camp, barracks, count), from, materials: {}, ...job });
      return;
    }
    case "leaderUnlock": {
      const blocked = unlockBlocked(camp, order.general);
      if (blocked) throw new CommandError(blocked);
      unlockLeader(camp, order.general);
      return;
    }
    case "leaderSkill": {
      const blocked = skillBlocked(camp, order.general, order.skill);
      if (blocked) throw new CommandError(blocked);
      raiseSkill(camp, order.general, order.skill);
      return;
    }
    case "leaderGround": {
      const own = camp.leaders.owned[order.general];
      if (!own) throw new CommandError(`Bạn chưa có ${GENERAL[order.general].name}.`);
      own.ground = order.ground;
      return;
    }
    case "leaderPairs": {
      const blocked = pairsBlocked(camp, order.pairs);
      if (blocked) throw new CommandError(blocked);
      camp.leaders.pairs = order.pairs.map(({ chief, deputy }) => ({ chief, ...(deputy && { deputy }) }));
      return;
    }
    case "gearWear":
    case "gearPick":
    case "gearBreak":
    case "gearTrade": {
      const blocked = order.t === "gearWear" ? wearGear(camp, order.general, order.kind, order.grade, rules.busy, now)
        : order.t === "gearPick" ? pickGear(camp, order.grade, order.kind)
          : order.t === "gearBreak" ? breakGear(camp, order.kind, order.grade) : tradeGear(camp, order.kind, order.grade);
      if (blocked) throw new CommandError(blocked);
      return;
    }
    case "cancel": {
      const job = camp.jobs.find((j) => j.id === order.jobId);
      if (job?.kind !== "train" && job?.kind !== "learn") throw new CommandError("Mẻ luyện này đã xong hoặc không còn.");
      // Bỏ học quân vùng giữa chừng thì lính về lại như cũ, nhưng chỉ lấy lại được một phần chi phí. Nâng bậc thì lấy lại đủ như luyện mới.
      const share = job.kind === "learn" && !isPromotion(job) ? REGIONAL_TRAINING.refund : 1;
      pay(camp, Object.fromEntries(Object.entries(job.paid).map(([r, n]) => [r, Math.floor(n * share)])), 1);
      returnMaterials(camp, job.materials ?? {}, share);
      if (job.kind === "learn") addTroops(camp.troops, job.from);
      shiftQueue(camp, job, Math.max(now, job.startAt) - job.endAt);
      camp.jobs.splice(camp.jobs.indexOf(job), 1);
      return;
    }
    case "speedup": {
      const job = camp.jobs.find((j) => j.id === order.jobId);
      if (!job) throw new CommandError("Việc này đã xong.");
      if (job.startAt > now) throw new CommandError("Mẻ này còn đang chờ. Hãy rút ngắn mẻ đang luyện trước.");
      // Chỉ trừ đúng số giây việc này còn lại, phần lẻ của phút vẫn nằm trong kho.
      const seconds = Math.min(order.minutes * 60, Math.ceil((job.endAt - now) / 1000));
      if (seconds > Math.round(camp.speedupMinutes * 60)) throw new CommandError("Bạn không còn đủ phút rút ngắn.");
      camp.speedupMinutes = Math.round(camp.speedupMinutes * 60 - seconds) / 60;
      hasten(camp, job, seconds * 1000, now);
      return;
    }
    case "flameJob": {
      const job = camp.jobs.find((j) => j.id === order.jobId);
      if (!job) throw new CommandError("Việc này đã xong.");
      if (job.startAt > now) throw new CommandError("Mẻ này còn đang chờ. Hãy rút ngắn mẻ đang luyện trước.");
      const used = Math.min(order.count, flamesToFinish(job, now));
      spendFlames(camp, used);
      hasten(camp, job, used * flameRules().phut * 60_000, now);
      return;
    }
    case "flameStudy": {
      if (camp.jobs.some((j) => j.kind === "study")) throw new CommandError("Đang học một thứ khác rồi.");
      const price = studyPrice(camp);
      if (!price) throw new CommandError("Đã học hết các bậc lính.");
      if (price.blocked) throw new CommandError(price.blocked);
      const flames = flamesToStudy(camp);
      if (flames === null) throw new CommandError(`Máy chủ không cho học bằng ${FLAME_NAME}.`);
      if (flames > order.count) throw new CommandError("Giá vừa đổi. Hãy xem lại rồi bấm.");
      spendFlames(camp, flames);
      camp.jobs.push({ kind: "study", ...start({ cost: {}, seconds: price.seconds }, now, boost.study) });
      return;
    }
    case "flameLeader": {
      const { general } = order;
      const aid = leaderAid(camp, general, now, pace);
      if (!aid) throw new CommandError("Tướng này không cần hoặc không dùng được.");
      if (rules.busy.includes(general)) throw new CommandError("Tướng đang ở ngoài trại. Gọi về rồi mới chăm được.");
      if ((camp.leaders.owned[general]?.heldUntil ?? 0) > now) throw new CommandError("Tướng đang bị bắt.");
      if (aid.kind === "revive" && camp.buildings.dai_tuong.level < 1) throw new CommandError("Cần dựng Đá Khắc Tên trước.");
      if (aid.cost > order.count) throw new CommandError("Giá vừa đổi. Hãy xem lại rồi bấm.");
      // Hồi máu tướng thì luôn dùng được Lửa, gọi lại tướng đã mất vẫn theo `dung_khac`.
      spendFlames(camp, aid.cost, aid.kind === "heal");
      aidLeader(camp, general, now);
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
    case "meal": {
      if (!isShort(camp)) throw new CommandError("Thức ăn còn đủ hơn một ngày, chưa cần ăn dè.");
      camp.nature.meal = order.meal;
      return;
    }
    case "guard": {
      const { event, zone, severity, exemptDays } = rules;
      if (event && event.strikeAt !== order.at) throw new CommandError("Lịch thiên tai vừa đổi. Hãy xem lại rồi phòng.");
      const blocked = guardBlocked(camp, event, zone, exemptDays, now, pace);
      if (blocked) throw new CommandError(blocked);
      if (!canPay(camp, guardPrice(camp, event!, zone, severity))) throw new CommandError("Chưa đủ vật liệu để phòng.");
      prepareCamp(camp, event!, zone, severity);
      if (event!.kind !== "dien_tap") earn(camp, "phong_chung", pace, { once: "phong" });
      return;
    }
    case "repair": {
      const blocked = repairBlocked(camp);
      if (blocked) throw new CommandError(blocked);
      startRepair(camp, now, pace);
      return;
    }
    case "cure": {
      const blocked = cureBlocked(camp);
      if (blocked) throw new CommandError(blocked);
      startCure(camp, now, pace);
      return;
    }
    case "study": {
      if (camp.jobs.some((j) => j.kind === "study")) throw new CommandError("Đang học một thứ khác rồi.");
      const price = studyPrice(camp);
      if (!price) throw new CommandError("Đã học hết các bậc lính.");
      if (price.blocked) throw new CommandError(price.blocked);
      camp.jobs.push({ kind: "study", ...start(price, now, boost.study) });
      return;
    }
    case "research": {
      if (camp.jobs.some((j) => j.kind === "research")) throw new CommandError("Đang nghiên cứu một thứ khác rồi.");
      const price = researchPrice(camp, order.tech);
      if (!price) throw new CommandError("Nghiên cứu này đã lên hết cấp.");
      if (price.blocked) throw new CommandError(price.blocked);
      camp.jobs.push({ kind: "research", tech: order.tech, ...start(price, now, boost.study) });
      return;
    }
    case "oathTrain": {
      const blocked = oathBlocked(camp, order.skill);
      if (blocked) throw new CommandError(blocked);
      trainOath(camp, order.skill);
      return;
    }
    case "carve": {
      const blocked = carveBlocked(camp, order.craft, rules.worldDay);
      if (blocked) throw new CommandError(blocked);
      carve(camp, order.craft, rules.worldDay);
      return;
    }
    case "quirk": {
      const blocked = quirkBlocked(camp, order.quirk);
      if (blocked) throw new CommandError(blocked);
      chooseQuirk(camp, order.quirk);
      return;
    }
    case "quirkReset": {
      const blocked = resetBlocked(camp);
      if (blocked) throw new CommandError(blocked);
      resetQuirks(camp);
      return;
    }
    case "tidy": {
      const waiting = untidyYards(camp, pace);
      const held = Object.values(camp.lore.yard ?? {}).some((n) => n >= 1);
      if (!waiting.length && !held) throw new CommandError("Hôm nay các bãi đã dọn xong rồi, chưa có gì để thu.");
      collectYards(camp);
      // Điểm nghề vẫn chỉ tính lần đầu mỗi ngày.
      for (const b of waiting) earn(camp, "don_bai", pace, { once: `don:${b}` });
      if (waiting.length) {
        camp.stats.tidied++;
        tally(camp, "tidied", 1);
      }
      return;
    }
    case "resplit": {
      const blocked = resplitBlocked(camp, order.ranks);
      if (blocked) throw new CommandError(blocked);
      Object.assign(camp.craft, { ranks: { ...order.ranks }, resplit: false });
      return;
    }
    case "claim": {
      const quest = openQuest(camp, order.quest);
      if (!quest) throw new CommandError("Nhiệm vụ này chưa mở.");
      if (camp.claimed.includes(quest.id)) throw new CommandError("Bạn đã nhận thưởng nhiệm vụ này rồi.");
      if (!questDone(camp, quest)) throw new CommandError("Nhiệm vụ này chưa xong.");
      const { bag, minutes } = questReward(camp, quest.id);
      pay(camp, bag, 1);
      camp.speedupMinutes += minutes;
      camp.claimed.push(quest.id);
      return;
    }
    case "moveOrderCraft": {
      const cost = moveOrderPrice(camp);
      if (!canPay(camp, cost)) throw new CommandError("Chưa đủ tài nguyên.");
      pay(camp, cost);
      camp.moveOrders++;
      return;
    }
    case "claim_event": {
      const blocked = claimEvent(camp, order.event, now);
      if (blocked) throw new CommandError(blocked);
      return;
    }
    case "claim_inner": {
      if (!innerReady(camp, order.task, pace)) throw new CommandError(innerClaimed(camp, order.task, pace) ? "Hôm nay bạn đã nhận thưởng việc này rồi." : "Việc hôm nay chưa xong.");
      pay(camp, rewardBag(camp, INNER_TASKS[order.task].trips), 1);
      camp.speedupMinutes += INNER_TASKS[order.task].minutes;
      markInner(camp, order.task);
      return;
    }
    case "claim_daily": {
      if (!dailyReady(camp, order.craft, pace)) throw new CommandError(dailyClaimed(camp, order.craft, pace) ? "Hôm nay bạn đã nhận thưởng việc này rồi." : "Việc hôm nay chưa xong.");
      pay(camp, rewardBag(camp, DAILY_REWARD.trips), 1);
      camp.speedupMinutes += DAILY_REWARD.minutes;
      markDaily(camp, order.craft);
      return;
    }
  }
}

function spendFlames(camp: CampState, count: number, always = false): void {
  if (!always) requireFlameUses();
  if (camp.flames.held < count) throw new CommandError(`Bạn không đủ ${FLAME_NAME}.`);
  camp.flames.held -= count;
}

function requireFlameUses(): void {
  if (!flameRules().dung_khac) throw new CommandError(`${FLAME_NAME} giờ chỉ dùng để đặt lại nét riêng.`);
}

export function requireTroops(camp: CampState, troops: Troops): void {
  for (const [key, count] of Object.entries(troops)) {
    if ((camp.troops[key] ?? 0) < count) throw new CommandError("Trong trại không đủ số lính này.");
  }
}

function requireBatch(camp: CampState, barracks: Yard, tier: Tier, count: number): void {
  if (tier > camp.tier) throw new CommandError(`Cần học ${TIER[tier].name} ở Hang Bí Truyền trước.`);
  if (trainingQueue(camp, barracks).length >= TRAINING.queue) throw new CommandError("Trại này đã có một mẻ đang luyện và một mẻ chờ.");
  if (count > batchLimit(camp, barracks)) throw new CommandError(`Mỗi mẻ tối đa ${batchLimit(camp, barracks)} lính.`);
}
/** Đủ điều kiện học quân vùng và đủ vật liệu. */
function requireLore(camp: CampState, troop: Regional, count: number, rules: LearnRules): void {
  const blocked = regionalBlocked(camp, troop, rules);
  if (blocked) throw new CommandError(blocked);
  requireMaterials(camp, troop, count);
}
/** Quân vùng và thuyền lớn tốn vật liệu. Loại không tốn thì qua luôn. */
function requireMaterials(camp: CampState, troop: Troop, count: number): void {
  const material = troopMaterial(troop);
  const need = materialsNeeded(count);
  if (material && materialsHeld(camp, troop) < need) throw new CommandError(`Cần ${need} ${MATERIAL_NAME[material].toLowerCase()}.`);
}

const trainingQueue = (camp: CampState, barracks: Yard) =>
  camp.jobs.filter((j) => (j.kind === "train" || j.kind === "learn") && j.barracks === barracks).sort((a, b) => a.startAt - b.startAt);

/** Rút bớt thời gian của một việc đang chạy, các mẻ chờ sau nó cũng sớm lên. */
export function hasten(camp: CampState, job: Job, ms: number, now: number): void {
  const cut = Math.min(ms, job.endAt - now);
  shiftQueue(camp, job, -cut);
  job.endAt -= cut;
}
/** Mẻ đang chờ sau `job` trong cùng trại được kéo sớm lên. */
function shiftQueue(camp: CampState, job: Job, by: number): void {
  if (job.kind !== "train" && job.kind !== "learn") return;
  for (const next of trainingQueue(camp, job.barracks)) {
    if (next.startAt < job.endAt || next === job) continue;
    next.startAt += by;
    next.endAt += by;
  }
}
