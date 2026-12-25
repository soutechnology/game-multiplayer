import {
  BARRACKS, BRANCH, BRANCHES, GROUND_NAME, NAVY, REGIONAL, REGIONALS, REGIONAL_TRAINING, SHIPS, TROOPS, isRegional, BRANCH_UNLOCK, BUILDERS, BUILDING, BUILDINGS, ECONOMY, HEALING, FREE_FINISH_MINUTES, HOME_LAND, LAND_BONUS, MAIN_NEEDS, MAX_LEVEL, NEW_BUILDING,
  ORIGIN, PEOPLE, POINTS, PRODUCER, RESOURCES, STAMINA, START, TIER, TIERS, TRAINING, levelRow, plotSize,
  type Bag, type Barracks, type Building, type Leader, type Origin, type Regional, type Resource, type Tier, type Troop, type Yard,
} from "./balance.ts";
import type { Faction } from "./constants.ts";
import { leadersPower, newLeaders, type LeaderState } from "./leaders.ts";
import { boonShare, calmNature, natureDue, settleNature, sickCount, working, type NatureState } from "./nature.ts";
import { REGION, specialsFor, type Region } from "./regions.ts";
import { SIEGE, peacefulWar, type WarState } from "./war.ts";

const HOUR = 3_600_000;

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

/** Số đặc sản theo vùng. */
export type Specials = Partial<Record<Region, number>>;
/** Trại đang ở vùng nào từ lúc nào, và kho đặc sản. */
export interface Lore { region: Region; since: number; specials: Specials }

export type Study = "bac_linh" | "doi_song";
export type Job = { id: string; startAt: number; endAt: number; paid: Partial<Bag> } & (
  | { kind: "build"; building: Building }
  | { kind: "train"; barracks: Yard; branch: Troop; tier: Tier; count: number; specials?: Specials }
  /** Lính chung cùng vai học lên quân vùng. from: những người đang học. */
  | { kind: "learn"; barracks: Barracks; branch: Regional; tier: Tier; count: number; from: Troops; specials: Specials }
  | { kind: "heal"; troops: Troops }
  | { kind: "study"; study: Study }
);

export interface Stats {
  trained: number; trainedTier2: number; healed: number;
  wins: number; bestBeast: number; trips: number;
  /** Số khối mây do trinh sát mở. */
  scouted: number;
  /** Số đạo nhiều nhất từng ở ngoài trại cùng lúc. */
  armiesOut: number;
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
  stamina: number;
  speedupMinutes: number;
  buildings: Record<Building, { level: number; x: number; y: number }>;
  troops: Troops;
  wounded: Troops;
  jobs: Job[];
  tier: Tier;
  economy: number;
  stats: Stats;
  claimed: string[];
  /** Số lượt thu thập trong ngày, để tính luật Đủ Sức. */
  gather: { day: number; count: number };
  /** Ngọc Triều, tài nguyên quý chỉ có ở vùng giữa. */
  gems: number;
  war: WarState;
  lore: Lore;
  leaders: LeaderState;
  nature: NatureState;
}

export function newCamp(now: number, region: Region = "moc_khe", leader?: Leader): CampState {
  const troops = { ...START.troops } as Troops;
  return {
    at: now, seenAt: now, resources: { ...START.resources }, people: housing(1) - countTroops(troops), away: 0, hungryHours: 0,
    stamina: STAMINA.max, speedupMinutes: START.speedupMinutes,
    buildings: Object.fromEntries(BUILDINGS.map((b) => [b, { level: b === "nha_chinh" ? 1 : 0, x: BUILDING[b].at[0], y: BUILDING[b].at[1] }])) as CampState["buildings"],
    troops, wounded: {}, jobs: [], tier: 1, economy: 0,
    stats: { trained: 0, trainedTier2: 0, healed: 0, wins: 0, bestBeast: 0, trips: 0, scouted: 0, armiesOut: 0, web: 0, mobile: 0 },
    claimed: [], gather: { day: 0, count: 0 }, gems: 0, war: peacefulWar(),
    lore: { region, since: now, specials: {} }, leaders: newLeaders(leader), nature: calmNature(now),
  };
}

// ------------------------------------------------------------------ Người và lương thực

export const mainLevel = (camp: CampState) => camp.buildings.nha_chinh.level;
export function housing(level: number): number {
  const { armies, capacity } = levelRow(level);
  return PEOPLE.housing * armies * capacity;
}
export const jobTroops = (camp: CampState) => camp.jobs.reduce((n, j) => n + (j.kind === "heal" ? countTroops(j.troops) : 0), 0);
/** Lính đang học lên quân vùng: vẫn ăn, nhưng chưa ra trận được. */
export const learners = (camp: CampState) => camp.jobs.reduce((n, j) => n + (j.kind === "learn" ? j.count : 0), 0);
export const soldiersHome = (camp: CampState) => countTroops(camp.troops) + countTroops(camp.wounded) + jobTroops(camp) + learners(camp) + sickCount(camp);
export const soldiersTotal = (camp: CampState) => soldiersHome(camp) + camp.away;
export const inTraining = (camp: CampState) => camp.jobs.reduce((n, j) => n + (j.kind === "train" ? j.count : 0), 0);

/** Mức tăng giảm mỗi giờ của từng loại tài nguyên, tính bằng đơn vị tài nguyên. */
export function ratesPerHour(camp: CampState, at = camp.at): { income: Bag; eaten: number } {
  const absent = at - camp.seenAt;
  const income = {} as Bag;
  for (const resource of RESOURCES) {
    income[resource] = (camp.people * PEOPLE.workPerDay) / 24 / RESOURCES.length / POINTS[resource];
  }
  if (absent < PEOPLE.producerStoresHours * HOUR) {
    for (const [building, resource] of Object.entries(PRODUCER) as [Building, Resource][]) {
      const { level } = camp.buildings[building];
      if (level > 0) income[resource] += (levelRow(level).output / POINTS[resource]) * (camp.war.occupied ? 0.5 : 1) * working(camp, building);
    }
  }
  const soldiersEat = soldiersHome(camp) * PEOPLE.soldierEatsPerDay * (absent >= PEOPLE.awayHours * HOUR ? PEOPLE.awayEats : 1);
  return { income, eaten: (camp.people * PEOPLE.eatPerDay + soldiersEat) / 24 };
}

/** Còn bao nhiêu giờ thì hết thức ăn. Infinity khi thu nhiều hơn ăn. */
export function foodHoursLeft(camp: CampState): number {
  const { income, eaten } = ratesPerHour(camp);
  return eaten <= income.luong ? Infinity : camp.resources.luong / (eaten - income.luong);
}
export const isHungry = (camp: CampState) => camp.resources.luong <= 0 && foodHoursLeft(camp) === 0;

/** Lính nhiều hơn dân nuôi được: xảy ra khi trại bị tụt cấp, chỗ ở ít đi. */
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
 * pace: tốc độ chơi thử, làm sức bền hồi, dân tăng và lính đói về làm dân nhanh theo.
 * Trả về lính vừa phải về làm dân vì hết thức ăn.
 */
export function settle(camp: CampState, now: number, online: boolean, pace = 1): Troops {
  const gone: Troops = {};
  if (online) camp.seenAt = Math.max(camp.seenAt, now);
  finishJobs(camp);
  settleNature(camp, pace);
  while (camp.at < now) {
    const hungry = isHungry(camp);
    if (!hungry) camp.hungryHours = 0;
    // Dừng đúng lúc hết thức ăn và đúng lúc lính về làm dân, để tính một lần hay nhiều lần đều ra như nhau.
    const turn = hungry ? (PEOPLE.demobHours - camp.hungryHours) / pace : foodHoursLeft(camp);
    const next = Math.min(
      now, camp.at + HOUR, camp.at + Math.max(1, Math.ceil(turn * HOUR)),
      ...camp.jobs.map((j) => j.endAt), natureDue(camp),
      ...[PEOPLE.awayHours, PEOPLE.producerStoresHours].map((h) => camp.seenAt + h * HOUR).filter((t) => t > camp.at),
    );
    const hours = (next - camp.at) / HOUR;
    const { income, eaten } = ratesPerHour(camp);
    for (const resource of RESOURCES) camp.resources[resource] += income[resource] * hours;
    camp.resources.luong = Math.max(0, camp.resources.luong - eaten * hours);
    const room = housing(mainLevel(camp));
    const free = room - camp.people - soldiersTotal(camp);
    if (free > 0) camp.people += Math.min(free, room * PEOPLE.growthPerDay * (hours / 24) * pace);
    camp.stamina = Math.min(STAMINA.max, camp.stamina + STAMINA.perHour * hours * pace);
    addSpecial(camp, camp.lore.region, (REGIONAL_TRAINING.campPerDay * hours * pace) / 24);
    camp.at = next;
    if (hungry) camp.hungryHours += hours * pace;
    if (camp.hungryHours >= PEOPLE.demobHours) {
      camp.hungryHours = 0;
      const leaving = nextDemob(camp);
      addTroops(camp.troops, leaving, -1);
      addTroops(gone, leaving);
      camp.people += countTroops(leaving);
    }
    finishJobs(camp);
    settleNature(camp, pace);
  }
  return gone;
}

function finishJobs(camp: CampState): void {
  const done = camp.jobs.filter((j) => j.endAt <= camp.at).sort((a, b) => a.endAt - b.endAt);
  if (!done.length) return;
  camp.jobs = camp.jobs.filter((j) => j.endAt > camp.at);
  for (const job of done) {
    switch (job.kind) {
      case "build": camp.buildings[job.building].level++; break;
      case "train":
        camp.people -= job.count;
        addTroops(camp.troops, { [troopKey(job.branch, job.tier)]: job.count });
        camp.stats.trained += job.count;
        if (job.tier >= 2) camp.stats.trainedTier2 += job.count;
        break;
      case "learn": addTroops(camp.troops, { [troopKey(job.branch, job.tier)]: job.count }); break;
      case "heal":
        addTroops(camp.troops, job.troops);
        camp.stats.healed += countTroops(job.troops);
        break;
      case "study":
        if (job.study === "bac_linh") camp.tier = (camp.tier + 1) as Tier;
        else camp.economy++;
        break;
    }
  }
}

// ------------------------------------------------------------------ Chi phí và điều kiện

export interface Price { cost: Partial<Bag>; seconds: number }
export type Need = { building: Building; level: number };

export const canPay = (camp: CampState, cost: Partial<Bag>) => RESOURCES.every((r) => camp.resources[r] >= (cost[r] ?? 0));
export function pay(camp: CampState, cost: Partial<Bag>, sign: 1 | -1 = -1): void {
  for (const r of RESOURCES) camp.resources[r] += sign * (cost[r] ?? 0);
}

/** Nhà đã dựng hoặc đang dựng, tức là đang chiếm chỗ trong trại. */
export const isStanding = (camp: CampState, building: Building) =>
  camp.buildings[building].level > 0 || camp.jobs.some((j) => j.kind === "build" && j.building === building);

/** Giá nâng một nhà từ cấp đang có lên cấp kế. Từ cấp 0 là dựng mới. */
export function upgradePrice(camp: CampState, building: Building, origin: Origin): Price {
  const next = camp.buildings[building].level + 1;
  if (next === 1) return { cost: { ...NEW_BUILDING.cost }, seconds: NEW_BUILDING.seconds };
  const { food, stone, seconds } = levelRow(next);
  // Cấp từng đạt trước khi trại bị hủy thì xây lại rẻ và nhanh hơn.
  const again = next <= (camp.war.best[building] ?? 0);
  const cost = BUILDING[building].cost * (again ? SIEGE.rebuildCost : 1);
  const time = BUILDING[building].cost * (again ? SIEGE.rebuildTime : 1);
  return {
    cost: { luong: Math.round(food * cost), go: Math.round(food * cost), da: Math.round(stone * cost) },
    seconds: Math.max(5, Math.round(seconds * time * (1 - (ORIGIN[origin].build ?? 0)))),
  };
}

/** Những nhà còn thiếu cấp. Rỗng là đủ điều kiện. */
export function upgradeNeeds(camp: CampState, building: Building): Need[] {
  const next = camp.buildings[building].level + 1;
  const needs: Need[] = [];
  if (next === 1) {
    // Loại nhà nào từng có trước khi mất trại thì dựng lại được ngay.
    if (camp.war.best[building]) return [];
    const { opens, after } = BUILDING[building];
    if (after) needs.push({ building: after, level: 1 });
    needs.push({ building: "nha_chinh", level: opens });
  } else if (building === "nha_chinh") {
    needs.push({ building: "tuong", level: next - 1 });
    const helper = MAIN_NEEDS[next];
    if (helper) needs.push({ building: helper[0], level: helper[1] });
  } else {
    needs.push({ building: "nha_chinh", level: next });
  }
  return needs.filter((n) => camp.buildings[n.building].level < n.level);
}
export const buildJobs = (camp: CampState) => camp.jobs.filter((j) => j.kind === "build");
export const freeBuilders = (camp: CampState) => BUILDERS - buildJobs(camp).length;
export const atMaxLevel = (camp: CampState, building: Building) => camp.buildings[building].level >= MAX_LEVEL;

/** Các loại quân chung của một trại, hoặc các loại thuyền của Bến Thuyền, kèm cấp cần có. */
export function branchesOf(barracks: Yard): { branch: Troop; level: number }[] {
  if (barracks === "ben") return SHIPS.map((branch) => ({ branch, level: NAVY.level }));
  return BRANCHES.filter((b) => BRANCH[b].at === barracks).map((branch, i) => ({ branch, level: BRANCH_UNLOCK[i]! }));
}
export const regionalsOf = (barracks: Yard): Regional[] => REGIONALS.filter((r) => BRANCH[r].at === barracks);
/** Bến Thuyền không phải một nhà trong trại nên tính theo cấp Lều Thủ Lĩnh. */
export const yardLevel = (camp: CampState, yard: Yard) => (yard === "ben" ? mainLevel(camp) : camp.buildings[yard].level);
export const branchUnlocked = (camp: CampState, branch: Troop) => {
  const { at } = BRANCH[branch];
  if (isRegional(branch)) return yardLevel(camp, at) >= REGIONAL_TRAINING.level;
  return yardLevel(camp, at) >= branchesOf(at).find((b) => b.branch === branch)!.level;
};
export const trainPrice = (tier: Tier, count: number): Price => ({
  cost: { luong: TIER[tier].food * count, go: TIER[tier].food * count, quang: TIER[tier].flint * count },
  seconds: TIER[tier].seconds * count,
});
export const batchLimit = (camp: CampState, barracks: Yard) =>
  yardLevel(camp, barracks) === 0 ? 0 : Math.floor(levelRow(yardLevel(camp, barracks)).capacity * TRAINING.batch * (barracks === "ben" ? 1 : working(camp, barracks)));

// ------------------------------------------------------------------ Quân vùng

export function addSpecial(camp: CampState, region: Region, count: number): void {
  if (REGION[region].special) camp.lore.specials[region] = (camp.lore.specials[region] ?? 0) + count;
}
/** Trả lại số đặc sản đã dùng, cả phần hoặc một phần. */
export function returnSpecials(camp: CampState, specials: Specials, share = 1): void {
  for (const [region, count] of Object.entries(specials) as [Region, number][]) addSpecial(camp, region, Math.floor(count * share));
}
export const specialsNeeded = (count: number) => Math.ceil(count * REGIONAL_TRAINING.special);
/** Số đặc sản đang có dùng được cho loại quân này. */
export const specialsHeld = (camp: CampState, troop: Regional) =>
  specialsFor(troop, REGIONAL[troop].land).reduce((n, r) => n + Math.floor(camp.lore.specials[r] ?? 0), 0);
/** Lấy đặc sản ra dùng, vùng có nhiều lấy trước. Phải kiểm đủ trước khi gọi. */
export function takeSpecials(camp: CampState, troop: Regional, count: number): Specials {
  const used: Specials = {};
  let left = count;
  const held = (r: Region) => Math.floor(camp.lore.specials[r] ?? 0);
  for (const region of specialsFor(troop, REGIONAL[troop].land).sort((a, b) => held(b) - held(a))) {
    const n = Math.min(left, held(region));
    if (n <= 0) continue;
    camp.lore.specials[region]! -= n;
    used[region] = n;
    left -= n;
  }
  return used;
}

/** opensAt: lúc máy chủ cho học quân vùng. flags: những vùng đang có cờ sống của liên minh mình. */
export interface LearnRules { now: number; pace: number; opensAt: number; flags: readonly Region[] }
/** Vì sao chưa luyện hay học được loại quân vùng này, null là được. Chưa xét tới tài nguyên và đặc sản. */
export function regionalBlocked(camp: CampState, troop: Regional, { now, pace, opensAt, flags }: LearnRules): string | null {
  const { land } = REGIONAL[troop];
  if (!branchUnlocked(camp, troop)) return `Cần ${BUILDING[BRANCH[troop].at as Barracks].name} cấp ${REGIONAL_TRAINING.level}.`;
  if (opensAt > now) return "Máy chủ chưa tới ngày học quân vùng.";
  if (flags.some((r) => REGION[r].land === land)) return null;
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

export function studyPrice(camp: CampState, study: Study): (Price & { academy: number; main: number; name: string }) | null {
  if (study === "bac_linh") {
    const next = (camp.tier + 1) as Tier;
    const info = TIER[next];
    if (!info) return null;
    // Bảng nghiên cứu lấy chi phí của nhà chính cấp liền sau Vòng Kể Chuyện cần có, rồi nhân hệ số của bậc.
    const row = levelRow(info.academy + 1);
    return {
      cost: { luong: Math.round(row.food * info.study), go: Math.round(row.food * info.study), da: Math.round(row.stone * info.study) },
      seconds: Math.round(row.seconds * info.studyTime), academy: info.academy, main: info.main, name: `${info.name}: lính bậc ${next}`,
    };
  }
  const next = camp.economy + 1;
  if (next > ECONOMY.names.length) return null;
  const row = levelRow(next * 2);
  return {
    cost: { luong: Math.round(row.food * ECONOMY.cost), go: Math.round(row.food * ECONOMY.cost), da: Math.round(row.stone * ECONOMY.cost) },
    seconds: Math.round(row.seconds * ECONOMY.cost), academy: next * 2, main: 1, name: `${ECONOMY.names[next - 1]}: thu thập +${Math.round(ECONOMY.gather * 100)}%`,
  };
}

/** Chưa dựng Lều Lá Thuốc thì người bị thương vẫn có chỗ nằm chờ, chỉ là chưa ai chữa. */
export const wardCapacity = (camp: CampState) => Math.floor(levelRow(camp.buildings.benh_xa.level).capacity * working(camp, "benh_xa"));
export function healPrice(camp: CampState, troops: Troops, origin: Origin): Price {
  const cost: Partial<Bag> = { luong: 0, go: 0, quang: 0 };
  let seconds = 0;
  for (const [key, count] of Object.entries(troops)) {
    const { tier } = parseTroop(key);
    const full = trainPrice(tier, count);
    for (const r of RESOURCES) cost[r] = (cost[r] ?? 0) + (full.cost[r] ?? 0) * HEALING.cost;
    seconds += full.seconds * HEALING.time;
  }
  for (const r of RESOURCES) cost[r] = Math.ceil(cost[r] ?? 0);
  const healers = Math.floor(camp.buildings.benh_xa.level / 5);
  return { cost, seconds: Math.max(5, Math.ceil(seconds * (1 - 0.04 * healers) * (1 - (ORIGIN[origin].heal ?? 0)))) };
}

/** Chỗ đặt nhà hợp lệ: nằm trong khu đất và không đè lên nhà khác. */
export function canPlace(camp: CampState, building: Building, x: number, y: number): boolean {
  const { size } = BUILDING[building];
  const plot = plotSize(mainLevel(camp));
  if (x < 0 || y < 0 || x + size > plot || y + size > plot) return false;
  return BUILDINGS.every((other) => {
    if (other === building || !isStanding(camp, other)) return true;
    const at = camp.buildings[other];
    const s = BUILDING[other].size;
    return x + size <= at.x || at.x + s <= x || y + size <= at.y || at.y + s <= y;
  });
}

/** Chỗ trống để gợi ý khi dựng nhà mới. null khi khu đất đã kín. */
export function freeSpot(camp: CampState, building: Building): { x: number; y: number } | null {
  const [x, y] = BUILDING[building].at;
  if (canPlace(camp, building, x, y)) return { x, y };
  const plot = plotSize(mainLevel(camp));
  for (let row = 0; row < plot; row++) for (let column = 0; column < plot; column++) if (canPlace(camp, building, column, row)) return { x: column, y: row };
  return null;
}

/** Việc xây hoặc học sắp xong thì được chạm để xong ngay. */
export const canFinishFree = (camp: CampState, job: Job, now: number): boolean =>
  job.startAt <= now && job.endAt - now <= FREE_FINISH_MINUTES * 60_000
  && (job.kind === "study" || (job.kind === "build" && camp.buildings[job.building].level > 0));

// ------------------------------------------------------------------ Thu thập, phần thưởng, lực chiến

/** Hệ số cộng khi thu thập một loại tài nguyên trên đất của phe `land`, null là vùng giữa không thuộc phe nào. */
export function gatherBonus(camp: CampState, origin: Origin, land: Faction | null, resource: Resource): number {
  const { strong, weak } = land ? HOME_LAND[land] : { strong: null, weak: null };
  const region = resource === strong ? LAND_BONUS.strong : resource === weak ? LAND_BONUS.weak : 0;
  return 1 + region + (ORIGIN[origin].gather?.[resource] ?? 0) + camp.economy * ECONOMY.gather + boonShare(camp, resource);
}
/** Số điểm một nhóm lính mang nổi. Đủ sức chứa thì mang đủ một chuyến. */
export function carryPoints(camp: CampState, soldiers: number): number {
  const { capacity, trip } = levelRow(mainLevel(camp));
  return Math.floor(Math.min(1, soldiers / capacity) * trip);
}

const REWARD_SHARE: Bag = { luong: 0.35, go: 0.35, da: 0.2, quang: 0.1 };
/** Đổi phần thưởng ghi bằng chuyến ra tài nguyên, theo cấp nhà của người nhận. */
export function tripsToBag(camp: CampState, trips: number, share: Partial<Bag> = REWARD_SHARE): Partial<Bag> {
  const points = levelRow(mainLevel(camp)).trip * trips;
  return Object.fromEntries(RESOURCES.filter((r) => share[r]).map((r) => [r, Math.round((points * share[r]!) / POINTS[r])]));
}

export function campPower(camp: CampState, outside: readonly Troops[]): number {
  const all: Troops = {};
  for (const troops of [camp.troops, camp.wounded, ...camp.nature.sick.map((s) => s.troops), ...outside, ...camp.jobs.flatMap((j) => (j.kind === "heal" ? [j.troops] : j.kind === "learn" ? [j.from] : []))]) addTroops(all, troops);
  let power = leadersPower(camp) + camp.economy * 600 + [0, 0, 1_000, 5_000, 17_000, 47_000][camp.tier]!;
  for (const [key, count] of Object.entries(all)) power += TIER[parseTroop(key).tier].power * count;
  for (const b of BUILDINGS) power += 40 * camp.buildings[b].level ** 2 * BUILDING[b].cost;
  return Math.round(power);
}

export const isBarracks = (building: Building): building is Barracks => (BARRACKS as readonly Building[]).includes(building);
