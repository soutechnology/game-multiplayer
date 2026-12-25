import { z } from "zod";
import { type Bag } from "./balance.ts";
import { addTroops, canPay, countTroops, housing, parseTroop, pay, soldiersTotal, tripsToBag, type CampState, type Troops } from "./camp.ts";
import { FACTIONS, type Faction } from "./constants.ts";
import type { Point } from "./geometry.ts";
import { DISASTERS, NATURE, fallSick, serverWeek, type Disaster } from "./nature.ts";
import { DRAINED, FRONTIER, HOME, REGIONS, type Region } from "./regions.ts";

const HOUR = 3_600_000;

/**
 * Vòng xoáy: thiên tai làm mất mùa, mất mùa sinh đói, người đói bỏ đi và mang bệnh theo, không ai giúp thì đi cướp.
 * Luật và lý do nằm ở docs/vong-xoay.md, mô phỏng ở docs/so-lieu/sim_vong_xoay.py.
 */
export const SPIRAL = {
  start: { luong: 75, khoe: 90 },
  /** Từ good là xanh, từ poor là vàng, dưới nữa là đỏ. */
  good: 60, poor: 30,
  foodCut: { vang: 0.15, do: 0.3 },
  /** Số vùng bên đang có dịch được tính tối đa. */
  spreadFrom: 2,
  /** Vùng nhà: chưa xuống đỏ trong chừng này ngày đầu, và đỏ quá redDays ngày thì bật lại bounce. */
  shelterDays: 14, redDays: 3, bounce: 35,
  /** Mỗi người chơi lấy trung bình chừng này chuyến thức ăn một ngày thì tính là hái quá tay hết mức. */
  overpickTrips: 4,
  /** Người vắng quá chừng này ngày thì không tính vào số người của vùng. */
  activeDays: 3,
  /** Chừng này phần số người đang chơi của phe cùng góp thì vùng nhận đủ mức giúp trong ngày. */
  aidCrew: 0.1,
} as const;

export const SPIRAL_REGIONS = REGIONS.filter((r) => r !== "ron_nuoc");

const n = FACTIONS.length;
/** Những vùng chung ranh giới. */
export const NEIGHBORS = Object.fromEntries(REGIONS.map((r) => [r, [] as Region[]])) as Record<Region, Region[]>;
FACTIONS.forEach((_, f) => {
  const join = (a: Region, b: Region) => { NEIGHBORS[a].push(b); NEIGHBORS[b].push(a); };
  const [left, right] = [FRONTIER[2 * f]!, FRONTIER[2 * f + 1]!];
  join(HOME[f]!, left);
  join(HOME[f]!, right);
  join(HOME[f]!, HOME[(f + 1) % n]!);
  join(left, right);
  join(right, FRONTIER[(2 * f + 2) % (2 * n)]!);
  join(right, DRAINED[f]!);
  join(left, DRAINED[(f + n - 1) % n]!);
  join(DRAINED[f]!, DRAINED[(f + 1) % n]!);
});

/** Giữa vùng, để đặt tên vùng, làm chỗ nhận hàng và chỗ đoàn chạy đói đi tới. */
export function regionCenter(region: Region): Point {
  const at = (turn: number, radius: number): Point => {
    const angle = (turn - 0.25) * 2 * Math.PI;
    return [Math.round(Math.cos(angle) * radius), Math.round(Math.sin(angle) * radius)];
  };
  if (HOME.includes(region)) return at((HOME.indexOf(region) + 0.5) / n, 560);
  if (FRONTIER.includes(region)) return at((FRONTIER.indexOf(region) + 0.5) / (2 * n), 385);
  if (DRAINED.includes(region)) return at((DRAINED.indexOf(region) + 1) / n, 210);
  return [0, 0];
}
export const isHome = (region: Region): boolean => HOME.includes(region);

// ------------------------------------------------------------------ Cấu hình

const num = (min: number, max: number, rule: string) => z.number(rule).min(min, rule).max(max, rule);
const POINT = "Mức mỗi ngày phải từ 0 đến 20.";
const HIT = "Mức trừ phải từ 0 đến 100.";
const WEEK = "Tuần phải từ 2 đến 10.";
const pair = (max: number, rule: string) => z.object({ luong: num(0, max, rule), khoe: num(0, max, rule) });
const HomeRow = z.object({ tuan: z.number(WEEK).int(WEEK).min(2, WEEK).max(10, WEEK), loai: z.enum(DISASTERS), cap: z.number().int().min(1, "Cấp phải từ 1 đến 3.").max(3, "Cấp phải từ 1 đến 3.") });
const HomeRows = z.array(HomeRow).max(9).refine((rows) => new Set(rows.map((r) => r.tuan)).size === rows.length, "Mỗi phe chỉ một đợt mỗi tuần.");
export type HomeRow = z.infer<typeof HomeRow>;
export type HomeSchedule = Record<Faction, HomeRow[]>;
const rows = (...list: [tuan: number, loai: Disaster, cap: number][]): HomeRow[] => list.map(([tuan, loai, cap]) => ({ tuan, loai, cap }));
/** Số đợt và tổng cấp của năm phe bằng nhau, chỉ khác tuần. */
export const HOME_SCHEDULE: HomeSchedule = {
  lam_uoc: rows([2, "giong_set", 1], [4, "ret_muon", 1], [6, "giong_set", 2], [8, "mua_dam", 2], [10, "giong_set", 1]),
  thach_tran: rows([2, "ret_muon", 1], [4, "giong_set", 1], [5, "mua_dam", 2], [7, "giong_set", 2], [9, "giong_set", 1]),
  hai_dang: rows([3, "giong_set", 1], [5, "ret_muon", 1], [7, "mua_dam", 2], [9, "giong_set", 2], [10, "giong_set", 1]),
  ky_nguyen: rows([3, "ret_muon", 1], [4, "giong_set", 1], [6, "mua_dam", 2], [8, "giong_set", 2], [10, "giong_set", 1]),
  sa_lu: rows([2, "giong_set", 1], [5, "ret_muon", 1], [6, "giong_set", 1], [8, "giong_set", 2], [9, "mua_dam", 2]),
};

/**
 * hoi: tự hồi mỗi ngày. doi: vùng đói thì mất sức khỏe và bớt miệng ăn. trung: mức trừ ở cấp 2. giam_phong: phần đỡ được khi cả vùng cùng phòng.
 * lay: mất sức khỏe vì mỗi vùng bên có dịch. om: phần lính ốm mỗi ngày trong vùng dịch. doan: số đoàn rời vùng đói mỗi ngày. cuop: phần đoàn thành cướp.
 * giup: mức giúp tối đa mỗi ngày. nai: lương thêm mỗi ngày ở vùng có đàn Nai Rêu.
 */
export const SpiralSetting = z.object({
  bat: z.boolean(),
  hoi: pair(20, POINT),
  hai_qua_tay: num(0, 20, POINT),
  doi: pair(20, POINT),
  trung: z.object(Object.fromEntries(DISASTERS.map((d) => [d, pair(100, HIT)])) as Record<Disaster, ReturnType<typeof pair>>),
  giam_phong: num(0, 1, "Phần đỡ được phải từ 0 đến 100%."),
  lay: num(0, 20, POINT),
  om: num(0, 0.2, "Phần lính ốm phải từ 0 đến 20%."),
  doan: z.number().int("Số đoàn phải là số nguyên.").min(0, "Số đoàn phải từ 0 đến 6.").max(6, "Số đoàn phải từ 0 đến 6."),
  cuop: num(0, 1, "Phần thành cướp phải từ 0 đến 100%."),
  giup: pair(20, POINT),
  nai: num(0, 20, POINT),
  lich_nha: z.object(Object.fromEntries(FACTIONS.map((f) => [f, HomeRows])) as Record<Faction, typeof HomeRows>),
}).default({
  bat: true, hoi: { luong: 3, khoe: 4 }, hai_qua_tay: 4, doi: { luong: 2, khoe: 2 },
  trung: { giong_set: { luong: 40, khoe: 25 }, lu_tuyet_tan: { luong: 60, khoe: 50 }, ret_muon: { luong: 40, khoe: 85 }, sat_lo: { luong: 40, khoe: 25 }, mua_dam: { luong: 50, khoe: 95 } },
  giam_phong: 0.6, lay: 3, om: 0.03, doan: 2, cuop: 0.4, giup: { luong: 4, khoe: 5 }, nai: 6, lich_nha: HOME_SCHEDULE,
});
export type SpiralSetting = z.infer<typeof SpiralSetting>;

// ------------------------------------------------------------------ Hai thước

export interface Gauges { luong: number; khoe: number }
export type Gauge = keyof Gauges;
export type Tone = "xanh" | "vang" | "do";
export const toneOf = (value: number): Tone => (value >= SPIRAL.good ? "xanh" : value >= SPIRAL.poor ? "vang" : "do");
export const TONE_NAME: Record<Gauge, Record<Tone, string>> = {
  luong: { xanh: "No", vang: "Thiếu", do: "Đói" },
  khoe: { xanh: "Lành", vang: "Có bệnh", do: "Dịch" },
};
/** Vùng thiếu lương thì thu thập thức ăn được ít hơn chừng này. */
export const foodCut = (luong: number): number => { const tone = toneOf(luong); return tone === "xanh" ? 0 : SPIRAL.foodCut[tone]; };

/** Thiên tai trừ vào hai thước của vùng. guarded: phần số trại đã phòng, từ 0 đến 1. */
export function gaugeHit(kind: Disaster, level: number, guarded: number, severity: number, rules: SpiralSetting): Gauges {
  const force = NATURE.levels[level]! * severity * (1 - rules.giam_phong * guarded);
  const { luong, khoe } = rules.trung[kind];
  return { luong: luong * force, khoe: khoe * force };
}

/** overpick: hái quá tay tới đâu, từ 0 đến 1. day: ngày thứ mấy của máy chủ. red: vùng đã đỏ liền mấy ngày. */
export interface DayInput { overpick: number; sickNeighbors: number; herd: boolean; home: boolean; day: number; red: number }
export const bound = (value: number, home: boolean, day: number): number => Math.min(100, Math.max(home && day <= SPIRAL.shelterDays ? SPIRAL.poor : 0, value));
/** Hai thước sau một ngày, tính lúc 5 giờ sáng. */
export function turnDay({ luong, khoe }: Gauges, { overpick, sickNeighbors, herd, home, day, red }: DayInput, rules: SpiralSetting): Gauges {
  const hungry = toneOf(luong) === "do";
  let food = luong + rules.hoi.luong - rules.hai_qua_tay * overpick + (hungry ? rules.doi.luong : 0) + (herd ? rules.nai : 0);
  let health = khoe + (hungry ? -rules.doi.khoe : rules.hoi.khoe);
  // Vùng no thì không lây từ vùng bên, nên nuôi no cũng là cách chống dịch.
  if (toneOf(luong) !== "xanh") health -= rules.lay * Math.min(SPIRAL.spreadFrom, sickNeighbors);
  if (home && red > SPIRAL.redDays) [food, health] = [Math.max(food, SPIRAL.bounce), Math.max(health, SPIRAL.bounce)];
  return { luong: bound(food, home, day), khoe: bound(health, home, day) };
}

/** Đàn Nai Rêu của một phe tuần này ở vùng nào. Đàn đi giữa vùng nhà, hai vùng biên viễn và vùng đáy cạn, đổi vùng lúc 20 giờ thứ Hai. */
export function herdAt(faction: Faction, now: number, openedAt: number, pace: number): Region {
  const f = FACTIONS.indexOf(faction);
  const week = Math.max(1, serverWeek(now - (15 * HOUR) / pace, openedAt, pace));
  return [HOME[f]!, FRONTIER[2 * f]!, DRAINED[f]!, FRONTIER[2 * f + 1]!][(week - 1) % 4]!;
}

// ------------------------------------------------------------------ Người chơi giúp vùng

export const AIDS = ["luong", "thuoc"] as const;
export type Aid = (typeof AIDS)[number];
/** gauge: thước được tăng. trips, share: giá tính bằng chuyến. */
export const AID: Record<Aid, { name: string; gauge: Gauge; trips: number; share: Partial<Bag>; perDay: number }> = {
  luong: { name: "Chở lương", gauge: "luong", trips: 1, share: { luong: 1 }, perDay: 2 },
  thuoc: { name: "Đưa thuốc", gauge: "khoe", trips: 0.5, share: { luong: 0.5, go: 0.5 }, perDay: 2 },
};
/** Số việc giúp vùng đã làm trong ngày. */
export interface AidCount { day: number; luong: number; thuoc: number; doan: number }
export const aidToday = ({ nature: { aid } }: CampState, day: number): AidCount => (aid.day === day ? aid : { day, luong: 0, thuoc: 0, doan: 0 });
export const aidPrice = (camp: CampState, aid: Aid): Partial<Bag> => tripsToBag(camp, AID[aid].trips, AID[aid].share);

/** Vì sao chưa giúp được vùng này, null là được. left: hôm nay vùng còn nhận được mấy chuyến. */
export function aidBlocked(camp: CampState, aid: Aid, region: Gauges & { left: Record<Aid, number> }, day: number): string | null {
  const { gauge, perDay } = AID[aid];
  if (toneOf(region[gauge]) === "xanh") return gauge === "luong" ? "Vùng này đang no, chưa cần chở lương." : "Vùng này đang lành, chưa cần đưa thuốc.";
  if (aidToday(camp, day)[aid] >= perDay) return `Hôm nay bạn đã giúp đủ ${perDay} chuyến loại này.`;
  if (region.left[aid] <= 0) return "Hôm nay vùng này đã nhận đủ, mai giúp tiếp nhé.";
  return canPay(camp, aidPrice(camp, aid)) ? null : aid === "luong" ? "Trại không đủ thức ăn để chở." : "Trại không đủ thức ăn và gỗ để làm thuốc.";
}

// ------------------------------------------------------------------ Đoàn Chạy Đói và Đám Cướp Đói

export const BAND = {
  perDay: 2,
  /** Đón về thì thêm dân tới chừng này phần chỗ ở. Đoàn mang bệnh làm ốm sick phần lính trong trại. */
  people: 0.05, sick: 0.02,
  trips: { don: 1, tien: 0.5 },
  /** Đi hết chừng này giờ, rồi chờ giúp cho đủ waitHours kể từ lúc rời vùng. */
  walkHours: 12, waitHours: 48,
  /** Không ai đón thì vùng mới bớt chừng này lương, và bớt chừng này sức khỏe nếu đoàn mang bệnh. Tiễn về thì vùng cũ thêm chừng này lương. */
  eats: 1, infects: 1, returns: 1,
  /** Cướp đứng cách đường không quá reach ô thì lấy được share số hàng, và tự tan sau chừng này giờ. */
  reach: 15, share: 0.25, banditHours: 72,
} as const;
export type BandAct = keyof typeof BAND.trips;
export const bandPrice = (camp: CampState, act: BandAct): Partial<Bag> => tripsToBag(camp, BAND.trips[act], { luong: 1 });
const roomLeft = (camp: CampState): number => Math.max(0, Math.floor(housing(camp) - camp.people - soldiersTotal(camp)));
/** Đón một đoàn thì được thêm bao nhiêu dân. */
export const bandPeople = (camp: CampState): number => Math.min(roomLeft(camp), Math.floor(housing(camp) * BAND.people));

export function bandBlocked(camp: CampState, act: BandAct, day: number): string | null {
  if (aidToday(camp, day).doan >= BAND.perDay) return "Hôm nay bạn đã giúp đủ hai đoàn.";
  if (act === "don" && !bandPeople(camp)) return "Trại đã hết chỗ ở. Bạn vẫn cho đoàn ăn rồi tiễn được.";
  return canPay(camp, bandPrice(camp, act)) ? null : "Trại không đủ thức ăn.";
}
export function welcomeBand(camp: CampState, sick: boolean, pace: number): { people: number; sick: number } {
  const people = bandPeople(camp);
  pay(camp, bandPrice(camp, "don"));
  camp.people += people;
  return { people, sick: sick ? fallSick(camp, "dich", BAND.sick, pace) : 0 };
}

/** Bậc của Đám Cướp Đói: vùng nhà vừa sức người mới, vào sâu và về cuối mùa thì đông hơn. */
export const banditLevel = (region: Region, week: number): number =>
  Math.min(15, (isHome(region) ? 1 : FRONTIER.includes(region) ? 4 : 7) + Math.floor(Math.min(week, 10) / 2));

// ------------------------------------------------------------------ Trong trại

/** Trại ở vùng đang có dịch: mỗi ngày một phần lính ốm. Trả về số lính vừa ốm. */
export function plague(camp: CampState, day: number, share: number, pace: number): number {
  if (camp.nature.plague >= day) return 0;
  camp.nature.plague = day;
  return fallSick(camp, "dich", share, pace);
}

/** Cho một phần năm số lính trong trại về làm dân, bậc thấp đi trước. */
export function demobOffer(camp: CampState): Troops {
  const leaving: Troops = {};
  let left = Math.ceil(countTroops(camp.troops) / 5);
  for (const key of Object.keys(camp.troops).sort((a, b) => parseTroop(a).tier - parseTroop(b).tier || a.localeCompare(b))) {
    const count = Math.min(left, camp.troops[key]!);
    if (count > 0) addTroops(leaving, { [key]: count });
    left -= count;
  }
  return leaving;
}

// ------------------------------------------------------------------ Phần gửi cho người chơi

/** Vì sao thước vừa giảm. */
export const CAUSES = [...DISASTERS, "hai_qua_tay", "doi", "lay", "doan"] as const;
export type Cause = (typeof CAUSES)[number];
export const CAUSE_NAME: Record<Cause, string> = {
  giong_set: "Giông Sét vừa qua", lu_tuyet_tan: "Lũ Tuyết Tan vừa qua", ret_muon: "Rét Muộn vừa qua", sat_lo: "Sạt Lở vừa qua", mua_dam: "Mưa Dầm vừa qua",
  hai_qua_tay: "hái và săn quá tay", doi: "người đói sinh bệnh", lay: "bệnh lây từ vùng bên", doan: "có đoàn chạy đói tới mà không ai đón",
};

/** Tình hình một vùng. left: hôm nay còn nhận được mấy chuyến giúp. camps, guarded: số trại tính vào phòng chung và số đã phòng. */
export interface RegionView extends Gauges { region: Region; why: Partial<Record<Gauge, Cause>>; left: Record<Aid, number>; camps: number; guarded: number; herd: Faction | null }
/** Một đoàn người chơi này đang thấy hoặc được báo tin. bandit: đã thành cướp, đánh như một bầy thú ở đúng ô đó. */
export interface BandView { id: string; from: Region; at: Region; sick: boolean; x: number; y: number; until: number; bandit: boolean }
export interface SpiralView { on: boolean; regions: RegionView[]; bands: BandView[] }
