import { z } from "zod";
import { FACTIONS } from "./constants.ts";
import { BUILDING, BUILDINGS, HEALING, POINTS, RESOURCES, gameDay, type Bag, type Building, type Resource } from "./balance.ts";
import { addTroops, canPay, countTroops, pay, soldiersTotal, trainPrice, parseTroop, type CampState, type Troops } from "./camp.ts";
import { campRow } from "./craft.ts";
import { DRAINED, FRONTIER, HOME, type Region } from "./regions.ts";
import type { AidCount, HomeSchedule } from "./spiral.ts";
import type { Ring } from "./war.ts";

const HOUR = 3_600_000;
const DAY = 24 * HOUR;

// ------------------------------------------------------------------ Các loại thiên tai

export const DISASTERS = ["giong_set", "lu_tuyet_tan", "ret_muon", "sat_lo", "mua_dam"] as const;
export type Disaster = (typeof DISASTERS)[number];
export type Illness = "phoi_lanh" | "sot_rung";

/**
 * Số chuyến và phần lính ốm ở cấp 2, viết theo cặp [có phòng, không phòng].
 * lose: của cải bị hỏng chia theo loại nào. guard: vật liệu để phòng. boon: thứ lấy được nhiều hơn sau khi thiên tai qua.
 * hits: những nhà dễ hư, đứng trước hư trước. outside: đội ở ngoài trại cũng bị thương.
 */
export const DISASTER: Record<Disaster, {
  name: string; trips: readonly [number, number]; sick: readonly [number, number];
  lose: Partial<Bag>; guard: Partial<Bag>; boon: Resource; hits: readonly Building[]; outside?: true; illness?: Illness;
  harm: string; prepare: string; gain: string;
}> = {
  giong_set: {
    name: "Giông Sét", trips: [5, 18], sick: [0.02, 0.1], lose: { go: 0.7, luong: 0.3 }, guard: { go: 0.7, da: 0.3 }, boon: "go", outside: true,
    hits: ["xuong_go", "nha_lien_minh", "hoc_vien", "nha_chinh"],
    harm: "Hư lều và bãi gỗ. Đội ở ngoài trại bị thương.", prepare: "Gia cố lều. Nhớ gọi các đội về trại.", gain: "Gỗ gãy nằm khắp nơi",
  },
  lu_tuyet_tan: {
    name: "Lũ Tuyết Tan", trips: [6, 22], sick: [0.03, 0.12], lose: { luong: 1 }, guard: { da: 0.6, go: 0.4 }, boon: "luong",
    hits: ["kho", "ruong", "tuong", "benh_xa"],
    harm: "Trôi thức ăn, hư Hố Trữ và bãi hái.", prepare: "Đắp Đê Chắn Sóng, hoặc dời trại lên vùng cao.", gain: "Cá mắc cạn",
  },
  ret_muon: {
    name: "Rét Muộn", trips: [5, 18], sick: [0.04, 0.15], lose: { luong: 0.6, go: 0.4 }, guard: { go: 0.8, luong: 0.2 }, boon: "luong", illness: "phoi_lanh",
    hits: ["ruong", "trai_ky", "benh_xa"],
    harm: "Bãi hái đóng băng, lính nhiễm lạnh.", prepare: "Trữ gỗ sưởi và da thú.", gain: "Thú dồn về thành bầy",
  },
  sat_lo: {
    name: "Sạt Lở", trips: [4, 15], sick: [0.02, 0.08], lose: { da: 0.7, quang: 0.3 }, guard: { da: 0.8, go: 0.2 }, boon: "da",
    hits: ["mo_da", "mo_quang", "tuong"],
    harm: "Vùi bãi đá và hố đá lửa.", prepare: "Kè đá quanh trại.", gain: "Đá vụn lộ ra khắp sườn đồi",
  },
  mua_dam: {
    name: "Mưa Dầm", trips: [4, 14], sick: [0.03, 0.1], lose: { luong: 0.8, go: 0.2 }, guard: { go: 0.7, luong: 0.3 }, boon: "luong", illness: "sot_rung",
    hits: ["ruong", "kho", "trai_cung", "trai_bo"],
    harm: "Thức ăn bị mốc, bệnh dễ lan.", prepare: "Hun khói thịt và lợp lại lều.", gain: "Nấm và rau rừng mọc rộ",
  },
};
/** Bệnh lan ra khi thiên tai vừa qua. sick: phần lính ốm ở cấp 2, [có phòng, không phòng]. */
export const ILLNESS: Record<Illness, { name: string; sick: readonly [number, number] }> = {
  phoi_lanh: { name: "Phổi Lạnh", sick: [0.06, 0.25] },
  sot_rung: { name: "Sốt Rừng", sick: [0.06, 0.25] },
};
/** Mọi thứ làm lính ốm: thiên tai, bệnh sau thiên tai, và dịch của vùng. */
export const sicknessName = (name: Sickness["name"]): string => (name === "dich" ? "Dịch" : name in ILLNESS ? ILLNESS[name as Illness].name : DISASTER[name as Disaster].name);

export const NATURE = {
  /** Đặt lệnh phòng được từ chừng này giờ trước, tức là từ 5 giờ sáng thứ Hai. */
  guardHours: 49,
  sirenHours: 10, lockHours: 2, lastHours: 12,
  /** Cấp 1, 2, 3 nhân với chừng này. */
  levels: [0, 0.6, 1, 1.5],
  /** Phần chi phí nằm ở vật liệu phòng, hàng hỏng và tiền sửa. Không phòng thì không có phần đầu. */
  prepared: { guard: 0.4, goods: 0.3, repair: 0.3 }, bare: { goods: 0.5, repair: 0.5 },
  /** Số nhà bị hư: [có phòng, không phòng]. */
  damaged: [1, 3], repairHours: [0.5, 2],
  /** Không sửa thì người trong trại tự vá xong sau chừng này giờ, để không ai kẹt mãi. */
  selfRepairHours: 24,
  sickHours: 8, cureHours: 1, sickDead: 0.2,
  relief: { trips: 1, minutes: 15 }, drillMinutes: 15,
  boon: { share: 0.25, hours: 24 },
  razedDays: 7,
  /** Bão biển: phần thuyền bị hư. Giông Sét: phần lính bị thương ở ngoài trại lấy theo sick. */
  stormShips: 0.15, stormCargo: 0.05,
  /** Quản trị viên gọi thử: báo trước và kéo dài chừng này phút thật. */
  callNotice: 10, callLasts: 10,
  repairCost: { go: 0.6, da: 0.4 } as Partial<Bag>,
} as const;

// ------------------------------------------------------------------ Lịch mùa Xuân

/** Khu theo vành: vùng nhà ở rìa, rồi vào dần tới tâm. */
export const ZONES = ["nha", "bien_vien", "day_can", "ron_nuoc"] as const;
export type Zone = (typeof ZONES)[number];
export const ZONE_NAME: Record<Zone, string> = { nha: "vùng nhà", bien_vien: "Biên viễn", day_can: "Đáy cạn", ron_nuoc: "Rốn Nước" };
export type ZoneLevels = Record<Zone, number>;
export const zoneOf = (ring: Ring | null): Zone => ring ?? "nha";

const LEVEL_RULE = "Cấp thiên tai phải từ 0 đến 3.";
const level = z.number(LEVEL_RULE).int(LEVEL_RULE).min(0, LEVEL_RULE).max(3, LEVEL_RULE);
const Row = z.object({
  /** null là tuần yên, dien_tap là chỉ báo động thử. */
  loai: z.enum([...DISASTERS, "dien_tap"]).nullable(),
  cap: z.object({ nha: level, bien_vien: level, day_can: level, ron_nuoc: level }),
  bao_bien: z.boolean(),
});
export type SeasonRow = z.infer<typeof Row>;
const row = (loai: SeasonRow["loai"], nha: number, bien_vien: number, day_can: number, ron_nuoc: number, bao_bien = false): SeasonRow =>
  ({ loai, cap: { nha, bien_vien, day_can, ron_nuoc }, bao_bien });
export const SEASON_WEEKS = 10;
export const SPRING: SeasonRow[] = [
  row("dien_tap", 0, 0, 0, 0),
  row("giong_set", 1, 0, 0, 0),
  row("lu_tuyet_tan", 0, 1, 0, 0, true),
  row("ret_muon", 1, 0, 0, 0),
  row("lu_tuyet_tan", 0, 2, 2, 0, true),
  row("giong_set", 2, 0, 0, 0),
  row("sat_lo", 0, 2, 2, 0),
  row("mua_dam", 2, 0, 2, 0),
  row("lu_tuyet_tan", 0, 0, 3, 3, true),
  row("giong_set", 1, 3, 3, 3),
];

const between = (min: number, max: number, rule: string) => z.number(rule).min(min, rule).max(max, rule);
export const MAX_SEVERITY = 2;
/** Cấu hình thiên tai của một máy chủ. muc: nhân mọi thiệt hại. tran_*: trần mỗi tuần của một người. */
export const NatureSetting = z.object({
  bat: z.boolean(),
  muc: between(0, MAX_SEVERITY, `Mức độ phải từ 0 đến ${MAX_SEVERITY * 100}%.`),
  tran_chuyen: between(0, 50, "Trần tài nguyên phải từ 0 đến 50 chuyến."),
  tran_linh: between(0, 0.2, "Trần lính chết phải từ 0 đến 20%."),
  mien_ngay: between(0, 365, "Số ngày miễn cho người mới phải từ 0 đến 365."),
  lich: z.array(Row).length(SEASON_WEEKS, `Lịch phải có đủ ${SEASON_WEEKS} tuần.`),
}).default({ bat: true, muc: 1, tran_chuyen: 15, tran_linh: 0.05, mien_ngay: 9, lich: SPRING });
export type NatureSetting = z.infer<typeof NatureSetting>;
/** Gọi thử một đợt ngay bây giờ. luc: mỗi lần bấm là một số khác nhau, để một lần bấm chỉ ra một đợt. */
export const CallSetting = z.object({ luc: z.number().int().min(1), loai: z.enum(DISASTERS), cap: level.min(1, LEVEL_RULE) }).nullable().default(null);

/** Một đợt thiên tai. Giờ `strikeAt` cũng là mã của đợt. */
export interface NatureEvent {
  /** Tuần thứ mấy của mùa, 0 là đợt quản trị viên gọi thử. */
  week: number;
  kind: Disaster | "dien_tap";
  levels: ZoneLevels;
  storm: boolean;
  /** Mỗi vùng bị loại nào, cấp mấy. Không có thì mọi vùng cùng loại, cấp theo khu. */
  regions?: Partial<Record<Region, { kind: Disaster; level: number }>>;
  sirenAt: number; lockAt: number; strikeAt: number; endAt: number;
}

const WEEK = 7;
/** Tuần thứ mấy kể từ khi mở máy chủ, tuần mở là 1. Sang tuần lúc 5 giờ sáng thứ Hai, giờ Việt Nam. */
export const serverWeek = (now: number, openedAt: number, pace = 1): number => weekOf(now, pace) - weekOf(openedAt, pace) + 1;
const weekOf = (now: number, pace: number) => Math.floor((gameDay(now, pace) + 3) / WEEK);
/** Hết mùa mà chưa mở mùa mới thì lịch quay lại từ tuần 2, vì tuần 1 chỉ để tập. */
export const seasonWeek = (week: number): number => (week <= SEASON_WEEKS ? week : 2 + ((week - 2) % (SEASON_WEEKS - 1)));

/** Vùng nào bị gì trong tuần này của mùa. Vùng nhà theo lịch riêng từng phe, vùng giữa theo lịch chung nhưng một nửa muộn hơn một tuần khi tuần sau còn trống. */
function hitsOf(season: number, rows: readonly SeasonRow[], homes: HomeSchedule): NonNullable<NatureEvent["regions"]> {
  const hits: NonNullable<NatureEvent["regions"]> = {};
  const planned = (week: number, zone: Zone) => {
    const plan = rows[week - 1];
    return plan?.loai && plan.loai !== "dien_tap" && plan.cap[zone] ? { kind: plan.loai, level: plan.cap[zone] } : null;
  };
  const put = (region: Region, zone: Zone, late: boolean) => {
    const own = planned(season, zone);
    const waits = late && season < SEASON_WEEKS && !planned(season + 1, zone);
    const hit = own ? (waits ? null : own) : late ? planned(season - 1, zone) : null;
    if (hit) hits[region] = hit;
  };
  FACTIONS.forEach((faction, f) => {
    const home = homes[faction].find((r) => r.tuan === season);
    if (home) hits[HOME[f]!] = { kind: home.loai, level: home.cap };
    put(FRONTIER[2 * f]!, "bien_vien", f % 2 === 1);
    put(FRONTIER[2 * f + 1]!, "bien_vien", f % 2 === 1);
    put(DRAINED[f]!, "day_can", f % 2 === 1);
  });
  put("ron_nuoc", "ron_nuoc", false);
  return hits;
}

/** Đợt này nhìn từ một vùng: đúng loại và cấp mà vùng đó chịu, cấp 0 là không bị. */
export function localEvent(event: NatureEvent, region: Region): NatureEvent {
  const { regions, ...rest } = event;
  if (!regions) return event;
  const hit = regions[region];
  const level = hit?.level ?? 0;
  return { ...rest, kind: hit?.kind ?? event.kind, levels: { nha: level, bien_vien: level, day_can: level, ron_nuoc: level } };
}

/** Đợt của tuần thứ `week`. Ập tới từ 6 giờ sáng tới 6 giờ chiều thứ Tư, giờ Việt Nam. homes: lịch riêng của từng vùng nhà, chỉ có khi vòng xoáy đang bật. */
export function eventOf(week: number, openedAt: number, pace: number, rows: readonly SeasonRow[], homes?: HomeSchedule): NatureEvent | null {
  const season = seasonWeek(week);
  const plan = rows[season - 1];
  const hits = homes && hitsOf(season, rows, homes);
  const list = Object.entries(hits ?? {}) as [Region, { kind: Disaster; level: number }][];
  if (!plan || (!plan.loai && !plan.bao_bien && !list.length)) return null;
  const worst = (regions: readonly Region[]) => Math.max(0, ...regions.map((r) => hits?.[r]?.level ?? 0));
  // Ngày 0 của lịch máy tính là thứ Năm, nên thứ Tư của tuần w là ngày 7w − 1.
  const wednesday = (weekOf(openedAt, pace) + week - 1) * WEEK - 1;
  const at = (hour: number) => Math.ceil((wednesday * DAY + hour * HOUR) / pace - 7 * HOUR);
  return {
    week: season, storm: plan.bao_bien,
    ...(hits && list.length
      ? { kind: (list.find(([, h]) => h.kind === plan.loai) ?? list[0]!)[1].kind, levels: { nha: worst(HOME), bien_vien: worst(FRONTIER), day_can: worst(DRAINED), ron_nuoc: worst(["ron_nuoc"]) }, regions: hits }
      : { kind: plan.loai && (plan.loai === "dien_tap" || !hits) ? plan.loai : "dien_tap", levels: hits ? { nha: 0, bien_vien: 0, day_can: 0, ron_nuoc: 0 } : plan.cap }),
    sirenAt: at(6 - NATURE.sirenHours), lockAt: at(6 - NATURE.lockHours), strikeAt: at(6), endAt: at(6 + NATURE.lastHours),
  };
}
/** Những đợt sắp tới và đợt đang diễn ra, theo thứ tự thời gian. */
export function forecast(now: number, openedAt: number, pace: number, rows: readonly SeasonRow[], count = SEASON_WEEKS, homes?: HomeSchedule): NatureEvent[] {
  const events: NatureEvent[] = [];
  const first = serverWeek(now, openedAt, pace);
  for (let week = Math.max(1, first); events.length < count && week < first + 2 * SEASON_WEEKS; week++) {
    const event = eventOf(week, openedAt, pace, rows, homes);
    if (event && event.endAt > now && event.strikeAt > openedAt) events.push(event);
  }
  return events;
}
export const eventName = ({ kind }: Pick<NatureEvent, "kind">) => (kind === "dien_tap" ? "Diễn tập" : DISASTER[kind].name);

// ------------------------------------------------------------------ Phần thiên nhiên trong trại

export interface Sickness { name: Illness | Disaster | "dich"; troops: Troops; until: number; /** Đang được thầy lá chữa nên không ai chết. */ cured: boolean }
export interface NatureState {
  /** Trại lập lúc nào, để tính những ngày được miễn. */
  since: number;
  /** Đợt gần nhất đã tính thiệt hại, và đợt gần nhất đã tổng kết. */
  struck: number; closed: number;
  /** Đã phòng cho đợt nào và đã tốn gì. */
  ready: { at: number; paid: Partial<Bag> } | null;
  damaged: Building[];
  /** Tiền sửa mọi nhà đang hư. */
  repair: Partial<Bag>;
  /** Sửa mất bao nhiêu giờ, lúc nào xong nếu đang sửa, và lúc nào tự lành nếu không sửa. */
  repairHours: number; repairUntil: number | null; healsAt: number;
  sick: Sickness[];
  boon: { resource: Resource; until: number } | null;
  /** Thiệt hại đã chịu trong tuần, tính vào trần chung. dead cũng gồm những người vừa chết vì bệnh. */
  week: number; trips: number; dead: number; deadCap: number;
  /** Các đoàn thuyền đã trúng trận bão gần nhất. */
  stormed: string[];
  /** Trại sắp hết thức ăn thì ăn no hay ăn dè, null là chưa chọn. */
  meal: "no" | "de" | null;
  /** Ngày gần nhất dịch của vùng đã làm lính trong trại ốm. */
  plague: number;
  aid: AidCount;
  /** Những vùng vừa được trinh sát báo tin, và tới lúc nào thì tin cũ. */
  news: Partial<Record<Region, number>>;
}
export const calmNature = (since: number): NatureState => ({
  since, struck: 0, closed: 0, ready: null, damaged: [], repair: {}, repairHours: 0, repairUntil: null, healsAt: 0,
  sick: [], boon: null, week: 0, trips: 0, dead: 0, deadCap: 0.05, stormed: [],
  meal: null, plague: 0, aid: { day: 0, luong: 0, thuoc: 0, doan: 0 }, news: {},
});

/** Cỡ của trại dùng để đổi chuyến ra điểm. Mọi chỗ trong tệp này đọc cỡ trại qua đây. */
const tripPoints = (camp: CampState): number => campRow(camp).trip;
/** Đổi số chuyến ra tài nguyên theo tỷ lệ đã cho. */
const bagOf = (camp: CampState, trips: number, share: Partial<Bag>): Partial<Bag> =>
  Object.fromEntries(RESOURCES.filter((r) => share[r]).map((r) => [r, Math.round((tripPoints(camp) * trips * share[r]!) / POINTS[r])] as const).filter(([, n]) => n > 0));

/** Nhà đang hư chỉ làm được một nửa. */
export const working = (camp: CampState, building: Building): number => (camp.nature.damaged.includes(building) ? 0.5 : 1);
export const sickCount = (camp: CampState): number => camp.nature.sick.reduce((n, s) => n + countTroops(s.troops), 0);
/** Phần thu thập được thêm nhờ cơ hội sau thiên tai. */
export const boonShare = ({ at, nature: { boon } }: CampState, resource: Resource): number => (boon && boon.resource === resource && boon.until > at ? NATURE.boon.share : 0);

/** Lúc gần nhất phần thiên nhiên trong trại có gì đổi, Infinity là không có. */
export const natureDue = ({ nature: n }: CampState): number => Math.min(
  n.damaged.length ? Math.min(n.repairUntil ?? Infinity, n.healsAt) : Infinity, ...n.sick.map((s) => s.until),
);

function rollWeek(camp: CampState, pace: number): void {
  const week = weekOf(camp.at, pace);
  if (camp.nature.week !== week) Object.assign(camp.nature, { week, trips: 0, dead: 0 });
}
/** Thiệt hại đã chịu trong tuần này. */
export const sufferedThisWeek = ({ nature: n }: CampState, now: number, pace: number) => (n.week === weekOf(now, pace) ? { trips: n.trips, dead: n.dead } : { trips: 0, dead: 0 });

/** Gọi từ settle: việc nào của thiên nhiên tới giờ thì xong. */
export function settleNature(camp: CampState, pace: number): void {
  const { nature } = camp;
  if (natureDue(camp) > camp.at) return;
  if (nature.damaged.length && Math.min(nature.repairUntil ?? Infinity, nature.healsAt) <= camp.at) Object.assign(nature, { damaged: [], repair: {}, repairUntil: null });
  rollWeek(camp, pace);
  for (const { troops, cured } of nature.sick.filter((s) => s.until <= camp.at)) {
    let room = cured ? 0 : Math.max(0, Math.floor(soldiersTotal(camp) * nature.deadCap) - nature.dead);
    for (const [key, count] of Object.entries(troops)) {
      const dead = Math.min(room, Math.floor(count * NATURE.sickDead));
      room -= dead;
      nature.dead += dead;
      if (count > dead) addTroops(camp.troops, { [key]: count - dead });
    }
  }
  nature.sick = nature.sick.filter((s) => s.until > camp.at);
}

/** Vì sao trại này được miễn thiên tai, null là không được miễn. */
export function exempt(camp: CampState, event: Pick<NatureEvent, "strikeAt" | "week">, days: number, pace: number): string | null {
  const { nature, war } = camp;
  // Đợt gọi thử thì ai cũng thử được, kể cả người mới.
  if (event.week > 0 && nature.since + (days * DAY) / pace > event.strikeAt) return `Trại mới được miễn thiên tai trong ${days} ngày đầu.`;
  if (war.razedAt !== null && war.razedAt + (NATURE.razedDays * DAY) / pace > event.strikeAt) return `Trại vừa bị hủy được miễn thiên tai ${NATURE.razedDays} ngày.`;
  return null;
}

/** Vật liệu cần để phòng một đợt ở cấp này. */
export function guardPrice(camp: CampState, event: NatureEvent, zone: Zone, severity: number): Partial<Bag> {
  if (event.kind === "dien_tap") return {};
  const { trips, guard } = DISASTER[event.kind];
  return bagOf(camp, trips[0] * NATURE.levels[event.levels[zone]]! * severity * NATURE.prepared.guard, guard);
}

/** Vì sao chưa đặt được lệnh phòng, null là được. */
export function guardBlocked(camp: CampState, event: NatureEvent | undefined, zone: Zone, days: number, now: number, pace: number): string | null {
  if (!event || event.strikeAt <= now) return "Không có thiên tai nào sắp tới để phòng.";
  if (camp.nature.ready?.at === event.strikeAt) return "Trại đã phòng xong cho đợt này.";
  if (event.strikeAt - now > (NATURE.guardHours * HOUR) / pace) return "Đặt lệnh phòng được từ 5 giờ sáng thứ Hai, đầu tuần đó.";
  if (event.kind === "dien_tap") return null;
  if (!event.levels[zone]) return `${eventName(event)} không tới ${ZONE_NAME[zone]}, trại bạn không cần phòng.`;
  return exempt(camp, event, days, pace);
}
export function prepareCamp(camp: CampState, event: NatureEvent, zone: Zone, severity: number): void {
  const paid = guardPrice(camp, event, zone, severity);
  pay(camp, paid);
  camp.nature.ready = { at: event.strikeAt, paid };
}

export interface Blow { goods: Partial<Bag>; buildings: Building[]; sick: number; prepared: boolean; capped: boolean }
export type Caps = Pick<NatureSetting, "muc" | "tran_chuyen" | "tran_linh">;

export function fallSick(camp: CampState, name: Sickness["name"], share: number, pace: number): number {
  const troops: Troops = {};
  for (const [key, count] of Object.entries(camp.troops)) {
    const sick = Math.floor(count * Math.min(0.9, share));
    if (sick > 0) troops[key] = sick;
  }
  const count = countTroops(troops);
  if (!count) return 0;
  addTroops(camp.troops, troops, -1);
  camp.nature.sick.push({ name, troops, until: camp.at + (NATURE.sickHours * HOUR) / pace, cured: false });
  return count;
}

/** Thiên tai ập tới trại. Phần nằm trong Hố Trữ không mất, và mọi thứ dừng ở trần của tuần. `safe` là phần được giữ của từng loại. */
export function strikeCamp(camp: CampState, event: NatureEvent, zone: Zone, caps: Caps, pace: number, safe: (resource: Resource) => number): Blow {
  const { nature } = camp;
  const prepared = nature.ready?.at === event.strikeAt;
  nature.struck = event.strikeAt;
  nature.stormed = [];
  nature.deadCap = caps.tran_linh;
  const blow: Blow = { goods: {}, buildings: [], sick: 0, prepared, capped: false };
  const level = event.levels[zone];
  if (event.kind === "dien_tap" || !level) return blow;
  rollWeek(camp, pace);
  const type = DISASTER[event.kind];
  const side = prepared ? 0 : 1;
  const force = NATURE.levels[level]! * caps.muc;
  const { goods, repair } = prepared ? NATURE.prepared : NATURE.bare;
  const room = () => Math.max(0, caps.tran_chuyen - nature.trips);

  const wanted = type.trips[side] * force * goods;
  blow.capped = wanted + type.trips[side] * force * repair > room();
  for (const [r, n] of Object.entries(bagOf(camp, Math.min(wanted, room()), type.lose)) as [Resource, number][]) {
    const lost = Math.floor(Math.min(n, Math.max(0, camp.resources[r] - safe(r))));
    if (lost <= 0) continue;
    camp.resources[r] -= lost;
    blow.goods[r] = lost;
    nature.trips += (lost * POINTS[r]) / tripPoints(camp);
  }

  const bill = Math.min(type.trips[side] * force * repair, room());
  const standing = [...new Set([...type.hits, ...BUILDINGS])].filter((b) => camp.buildings[b].level > 0 && !nature.damaged.includes(b));
  if (bill > 0 && standing.length) {
    blow.buildings = standing.slice(0, NATURE.damaged[side]);
    nature.trips += bill;
    const more = bagOf(camp, bill, NATURE.repairCost);
    for (const r of RESOURCES) if (more[r]) nature.repair[r] = (nature.repair[r] ?? 0) + more[r];
    nature.damaged.push(...blow.buildings);
    // Đang sửa dở mà bị thêm thì phải sửa lại từ đầu.
    Object.assign(nature, { repairHours: NATURE.repairHours[side], repairUntil: null, healsAt: camp.at + (NATURE.selfRepairHours * HOUR) / pace });
  }
  blow.sick = fallSick(camp, event.kind, type.sick[side] * force, pace);
  return blow;
}

export interface Aftermath { illness: Illness | null; sick: number; relief: Partial<Bag>; minutes: number; boon: Resource | null }
/** Thiên tai vừa qua: bệnh lan ra ở nơi có bệnh, ai bị thiệt hại đều có cứu trợ, và để lại cơ hội. hurt: đợt này trại có bị thiệt hại không. */
export function closeEvent(camp: CampState, event: NatureEvent, zone: Zone, caps: Caps, pace: number): Aftermath {
  const { nature } = camp;
  const prepared = nature.ready?.at === event.strikeAt;
  nature.closed = event.strikeAt;
  nature.ready = null;
  const after: Aftermath = { illness: null, sick: 0, relief: {}, minutes: 0, boon: null };
  if (event.kind === "dien_tap") {
    after.minutes = prepared ? NATURE.drillMinutes : 0;
    camp.speedupMinutes += after.minutes;
    return after;
  }
  const level = event.levels[zone];
  if (!level) return after;
  const { illness, boon } = DISASTER[event.kind];
  if (illness) {
    after.illness = illness;
    after.sick = fallSick(camp, illness, ILLNESS[illness].sick[prepared ? 0 : 1] * NATURE.levels[level]! * caps.muc, pace);
  }
  after.relief = bagOf(camp, NATURE.relief.trips, { luong: 0.35, go: 0.35, da: 0.3 });
  after.minutes = NATURE.relief.minutes;
  pay(camp, after.relief, 1);
  camp.speedupMinutes += after.minutes;
  after.boon = boon;
  nature.boon = { resource: boon, until: camp.at + (NATURE.boon.hours * HOUR) / pace };
  return after;
}

// ------------------------------------------------------------------ Sửa nhà và chữa bệnh

export function repairBlocked(camp: CampState): string | null {
  const { damaged, repairUntil, repair } = camp.nature;
  if (!damaged.length) return "Không có nhà nào đang hư.";
  if (repairUntil !== null) return "Đội sửa đang làm rồi.";
  return canPay(camp, repair) ? null : "Chưa đủ tài nguyên để sửa.";
}
export function startRepair(camp: CampState, now: number, pace: number): void {
  pay(camp, camp.nature.repair);
  camp.nature.repairUntil = now + (camp.nature.repairHours * HOUR) / pace;
}

/** Giá chữa mọi lính đang ốm mà chưa ai chữa, bằng giá chữa vết thương. */
export function curePrice(camp: CampState): Partial<Bag> {
  const cost: Partial<Bag> = {};
  for (const { troops, cured } of camp.nature.sick) {
    if (cured) continue;
    for (const [key, count] of Object.entries(troops)) {
      const full = trainPrice(parseTroop(key).tier, count).cost;
      for (const r of RESOURCES) if (full[r]) cost[r] = (cost[r] ?? 0) + full[r] * HEALING.cost;
    }
  }
  for (const r of RESOURCES) if (cost[r]) cost[r] = Math.ceil(cost[r]);
  return cost;
}
export function cureBlocked(camp: CampState): string | null {
  if (!sickCount(camp)) return "Không có ai ốm.";
  if (camp.nature.sick.every((s) => s.cured)) return "Thầy lá đang chữa rồi.";
  if (camp.buildings.benh_xa.level === 0) return `Cần dựng ${BUILDING.benh_xa.name} trước.`;
  return canPay(camp, curePrice(camp)) ? null : "Chưa đủ tài nguyên để chữa.";
}
export function startCure(camp: CampState, now: number, pace: number): void {
  pay(camp, curePrice(camp));
  for (const s of camp.nature.sick) if (!s.cured) Object.assign(s, { cured: true, until: Math.min(s.until, now + (NATURE.cureHours * HOUR) / pace) });
}

/** Trại dời đi hoặc dời tới chỗ đang có thiên tai thì phải chờ, từ 4 giờ sáng tới lúc thiên tai qua. */
export const moveLocked = (event: NatureEvent | undefined, zones: readonly Zone[], now: number): boolean =>
  event !== undefined && event.kind !== "dien_tap" && event.lockAt <= now && now < event.endAt && zones.some((z) => event.levels[z] > 0);

// ------------------------------------------------------------------ Phần gửi cho người chơi

export interface NatureView {
  on: boolean;
  /** Tuần của mùa đang tới. */
  week: number;
  /** Đợt đang diễn ra và các đợt sắp tới. */
  events: NatureEvent[];
  severity: number; capTrips: number; capDead: number; exemptDays: number;
  /** Những vành đất còn nằm dưới nước. Đất lộ ra đúng lúc vành mở. */
  drowned: Ring[];
}
