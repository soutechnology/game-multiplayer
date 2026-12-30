import { supply } from "./supply.ts";
import { TECH_MAX, perk, techBase, techMarks, type OathState, type Tech } from "./tech.ts";
import { tuning } from "./tuning.ts";
import { tally, type EventProgress } from "./sukien.ts";
import {
  BARRACKS, BRANCH, BRANCHES, FLYER, FLYERS, GROUND_NAME, REGIONAL, REGIONALS, REGIONAL_TRAINING, SHIP, SHIPS, TROOPS, isRegional, loadOf, BRANCH_UNLOCK, BUILDERS, BUILDING, BUILDINGS, HEALING, FREE_FINISH_MINUTES, HOME_LAND, LAND_BONUS, NEW_BUILDING, ORIGIN, PEOPLE, POINTS, PRODUCER, RESOURCES, START, TIER, TIERS, TRAINING, levelRow, plotSize, isMaterial,
  type Bag, type Barracks, type Building, type Leader, type Origin, type Regional, type Resource, type Tier, type Troop, type Yard, type Good, type Goods, type Material,
} from "./balance.ts";
import { FACTION_NAME, type Faction } from "./constants.ts";
import { CRAFT, DEED_LIMIT, SIZE, buildingShare, campRow, campScale, craftGain, earn, marksOf, maxSize, newCraft, quirk, type CraftState } from "./craft.ts";
import { leadersPower, newLeaders, type LeaderState } from "./leaders.ts";
import { boonShare, calmNature, natureDue, settleNature, sickCount, working, type NatureState } from "./nature.ts";
import { REGION, regionMaterial, troopMaterial, type Region } from "./regions.ts";
import { SIEGE, peacefulWar, type WarState } from "./war.ts";
import { noFlames, type Flames } from "./flame.ts";
import { MOVE_ORDER } from "./alliance.ts";

const HOUR = 3_600_000;
const DAY = 24 * HOUR;

/** Khóa là "<loại quân>:<bậc>", giá trị là số lính. */
export type Troops = Record<string, number>;
export const troopKey = (branch: Troop, tier: Tier) => `${branch}:${tier}`;
export function parseTroop(key: string): { branch: Troop; tier: Tier } {
  const [branch, tier] = key.split(":");
  return { branch: branch as Troop, tier: Number(tier) as Tier };
}
export const isTroopKey = (key: string): boolean => {
  const { branch, tier } = parseTroop(key);
  return TROOPS.includes(branch) && TIERS.includes(tier) && key === troopKey(branch, tier);
};
export const countTroops = (troops: Troops): number => Object.values(troops).reduce((a, b) => a + b, 0);
export function addTroops(into: Troops, from: Troops, sign: 1 | -1 = 1): void {
  for (const [key, count] of Object.entries(from)) {
    const left = (into[key] ?? 0) + sign * count;
    if (left > 0) into[key] = left;
    else delete into[key];
  }
}

/** Số món của từng vật liệu. */
export type Materials = Partial<Record<Material, number>>;
/** Trại đang ở vùng nào từ lúc nào, và kho vật liệu. */
/** yard: thứ bốn bãi sản xuất đã làm ra mà chưa thu vào kho. */
export interface Lore { region: Region; since: number; materials: Materials; yard?: Partial<Bag>; /** Trại hết sạch thức ăn từ lúc này, không có là đang còn ăn. */ starvedAt?: number }

/** helpers: những đồng minh đã giúp việc này. */
export type Job = { id: string; startAt: number; endAt: number; paid: Partial<Bag>; helpers?: string[] } & (
  | { kind: "build"; building: Building }
  /** part: mẻ nhỏ thì chỉ được một phần điểm nghề. */
  | { kind: "train"; barracks: Yard; branch: Troop; tier: Tier; count: number; part?: number; materials?: Materials }
  /** Lính cũ học lên quân vùng, hoặc lên bậc cao hơn của chính loại đó. from: những người đang học. */
  | { kind: "learn"; barracks: Yard; branch: Troop; tier: Tier; count: number; part?: number; from: Troops; materials: Materials }
  | { kind: "heal"; troops: Troops }
  | { kind: "study" }
  | { kind: "research"; tech: Tech }
);

export interface Stats {
  trained: number; trainedTier2: number; healed: number;
  wins: number; bestBeast: number; trips: number;
  /** Số khối mây do trinh sát mở. */
  scouted: number;
  /** Số đạo nhiều nhất từng ở ngoài trại cùng lúc. */
  armiesOut: number;
  /** Số lần dọn bãi sản xuất, và số lần vào liên minh, giúp đồng minh hoặc đổi hàng. */
  tidied: number; friends: number;
  web: number; mobile: number;
}

/** Toàn bộ tiến trình trong trại của một người chơi, đúng tại thời điểm `at`. */
export interface CampState {
  at: number;
  /** Lần cuối người chơi có mặt, để tính luật vắng mặt. */
  seenAt: number;
  resources: Bag;
  /** Dân, chưa tính lính. Lính đang luyện vẫn là dân. */
  people: number;
  /** Lính đang ở ngoài trại, kể cả người bị thương đi cùng. */
  away: number;
  /** Đã hết thức ăn liền bao nhiêu giờ, tính từ lần gần nhất có lính phải về làm dân. */
  hungryHours: number;
  speedupMinutes: number;
  /** Số Lệnh Dời Trại đang giữ. Xem MOVE_ORDER. */
  moveOrders: number;
  /** Lửa Thiêng, chỉ có từ xem quảng cáo. Xem flame.ts. */
  flames: Flames;
  /** level là cỡ nhà: 0 chưa dựng, 1 nhỏ, 2 vừa, 3 lớn. */
  buildings: Record<Building, { level: number; x: number; y: number }>;
  troops: Troops;
  wounded: Troops;
  jobs: Job[];
  tier: Tier;
  stats: Stats;
  claimed: string[];
  /** Tiến độ và phần đã nhận của các sự kiện theo mùa. */
  events: EventProgress;
  /** Số lượt thu thập trong ngày, để tính luật Đủ Sức. */
  gather: { day: number; count: number };
  /** Ngọc Triều, tài nguyên quý chỉ có ở vùng giữa. */
  gems: number;
  war: WarState;
  lore: Lore;
  leaders: LeaderState;
  craft: CraftState;
  nature: NatureState;
  /** Cấp các nghiên cứu ở Hang Bí Truyền. */
  tech?: Partial<Record<Tech, number>>;
  /** Công và kỹ năng liên minh. */
  oath?: OathState;
}

export function newCamp(now: number, region: Region = "moc_khe", leader?: Leader, pace = 1): CampState {
  const troops = { ...START.troops } as Troops;
  const craft = newCraft(now + (DEED_LIMIT.doubleDays * DAY) / pace, [region]);
  return {
    at: now, seenAt: now, resources: startResources(), people: housing({ craft }) - countTroops(troops), away: 0, hungryHours: 0,
    speedupMinutes: START.speedupMinutes, moveOrders: MOVE_ORDER.start, flames: noFlames(),
    buildings: Object.fromEntries(BUILDINGS.map((b) => [b, { level: b === "nha_chinh" ? 1 : 0, x: BUILDING[b].at[0], y: BUILDING[b].at[1] }])) as CampState["buildings"],
    troops, wounded: {}, jobs: [], tier: 1, craft,
    stats: { trained: 0, trainedTier2: 0, healed: 0, wins: 0, bestBeast: 0, trips: 0, scouted: 0, armiesOut: 0, tidied: 0, friends: 0, web: 0, mobile: 0 },
    claimed: [], events: { got: {}, used: {} }, gather: { day: 0, count: 0 }, gems: 0, war: peacefulWar(),
    lore: { region, since: now, materials: {} }, leaders: newLeaders(leader), nature: calmNature(now),
  };
}

const startResources = (): Bag => Object.fromEntries(RESOURCES.map((r) => [r, Math.round(START.resources[r] * supply().khoi_dau)])) as Bag;

// ------------------------------------------------------------------ Người và lương thực

/** Chỗ ở cho dân và lính. */
export function housing(camp: Pick<CampState, "craft">): number {
  const { armies, capacity } = campRow(camp);
  return Math.floor(PEOPLE.housing * armies * capacity * (1 + craftGain(camp, "quay_quan") + quirk(camp, "bep_lua")) + 1e-6);
}
export const jobTroops = (camp: CampState) => camp.jobs.reduce((n, j) => n + (j.kind === "heal" ? countTroops(j.troops) : 0), 0);
/** Lính đang học lên quân vùng: vẫn ăn, nhưng chưa ra trận được. */
export const learners = (camp: CampState) => camp.jobs.reduce((n, j) => n + (j.kind === "learn" ? j.count : 0), 0);
export const soldiersHome = (camp: CampState) => countTroops(camp.troops) + countTroops(camp.wounded) + jobTroops(camp) + learners(camp) + sickCount(camp);
export const soldiersTotal = (camp: CampState) => soldiersHome(camp) + camp.away;
export const inTraining = (camp: CampState) => camp.jobs.reduce((n, j) => n + (j.kind === "train" ? j.count : 0), 0);

/** Ăn dè: thức ăn bền gấp đôi, quân yếu đi, xây và luyện chậm hơn. Dưới hours giờ thức ăn thì trại phải chọn, đủ gấp đôi thì thôi. */
export const THRIFT = { eats: 0.5, power: 0.95, slow: 0.2, hours: 24 } as const;
export const isThrifty = ({ nature }: Pick<CampState, "nature">): boolean => nature.meal === "de";
/** Xây và luyện chỉ còn làm được chừng này phần khi ăn dè. */
export const thriftPace = (camp: Pick<CampState, "nature">): number => (isThrifty(camp) ? 1 - THRIFT.slow : 1);
/** Nếu ăn no thì thức ăn còn đủ bao nhiêu giờ. */
export function fullMealHours(camp: CampState): number {
  const { income, eaten } = ratesPerHour(camp);
  const full = eaten / (isThrifty(camp) ? THRIFT.eats : 1);
  return full <= income.luong ? Infinity : stockWithYard(camp, "luong") / (full - income.luong);
}
/** Thức ăn còn chưa đủ một ngày. */
export const isShort = (camp: CampState): boolean => fullMealHours(camp) < THRIFT.hours;
/** Hết thiếu thì về ăn no. Người vắng mặt mà trại sắp hết thức ăn thì trại tự ăn dè. */
function chooseMeal(camp: CampState): void {
  const { nature } = camp;
  if (nature.meal && fullMealHours(camp) >= 2 * THRIFT.hours) nature.meal = null;
  if (!nature.meal && camp.at - camp.seenAt >= THRIFT_AFTER && isShort(camp)) nature.meal = "de";
}
const THRIFT_AFTER = HOUR;
/** Còn bao nhiêu mili giây nữa thì trại đổi cách ăn, để settle dừng đúng lúc đó. */
function mealTurn(camp: CampState): number {
  const { income, eaten } = ratesPerHour(camp);
  const full = eaten / (isThrifty(camp) ? THRIFT.eats : 1);
  const gain = income.luong - eaten;
  const target = (camp.nature.meal ? 2 : 1) * THRIFT.hours * (full - income.luong);
  const hours = gain === 0 ? Infinity : (target - stockWithYard(camp, "luong")) / gain;
  const waits = camp.seenAt + THRIFT_AFTER - camp.at;
  return Math.min(hours > 0 ? hours * HOUR : Infinity, waits > 0 ? waits : Infinity);
}

/** Mức tăng giảm mỗi giờ của từng loại tài nguyên, tính bằng đơn vị tài nguyên. */
/** yards là phần của income do bãi sản xuất làm, phần này dồn ở bãi chờ thu. */
export function ratesPerHour(camp: CampState, at = camp.at): { income: Bag; eaten: number; yards: Bag } {
  const absent = at - camp.seenAt;
  const income = {} as Bag;
  const yards = Object.fromEntries(RESOURCES.map((r) => [r, 0])) as Bag;
  for (const resource of RESOURCES) {
    income[resource] = (camp.people * PEOPLE.workPerDay) / 24 / RESOURCES.length / POINTS[resource] * supply().san_xuat[resource];
  }
  if (absent < PEOPLE.producerStoresHours * HOUR) {
    for (const [building, resource] of Object.entries(PRODUCER) as [Building, Resource][]) {
      const made = ((campRow(camp).output * buildingShare(camp, building) * working(camp, building)) / POINTS[resource]) * (camp.war.occupied ? 0.5 : 1) * supply().san_xuat[resource] * (1 + perk(camp, "yield"));
      income[resource] += made;
      yards[resource] += made;
    }
  }
  const soldiersEat = soldiersTotal(camp) * PEOPLE.soldierEatsPerDay * (absent >= PEOPLE.awayHours * HOUR ? PEOPLE.awayEats : 1);
  return { income, eaten: ((camp.people * PEOPLE.eatPerDay + soldiersEat) / 24) * (isThrifty(camp) ? THRIFT.eats : 1), yards };
}

/** Bãi này đã dồn đủ để thu: ít nhất mười phút làm việc. */
export function yardReady(camp: CampState, building: Building): number {
  const resource = PRODUCER[building];
  if (!resource || camp.buildings[building].level === 0) return 0;
  const held = camp.lore.yard?.[resource] ?? 0;
  return held >= Math.max(1, ratesPerHour(camp).yards[resource] / 6) ? Math.floor(held) : 0;
}

/** Chuyển mọi thứ đang dồn ở bãi vào kho. */
export function collectYards(camp: CampState): void {
  for (const resource of RESOURCES) camp.resources[resource] += camp.lore.yard?.[resource] ?? 0;
  delete camp.lore.yard;
}

/** Của trong kho cộng phần đang dồn ở bãi. */
export const stockWithYard = (camp: CampState, resource: Resource): number => camp.resources[resource] + (camp.lore.yard?.[resource] ?? 0);

/** Lấy tối đa chừng này: kho trước, thiếu thì lấy ở bãi. Trả về số đã lấy. */
export function drawStock(camp: CampState, resource: Resource, amount: number): number {
  const want = Math.max(0, amount);
  const fromStore = Math.min(want, Math.max(0, camp.resources[resource]));
  const { yard } = camp.lore;
  const fromYard = Math.min(want - fromStore, yard?.[resource] ?? 0);
  camp.resources[resource] -= fromStore;
  if (yard && fromYard > 0) yard[resource] = yard[resource]! - fromYard;
  return fromStore + fromYard;
}

/** Còn bao nhiêu giờ thì hết thức ăn, tính cả phần ở bãi. Infinity khi thu nhiều hơn ăn. */
export function foodHoursLeft(camp: CampState): number {
  const { income, eaten } = ratesPerHour(camp);
  return eaten <= income.luong ? Infinity : stockWithYard(camp, "luong") / (eaten - income.luong);
}
export const isHungry = (camp: CampState) => stockWithYard(camp, "luong") <= 0 && foodHoursLeft(camp) === 0;
/** Lúc trại hết sạch thức ăn: đã đói thì là lúc bắt đầu đói, còn ăn thì là lúc sẽ cạn. Infinity khi không bao giờ cạn. */
export const starvedFrom = (camp: CampState): number => camp.lore.starvedAt ?? camp.at + foodHoursLeft(camp) * HOUR;

/** Lính nhiều hơn dân nuôi được. */
export const surplusSoldiers = (camp: CampState) => Math.max(0, Math.ceil((soldiersTotal(camp) - camp.people) / 2));

/** Lính trong trại sẽ về làm dân ở lần tới nếu hết thức ăn, bậc thấp đi trước. */
export function nextDemob(camp: CampState): Troops {
  const leaving: Troops = {};
  let left = Math.min(surplusSoldiers(camp), Math.ceil(countTroops(camp.troops) * PEOPLE.demobShare));
  for (const key of Object.keys(camp.troops).sort((a, b) => parseTroop(a).tier - parseTroop(b).tier || a.localeCompare(b))) {
    const count = Math.min(left, camp.troops[key]!);
    if (count <= 0) continue;
    leaving[key] = count;
    left -= count;
  }
  return leaving;
}

/**
 * Đưa trại tới thời điểm `now`: cộng tài nguyên, trừ thức ăn, dân sinh thêm, việc nào xong thì hoàn thành đúng giờ của nó.
 * Máy chủ và client cùng chạy hàm này, nên con số trên màn hình khớp với máy chủ mà không cần gửi liên tục.
 * pace: tốc độ chơi thử, làm dân tăng và lính đói về làm dân nhanh theo.
 * Trả về lính vừa phải về làm dân vì hết thức ăn.
 */
export function settle(camp: CampState, now: number, online: boolean, pace = 1): Troops {
  const gone: Troops = {};
  if (online) camp.seenAt = Math.max(camp.seenAt, now);
  finishJobs(camp, pace);
  settleNature(camp, pace);
  while (camp.at < now) {
    chooseMeal(camp);
    const hungry = isHungry(camp);
    if (hungry) camp.lore.starvedAt ??= camp.at;
    else {
      camp.hungryHours = 0;
      delete camp.lore.starvedAt;
    }
    // Dừng đúng lúc hết thức ăn và đúng lúc lính về làm dân, để tính một lần hay nhiều lần đều ra như nhau.
    const turn = hungry ? (PEOPLE.demobHours - camp.hungryHours) / pace : foodHoursLeft(camp);
    const next = Math.min(
      now, camp.at + HOUR, camp.at + Math.max(1, Math.ceil(turn * HOUR)), camp.at + Math.max(1, Math.ceil(mealTurn(camp))),
      ...camp.jobs.map((j) => j.endAt), natureDue(camp),
      ...[PEOPLE.awayHours, PEOPLE.producerStoresHours].map((h) => camp.seenAt + h * HOUR).filter((t) => t > camp.at),
    );
    const hours = (next - camp.at) / HOUR;
    const { income, eaten, yards } = ratesPerHour(camp);
    for (const resource of RESOURCES) {
      // Bãi lương dồn như gỗ, đá. Ăn kho trước, kho cạn thì ăn tiếp phần đã dồn, nên không ai đói chỉ vì quên thu.
      const piled = yards[resource] * hours;
      camp.resources[resource] += income[resource] * hours - piled;
      if (piled > 0) {
        const held = camp.lore.yard?.[resource] ?? 0;
        (camp.lore.yard ??= {})[resource] = Math.min(held + piled, Math.max(held, yards[resource] * PEOPLE.producerStoresHours));
      }
    }
    drawStock(camp, "luong", eaten * hours);
    const room = housing(camp);
    const free = room - camp.people - soldiersTotal(camp);
    if (free > 0) camp.people += Math.min(free, room * PEOPLE.growthPerDay * (hours / 24) * pace);
    const local = regionMaterial(camp.lore.region);
    if (local) addMaterial(camp, local, (REGIONAL_TRAINING.campPerDay * hours * pace) / 24);
    camp.at = next;
    if (hungry) camp.hungryHours += hours * pace;
    if (camp.hungryHours >= PEOPLE.demobHours) {
      camp.hungryHours = 0;
      const leaving = nextDemob(camp);
      addTroops(camp.troops, leaving, -1);
      addTroops(gone, leaving);
      camp.people += countTroops(leaving);
    }
    finishJobs(camp, pace);
    settleNature(camp, pace);
  }
  return gone;
}

/** Điểm nghề tính lúc việc xong, nên hủy giữa chừng thì không được gì. */
function finishJobs(camp: CampState, pace: number): void {
  const done = camp.jobs.filter((j) => j.endAt <= camp.at).sort((a, b) => a.endAt - b.endAt);
  if (!done.length) return;
  camp.jobs = camp.jobs.filter((j) => j.endAt > camp.at);
  for (const job of done) {
    switch (job.kind) {
      case "build":
        camp.buildings[job.building].level++;
        earn(camp, "dung_nha", pace);
        break;
      case "train":
        camp.people -= job.count;
        addTroops(camp.troops, { [troopKey(job.branch, job.tier)]: job.count });
        camp.stats.trained += job.count;
        tally(camp, "trained", job.count);
        if (job.tier >= 2) camp.stats.trainedTier2 += job.count;
        earn(camp, "luyen_me", pace, { share: job.part ?? 1 });
        break;
      case "learn":
        addTroops(camp.troops, { [troopKey(job.branch, job.tier)]: job.count });
        if (isPromotion(job) && job.tier >= 2) camp.stats.trainedTier2 += job.count;
        earn(camp, "luyen_me", pace, { share: job.part ?? 1 });
        break;
      case "heal":
        addTroops(camp.troops, job.troops);
        camp.stats.healed += countTroops(job.troops);
        tally(camp, "healed", countTroops(job.troops));
        break;
      case "study":
        camp.tier = (camp.tier + 1) as Tier;
        earn(camp, "hoc_xong", pace);
        break;
      case "research":
        (camp.tech ??= {})[job.tech] = (camp.tech[job.tech] ?? 0) + 1;
        earn(camp, "hoc_xong", pace);
        break;
    }
  }
}

/** Thể lực của quân hồi nhanh gấp mấy lần khi đứng yên hay nghỉ. */
export const vigorRecovery = (camp: Pick<CampState, "craft">) => 1 + quirk(camp, "ban_thu");

// ------------------------------------------------------------------ Chi phí và điều kiện

export interface Price { cost: Partial<Bag>; seconds: number }

/** Số đang có trong trại của một tài nguyên hay vật liệu. */
export const stockOf = (camp: CampState, good: Good): number => (isMaterial(good) ? camp.lore.materials[good] ?? 0 : camp.resources[good]);
const entries = (bag: Goods) => (Object.entries(bag) as [Good, number][]).filter(([, n]) => n);
export const canPay = (camp: CampState, cost: Goods) => entries(cost).every(([good, n]) => stockOf(camp, good) >= n);
export function pay(camp: CampState, cost: Goods, sign: 1 | -1 = -1): void {
  for (const [good, n] of entries(cost)) {
    if (isMaterial(good)) addMaterial(camp, good, sign * n);
    else camp.resources[good] += sign * n;
  }
}

/** Nhà đã dựng hoặc đang dựng, tức là đang chiếm chỗ trong trại. */
export const isStanding = (camp: CampState, building: Building) =>
  camp.buildings[building].level > 0 || camp.jobs.some((j) => j.kind === "build" && j.building === building);

/** Giá dựng một nhà, hoặc nâng cấp lên cỡ kế. */
export function upgradePrice(camp: CampState, building: Building, origin: Origin): Price {
  const next = camp.buildings[building].level + 1;
  if (next === 1) return { cost: { ...NEW_BUILDING.cost }, seconds: NEW_BUILDING.seconds };
  const { food, stone, seconds } = levelRow(SIZE[next]?.row ?? 1);
  // Cỡ từng có trước khi trại bị hủy thì nâng cấp lại rẻ và nhanh hơn.
  const again = next <= (camp.war.best[building] ?? 0);
  const cost = BUILDING[building].cost * (again ? SIEGE.rebuildCost : 1) * (1 - quirk(camp, "tay_kheo"));
  const time = BUILDING[building].cost * (again ? SIEGE.rebuildTime : 1);
  return {
    cost: { luong: Math.round(food * cost), go: Math.round(food * cost), da: Math.round(stone * cost) },
    seconds: Math.max(5, Math.round((seconds * time * (1 - (ORIGIN[origin].build ?? 0))) / craftSpeed(camp) / thriftPace(camp) / (1 + perk(camp, "build")))),
  };
}

/** Vì sao chưa dựng hay chưa nâng cấp được nhà này, null là được. Chưa xét tới tài nguyên và đội xây. */
export function upgradeBlocked(camp: CampState, building: Building): string | null {
  const next = camp.buildings[building].level + 1;
  // Loại nhà hay cỡ nhà nào từng có trước khi mất trại thì làm lại được ngay.
  if (next <= (camp.war.best[building] ?? 0)) return null;
  const { craft, marks = 0 } = BUILDING[building];
  if (next === 1) return marksOf(camp) < marks ? `Cần Bậc Trại ${marks}.` : null;
  if (atMaxSize(camp, building)) return "Nhà này đã ở cỡ lớn nhất.";
  const size = SIZE[next]!;
  if (marksOf(camp) >= size.marks || (craft && camp.craft.ranks[craft] >= size.rank)) return null;
  return `Cần ${craft ? `${CRAFT[craft].name} cấp ${size.rank} hoặc ` : ""}Bậc Trại ${size.marks}.`;
}
export const buildJobs = (camp: CampState) => camp.jobs.filter((j) => j.kind === "build");
export const freeBuilders = (camp: CampState) => BUILDERS - buildJobs(camp).length;
export const atMaxSize = (camp: CampState, building: Building) => camp.buildings[building].level >= maxSize(building);

/** Các loại quân chung của một trại, hoặc các loại thuyền của Bến Thuyền, kèm Bậc Trại cần có. */
export function branchesOf(barracks: Yard): { branch: Troop; marks: number }[] {
  if (barracks === "ben") return SHIPS.map((branch) => ({ branch, marks: SHIP[branch].marks }));
  if (barracks === "vach_to") return FLYERS.map((branch) => ({ branch, marks: FLYER[branch].marks }));
  return BRANCHES.filter((b) => BRANCH[b].at === barracks).map((branch, i) => ({ branch, marks: BRANCH_UNLOCK[i]! }));
}
export const regionalsOf = (barracks: Yard, faction: Faction): Regional[] => REGIONALS.filter((r) => BRANCH[r].at === barracks && (REGIONAL[r].faction ?? faction) === faction);
/** Bãi tập làm được bao nhiêu phần công suất, 0 là chưa dựng. Bến Thuyền nằm ngoài trại nên luôn đủ công suất. */
export const yardShare = (camp: CampState, yard: Yard) => (yard === "ben" ? 1 : buildingShare(camp, yard));
export const branchUnlocked = (camp: CampState, branch: Troop) => {
  const { at } = BRANCH[branch];
  if (yardShare(camp, at) === 0) return false;
  return marksOf(camp) >= (isRegional(branch) ? REGIONAL_TRAINING.marks : branchesOf(at).find((b) => b.branch === branch)!.marks);
};
export const trainPrice = (tier: Tier, count: number): Price => ({
  cost: { luong: TIER[tier].food * count, go: TIER[tier].food * count, quang: TIER[tier].flint * count },
  seconds: TIER[tier].seconds * count,
});
/** Mẻ này là lính cũ lên bậc, không phải học sang quân vùng. */
export const isPromotion = (job: { branch: Troop; from: Troops }): boolean => Object.keys(job.from).every((key) => parseTroop(key).branch === job.branch);
/** Lính bậc thấp hơn đang ở trong trại, nâng lên bậc này được. */
export const promotable = (camp: CampState, branch: Troop, tier: Tier): number => TIERS.reduce((n, t) => n + (t < tier ? camp.troops[troopKey(branch, t)] ?? 0 : 0), 0);
/** Chọn ai lên bậc: bậc sát nhất trước vì rẻ nhất. */
export function promoteFrom(camp: CampState, branch: Troop, tier: Tier, count: number): Troops {
  const from: Troops = {};
  let left = count;
  for (const t of [...TIERS].reverse()) {
    if (t >= tier || left <= 0) continue;
    const n = Math.min(left, camp.troops[troopKey(branch, t)] ?? 0);
    if (n > 0) from[troopKey(branch, t)] = n;
    left -= n;
  }
  return from;
}
/** Lên bậc chỉ trả phần tài nguyên chênh giữa hai bậc, thời gian bằng luyện mới ở bậc cao. */
export function promotePrice(tier: Tier, from: Troops): Price {
  const { cost, seconds } = trainPrice(tier, countTroops(from));
  for (const [key, n] of Object.entries(from)) {
    const paid = trainPrice(parseTroop(key).tier, n).cost;
    for (const r of RESOURCES) if (cost[r]) cost[r]! -= paid[r] ?? 0;
  }
  return { cost, seconds };
}
export const batchLimit = (camp: CampState, barracks: Yard) =>
  Math.floor(campRow(camp).capacity * yardShare(camp, barracks) * (barracks === "ben" ? 1 : working(camp, barracks)) * TRAINING.batch * (1 + quirk(camp, "bai_rong")) + 1e-6);
/** Mẻ này được bao nhiêu phần điểm nghề Chế tác. */
export const batchPart = (camp: CampState, barracks: Yard, count: number) => Math.min(1, count / Math.max(1, batchLimit(camp, barracks) * DEED_LIMIT.batch));
/** Xây, luyện và học nhanh thêm bao nhiêu nhờ nghề Chế tác. */
export const craftSpeed = (camp: Pick<CampState, "craft">) => 1 + craftGain(camp, "che_tac");

// ------------------------------------------------------------------ Quân vùng

export function addMaterial(camp: CampState, material: Material, count: number): void {
  camp.lore.materials[material] = (camp.lore.materials[material] ?? 0) + count;
}
/** Trả lại số vật liệu đã dùng, cả phần hoặc một phần. */
export function returnMaterials(camp: CampState, used: Materials, share = 1): void {
  for (const [material, count] of Object.entries(used) as [Material, number][]) addMaterial(camp, material, Math.floor(count * share));
}
export const materialsNeeded = (count: number) => Math.ceil(count * REGIONAL_TRAINING.material);
/** Số vật liệu đang có dùng được cho loại quân này. */
export const materialsHeld = (camp: CampState, troop: Troop) => { const material = troopMaterial(troop); return material ? Math.floor(stockOf(camp, material)) : 0; };
/** Lấy vật liệu ra dùng. Phải kiểm đủ trước khi gọi. */
export function takeMaterials(camp: CampState, troop: Troop, count: number): Materials {
  const material = troopMaterial(troop);
  if (!material) return {};
  addMaterial(camp, material, -count);
  return { [material]: count };
}

/** opensAt: lúc máy chủ cho học quân vùng. flags: những vùng đang có cờ sống của liên minh mình. */
export interface LearnRules { faction: Faction; now: number; pace: number; opensAt: number; flags: readonly Region[] }
/** Vì sao chưa luyện hay học được loại quân vùng này, null là được. Chưa xét tới tài nguyên và vật liệu. */
export function regionalBlocked(camp: CampState, troop: Regional, { faction, now, pace, opensAt, flags }: LearnRules): string | null {
  const { land, name, faction: owner } = REGIONAL[troop];
  if (owner && owner !== faction) return `Chỉ người phe ${FACTION_NAME[owner]} luyện được ${name}.`;
  if (!branchUnlocked(camp, troop)) return yardShare(camp, BRANCH[troop].at) === 0 ? `Cần dựng ${BUILDING[BRANCH[troop].at as Barracks].name} trước.` : `Cần Bậc Trại ${REGIONAL_TRAINING.marks}.`;
  if (opensAt > now) return "Máy chủ chưa tới ngày học quân vùng.";
  if (owner || flags.some((r) => REGION[r].land === land)) return null;
  const { region, since } = camp.lore;
  if (REGION[region].land !== land) return `Cần đặt trại hoặc cắm cờ liên minh ở vùng ${GROUND_NAME[land].toLowerCase()}.`;
  const left = since + (REGIONAL_TRAINING.campDays * 24 * HOUR) / pace - now;
  return left > 0 ? `Trại cần ở ${REGION[region].name} đủ ${REGIONAL_TRAINING.campDays} ngày.` : null;
}
export function learnPrice(tier: Tier, count: number): Price {
  const { cost, seconds } = trainPrice(tier, count);
  return { cost: Object.fromEntries(RESOURCES.filter((r) => cost[r]).map((r) => [r, Math.ceil(cost[r]! * REGIONAL_TRAINING.learn)])), seconds: seconds * REGIONAL_TRAINING.learn };
}
/** Lính không được nhiều hơn dân, tính cả mẻ đang luyện. */
export const recruitLimit = (camp: CampState) =>
  Math.max(0, Math.floor((camp.people - soldiersTotal(camp)) / 2 - inTraining(camp)));

/** Bài học đưa lính lên bậc kế, null là đã học hết. blocked: vì sao chưa học được, chưa xét tới tài nguyên. */
export function studyPrice(camp: CampState): (Price & { name: string; blocked: string | null }) | null {
  const next = (camp.tier + 1) as Tier;
  const info = TIER[next];
  if (!info) return null;
  const row = levelRow(info.row);
  const { san_danh, che_tac } = camp.craft.ranks;
  return {
    cost: { luong: Math.round(row.food * info.study), go: Math.round(row.food * info.study), da: Math.round(row.stone * info.study) },
    seconds: Math.round((row.seconds * info.studyTime) / (buildingShare(camp, "hoc_vien") || 1) / craftSpeed(camp)), name: `${info.name}: lính bậc ${next}`,
    blocked: camp.buildings.hoc_vien.level === 0 ? "Cần dựng Hang Bí Truyền trước."
      : marksOf(camp) < info.marks ? `Cần Bậc Trại ${info.marks}.`
      : Math.max(san_danh, che_tac) < info.craft ? `Cần Săn đánh hoặc Chế tác cấp ${info.craft}.` : null,
  };
}

/** Cấp kế của một nghiên cứu, null là đã cao nhất. blocked: vì sao chưa học được, chưa xét tới tài nguyên. */
export function researchPrice(camp: CampState, tech: Tech): (Price & { level: number; blocked: string | null }) | null {
  const level = (camp.tech?.[tech] ?? 0) + 1;
  if (level > TECH_MAX) return null;
  const { cost, seconds } = techBase(level);
  return {
    level, cost, seconds: Math.max(5, Math.round(seconds / (buildingShare(camp, "hoc_vien") || 1) / craftSpeed(camp))),
    blocked: camp.buildings.hoc_vien.level === 0 ? "Cần dựng Hang Bí Truyền trước."
      : marksOf(camp) < techMarks(level) ? `Cần Bậc Trại ${techMarks(level)}.` : null,
  };
}

/** Chưa dựng Lều Lá Thuốc thì người bị thương vẫn có chỗ nằm chờ, chỉ là chưa ai chữa. */
export const wardCapacity = (camp: CampState) => Math.max(levelRow(1).capacity, Math.floor(campRow(camp).capacity * buildingShare(camp, "benh_xa") * working(camp, "benh_xa")));
export function healPrice(camp: CampState, troops: Troops, origin: Origin): Price {
  const cost: Partial<Bag> = { luong: 0, go: 0, quang: 0 };
  let seconds = 0;
  for (const [key, count] of Object.entries(troops)) {
    const { tier } = parseTroop(key);
    const full = trainPrice(tier, count);
    for (const r of RESOURCES) cost[r] = (cost[r] ?? 0) + (full.cost[r] ?? 0) * HEALING.cost;
    seconds += full.seconds * HEALING.time;
  }
  for (const r of RESOURCES) cost[r] = Math.ceil((cost[r] ?? 0) * (1 - quirk(camp, "tay_la")) * (1 - perk(camp, "heal")));
  const healers = Math.floor((campScale(camp) * buildingShare(camp, "benh_xa")) / 5);
  return { cost, seconds: Math.max(5, Math.ceil(seconds * (1 - 0.04 * healers) * (1 - (ORIGIN[origin].heal ?? 0)) * (1 - perk(camp, "heal")))) };
}

/** Chỗ đặt nhà hợp lệ: nằm trong khu đất và không đè lên nhà khác. */
/** gap: số ô trống muốn chừa thêm so với nhà bên cạnh, theo chiều ngang và dọc. Chỉ dùng khi gợi ý chỗ, người chơi vẫn được đặt sát. */
export function canPlace(camp: CampState, building: Building, x: number, y: number, gap: readonly [number, number] = [0, 0]): boolean {
  const { size } = BUILDING[building];
  const plot = plotSize(campScale(camp));
  if (x < 0 || y < 0 || x + size > plot || y + size > plot) return false;
  // Hàng rào chạy vòng ngoài khu đất nên không chiếm ô nào bên trong.
  return building === "tuong" || BUILDINGS.every((other) => {
    if (other === building || other === "tuong" || !isStanding(camp, other)) return true;
    const at = camp.buildings[other];
    const s = BUILDING[other].size;
    const [gx, gy] = gap;
    return x + size + gx <= at.x || at.x + s + gx <= x || y + size + gy <= at.y || at.y + s + gy <= y;
  });
}

/** Chỗ trống để gợi ý khi dựng nhà mới, gần chỗ quen của nhà đó nhất. null khi khu đất đã kín. */
export function freeSpot(camp: CampState, building: Building, near?: { x: number; y: number }): { x: number; y: number } | null {
  const half = BUILDING[building].size / 2;
  const [x, y] = near ? [Math.round(near.x - half), Math.round(near.y - half)] : BUILDING[building].at;
  const plot = plotSize(campScale(camp));
  const far = (at: { x: number; y: number }) => Math.hypot(at.x - x, at.y - y);
  // Hình nhà cao hơn ô đất và nhãn tên nằm dưới chân, nên tìm chỗ thoáng trước, đất chật mới đặt sát.
  for (const gap of ROOMY) {
    if (canPlace(camp, building, x, y, gap)) return { x, y };
    let best: { x: number; y: number } | null = null;
    for (let row = 0; row < plot; row++) {
      for (let column = 0; column < plot; column++) {
        const at = { x: column, y: row };
        if ((!best || far(at) < far(best)) && canPlace(camp, building, column, row, gap)) best = at;
      }
    }
    if (best) return best;
  }
  return null;
}
const ROOMY = [[2, 3], [1, 2], [0, 0]] as const;

/** Việc xây hoặc học sắp xong thì được chạm để xong ngay. */
export const canFinishFree = (camp: CampState, job: Job, now: number): boolean =>
  job.startAt <= now && job.endAt - now <= FREE_FINISH_MINUTES * 60_000
  && (job.kind === "study" || job.kind === "research" || (job.kind === "build" && camp.buildings[job.building].level > 0));

// ------------------------------------------------------------------ Thu thập, phần thưởng, lực chiến

/** Hệ số cộng khi thu thập một loại tài nguyên trên đất của phe `land`, null là vùng giữa không thuộc phe nào. */
export function gatherBonus(camp: CampState, origin: Origin, land: Faction | null, resource: Resource): number {
  const { strong, weak } = land ? HOME_LAND[land] : { strong: null, weak: null };
  const region = resource === strong ? LAND_BONUS.strong : resource === weak ? LAND_BONUS.weak : 0;
  return 1 + region + (ORIGIN[origin].gather?.[resource] ?? 0) + craftGain(camp, "hai_luom") + quirk(camp, "lung_deo") + boonShare(camp, resource) + perk(camp, "gather");
}
/** Tổng sức chở của một nhóm lính, tính bằng số lính thường. */
export const loadPower = (troops: Troops): number => Object.entries(troops).reduce((n, [key, count]) => n + count * loadOf(parseTroop(key).branch), 0);
/** Số điểm một nhóm lính mang nổi. Tổng sức chở đủ sức chứa của đạo thì mang đủ một chuyến. */
export function carryPoints(camp: CampState, troops: Troops): number {
  const { capacity, trip } = campRow(camp);
  return Math.floor(Math.min(1, loadPower(troops) / capacity) * trip * supply().khai_thac);
}

const REWARD_SHARE: Bag = { luong: 0.35, go: 0.35, da: 0.2, quang: 0.1 };
/** Số món vật liệu nhặt được ở mỏ vật liệu với chừng này điểm. Tính theo phần của một chuyến đầy, nên trại nào đi đủ chuyến cũng được bằng nhau. */
export const materialHaul = (camp: CampState, points: number): number => (REGIONAL_TRAINING.perMine * points) / campRow(camp).trip;

/** Phần thưởng ghi bằng chuyến, đã tính tỷ lệ thưởng của máy chủ. Giá phải trả thì dùng tripsToBag. */
export const rewardBag = (camp: CampState, trips: number, share?: Partial<Bag>): Partial<Bag> => tripsToBag(camp, trips * supply().thuong, share);

export const moveOrderPrice = (camp: CampState): Partial<Bag> => tripsToBag(camp, MOVE_ORDER.trips);

/** Đổi phần thưởng ghi bằng chuyến ra tài nguyên, theo cỡ trại của người nhận. */
export function tripsToBag(camp: CampState, trips: number, share: Partial<Bag> = REWARD_SHARE): Partial<Bag> {
  const points = campRow(camp).trip * trips;
  return Object.fromEntries(RESOURCES.filter((r) => share[r]).map((r) => [r, Math.round((points * share[r]!) / POINTS[r])]));
}

export function campPower(camp: CampState, outside: readonly Troops[]): number {
  const all: Troops = {};
  for (const troops of [camp.troops, camp.wounded, ...camp.nature.sick.map((s) => s.troops), ...outside, ...camp.jobs.flatMap((j) => (j.kind === "heal" ? [j.troops] : j.kind === "learn" ? [j.from] : []))]) addTroops(all, troops);
  let power = leadersPower(camp) + [0, 0, 1_000, 5_000, 17_000, 47_000][camp.tier]!;
  // Mỗi cấp nghiên cứu 500 điểm, mỗi cấp kỹ năng liên minh 200 điểm.
  power += 500 * Object.values(camp.tech ?? {}).reduce((a, b) => a + b, 0) + 200 * Object.values(camp.oath?.skills ?? {}).reduce((a, b) => a + b, 0);
  for (const [key, count] of Object.entries(all)) power += tuning().power[parseTroop(key).tier] * count;
  for (const b of BUILDINGS) power += 40 * campScale(camp) ** 2 * BUILDING[b].cost * (b === "nha_chinh" ? 1 : buildingShare(camp, b));
  return Math.round(power);
}

export const isBarracks = (building: Building): building is Barracks => (BARRACKS as readonly Building[]).includes(building);
