import { z } from "zod";
import { BOND, BRANCH, BUILDINGS, PEOPLE, POINTS, RESOURCES, SITES, gameDay, levelRow, type Bag, type Building, type Resource, type Goods } from "./balance.ts";
import { bagPoints } from "./trade.ts";
import { DEFAULT_FLAME_RULES, FlameRules } from "./flame.ts";
import { CRAFTS, CraftRules, DEFAULT_CRAFT_RULES, RANK_MAX, buildingShare, campRow, quirk } from "./craft.ts";
import { DEFAULT_SUPPLY, Supply } from "./supply.ts";
import { addTroops, drawStock, parseTroop, ratesPerHour, stockWithYard, type CampState, type Troops } from "./camp.ts";
import { CallSetting, NatureSetting, working } from "./nature.ts";
import { SpiralSetting } from "./spiral.ts";
import { EventSetting } from "./sukien.ts";
import { BossCall, BossSetting } from "./boss.ts";
import type { AllyBrief } from "./alliance.ts";
import { orderOf, type LeadSide } from "./leaders.ts";

const HOUR = 3_600_000;
const DAY = 24 * HOUR;

// ------------------------------------------------------------------ Các vành đất ở vùng giữa

export const RINGS = ["bien_vien", "day_can", "ron_nuoc"] as const;
export type Ring = (typeof RINGS)[number];

/**
 * outer: bán kính ngoài. Mỏ lớn: slots đội cùng lấy một lúc, trip là hệ số mỗi chuyến so với mỏ thường, gems là số Ngọc Triều mỗi chuyến đầy,
 * backHours mọc lại, noticeMinutes báo trước chỗ mới, regions số vùng của vành, mines số mỏ mỗi vùng. dead: phần quân gục chết hẳn.
 */
export const RING: Record<Ring, { name: string; outer: number; slots: number; trip: number; gems: number; backHours: number; noticeMinutes: number; regions: number; mines: number; dead: number }> = {
  bien_vien: { name: "Biên viễn", outer: SITES.homeRadius, slots: 3, trip: 1.25, gems: 0, backHours: 4, noticeMinutes: 30, regions: 10, mines: 400, dead: 0.1 },
  day_can: { name: "Đáy cạn", outer: 295, slots: 6, trip: 1.5, gems: 2, backHours: 8, noticeMinutes: 60, regions: 5, mines: 500, dead: 0.2 },
  ron_nuoc: { name: "Rốn Nước", outer: 120, slots: 10, trip: 2, gems: 4, backHours: 12, noticeMinutes: 120, regions: 1, mines: 300, dead: 0.3 },
};
/** Vành chứa điểm này, null nếu ở vùng rìa an toàn. */
export function ringAt(x: number, y: number): Ring | null {
  const radius = Math.hypot(x, y);
  return radius < RING.ron_nuoc.outer ? "ron_nuoc" : radius < RING.day_can.outer ? "day_can" : radius < RING.bien_vien.outer ? "bien_vien" : null;
}

export const MINE = {
  /** Mỗi đội lấy được chừng này chuyến của trại có cỡ hợp với cấp mỏ. */
  tripsPerSlot: 4,
  /** Đang lấy dở mà không ai tới chừng này giờ thì mỏ biến mất và mọc chỗ khác. */
  idleHours: 24,
  campGap: 5,
} as const;
export const minePoints = (ring: Ring, level: number) => Math.round(RING[ring].slots * MINE.tripsPerSlot * levelRow(level * 5).trip);

// ------------------------------------------------------------------ Cấu hình riêng từng máy chủ, sửa được trong trang quản trị

export const MAX_SETTING_DAYS = 365;
/** Mùa 1 dài mười tuần. */
export const SEASON_DAYS = 70;
const DAY_RULE = `Ngày mở vùng phải là số nguyên từ 1 đến ${MAX_SETTING_DAYS}.`;
const day = z.number(DAY_RULE).int(DAY_RULE).min(1, DAY_RULE).max(MAX_SETTING_DAYS, DAY_RULE);
const SPAN_RULE = `Số ngày bảo vệ phải từ 0 đến ${MAX_SETTING_DAYS}.`;
const span = z.number(SPAN_RULE).min(0, SPAN_RULE).max(MAX_SETTING_DAYS, SPAN_RULE);
const SHARE_RULE = "Tỷ lệ phải từ 0 đến 100%.";
export const MAX_PASS_CREW = 50;
export const MAX_PASS_MINUTES = 1000;
const CREW_RULE = `Số người cùng công ải phải là số nguyên từ 1 đến ${MAX_PASS_CREW}.`;
const crew = z.number(CREW_RULE).int(CREW_RULE).min(1, CREW_RULE).max(MAX_PASS_CREW, CREW_RULE);
const TOUGH_RULE = `Độ bền cổng phải từ 1 đến ${MAX_PASS_MINUTES} phút.`;
const toughness = z.number(TOUGH_RULE).min(1, TOUGH_RULE).max(MAX_PASS_MINUTES, TOUGH_RULE);
export const MAX_AID_FEE = 0.9;
const AID_TRIPS_RULE = "Số chuyến viện trợ phải là số từ 0 trở lên.";
const AID_FEE_RULE = `Phần hao dọc đường phải từ 0 đến ${MAX_AID_FEE * 100}%.`;
export const MAX_TRADE_FEE = 0.5;
const TRADE_FEE_RULE = `Phí chợ phải từ 0 đến ${MAX_TRADE_FEE * 100}%.`;
export const MAX_TITHE = 0.3;
const TITHE_RULE = "Phần liên minh hưởng phải từ 0 đến 30%.";
export const MAX_MARKS = CRAFTS.length * RANK_MAX;
const AID_MARKS_RULE = `Bậc Trại phải là số nguyên từ 0 đến ${MAX_MARKS}.`;
export const SETTINGS = {
  /** Người mới được bảo vệ share × số ngày máy chủ đã mở lúc họ vào, không dưới minDays, không quá maxDays (null là không có trần). */
  bao_ve_nguoi_moi: z.object({ share: z.number(SHARE_RULE).min(0, SHARE_RULE).max(1, SHARE_RULE), minDays: span, maxDays: span.nullable() })
    .refine((s) => s.maxDays === null || s.maxDays >= s.minDays, "Mức trần không được thấp hơn mức tối thiểu.")
    .default({ share: 0.5, minDays: 3, maxDays: null }),
  /** Ngày thứ mấy của máy chủ thì bắt đầu học được quân vùng. Kịch bản mùa 1 là ngày 8. Đang để mở ngay để chơi thử. */
  ngay_quan_vung: z.object({ ngay: day }).default({ ngay: 1 }),
  /** Ngày thứ mấy của máy chủ thì ải vào từng vành mở cho cả năm phe cùng đánh. Theo lịch mùa đầu, mỗi chặng cách nhau 10 ngày. */
  ngay_mo_vung: z.object({ bien_vien: day, day_can: day, ron_nuoc: day, mua: day.default(SEASON_DAYS) })
    .refine((s) => s.bien_vien <= s.day_can && s.day_can <= s.ron_nuoc, "Vùng phía trong không được mở trước vùng phía ngoài.")
    .refine((s) => s.ron_nuoc <= s.mua, "Ngày mở ải phải nằm trong mùa.")
    .default({ bien_vien: 11, day_can: 21, ron_nuoc: 31, mua: SEASON_DAYS }),
  /**
   * Cửa ải: bật thì tới ngày mở, một hội còn phải công và chiếm ải thì phe mới vào được. nguoi: ít nhất chừng này người cùng đánh.
   * khung_gio: chỉ công được trong Khung Giờ Chiến. phut: cổng mỗi ải bền bằng chừng này phút đánh của một đạo đầy.
   */
  cua_ai: z.object({ bat: z.boolean(), nguoi: crew, khung_gio: z.boolean(), phut: z.object({ bien_vien: toughness, day_can: toughness, ron_nuoc: toughness }) })
    .default({ bat: true, nguoi: 3, khung_gio: true, phut: { bien_vien: 12, day_can: 24, ron_nuoc: 40 } }),
  /** Viện trợ đồng minh: mỗi ngày nhận tối đa trips chuyến (0 là tắt), hao fee dọc đường, trại từ Bậc Trại marks mới gửi được. */
  vien_tro: z.object({
    trips: z.number(AID_TRIPS_RULE).min(0, AID_TRIPS_RULE),
    fee: z.number(AID_FEE_RULE).min(0, AID_FEE_RULE).max(MAX_AID_FEE, AID_FEE_RULE),
    marks: z.number(AID_MARKS_RULE).int(AID_MARKS_RULE).min(0, AID_MARKS_RULE).max(MAX_MARKS, AID_MARKS_RULE),
  }).default({ trips: 1, fee: 0.05, marks: 18 }),
  /** Chợ rao vặt: mỗi bên mất phi phần hàng mình nhận. Người mang Dấu Bội Ước chịu gấp đôi. */
  cho: z.object({ phi: z.number(TRADE_FEE_RULE).min(0, TRADE_FEE_RULE).max(MAX_TRADE_FEE, TRADE_FEE_RULE) }).default({ phi: 0.2 }),
  /** Thành viên khai thác trên đất liên minh thì kho liên minh được thêm phần này, không trừ của người khai thác. */
  lien_minh: z.object({ phan: z.number(TITHE_RULE).min(0, TITHE_RULE).max(MAX_TITHE, TITHE_RULE) }).default({ phan: 0.08 }),
  /** Điểm từng việc của năm nghề, mức tính đủ mỗi ngày và giá Bậc Trại. */
  nghe: CraftRules.default(DEFAULT_CRAFT_RULES),
  /** Người chơi nhận được nhiều hay ít tài nguyên, theo từng nguồn. */
  tai_nguyen: Supply.default(DEFAULT_SUPPLY),
  /** Sự kiện theo mùa và trần thưởng mỗi tuần. */
  su_kien: EventSetting,
  /** Vật phẩm nhận từ xem quảng cáo: bật tắt, giới hạn ngày và giá dùng. */
  quang_cao: FlameRules.default(DEFAULT_FLAME_RULES),
  /** Lịch, mức độ và trần thiệt hại của thiên tai. */
  thien_tai: NatureSetting,
  /** Vòng xoáy thiên tai, đói, dịch, loạn và lịch thiên tai riêng của từng vùng nhà. */
  vong_xoay: SpiralSetting,
  /** Đợt thiên tai quản trị viên gọi thử. */
  goi_thien_tai: CallSetting,
  /** Giờ mở và máu của năm trùm mùa 1. */
  trum: BossSetting,
  /** Lượt trùm quản trị viên gọi thử. */
  goi_trum: BossCall,
} as const;
export type SettingKey = keyof typeof SETTINGS;
export type Setting<K extends SettingKey> = z.infer<(typeof SETTINGS)[K]>;

/** Ngày mở theo kịch bản mùa 1. Mặc định ở trên để mở ngay cho chơi thử, còn máy chủ thật dùng bộ này. */
export const SEASON_ONE = {
  ngay_quan_vung: { ngay: 8 },
  ngay_mo_vung: { bien_vien: 11, day_can: 21, ron_nuoc: 31, mua: SEASON_DAYS },
} as const satisfies { [K in SettingKey]?: Setting<K> };

export function newbieDays(serverDays: number, { share, minDays, maxDays }: Setting<"bao_ve_nguoi_moi">): number {
  return Math.min(maxDays ?? Infinity, Math.max(minDays, serverDays * share));
}

// ------------------------------------------------------------------ Phần chiến tranh trong trại

export interface WarState {
  /** Chưa ai đánh được trại này: bảo vệ người mới, và khiên sau khi giữ được trại hoặc vừa mất trại. */
  newbieUntil: number;
  shieldUntil: number;
  razedAt: number | null;
  /** Chưa được đặt trại lại ở vùng giữa trước lúc này. */
  exileUntil: number;
  /** Liên minh nào chưa được tuyên chiến lại, và tới lúc nào. */
  truces: Record<string, number>;
  /** Đang bị chiếm đóng: bãi sản xuất một nửa, không xây, không luyện. */
  occupied: boolean;
  /** Phần còn lại của ba mặt rào sau những lần bị vây, không sửa được. Dời trại hoặc trại bị hủy thì dựng lại. */
  walls?: number[];
  /** Cỡ nhà lớn nhất từng có trước khi trại bị hủy. Nới lại tới cỡ đó thì rẻ và nhanh hơn. */
  best: Partial<Record<Building, number>>;
  gemWeek: number; gemGot: number;
  lootDay: number; lootPoints: number;
}
export const peacefulWar = (): WarState => ({
  newbieUntil: 0, shieldUntil: 0, razedAt: null, exileUntil: 0, truces: {}, occupied: false, best: {}, gemWeek: 0, gemGot: 0, lootDay: 0, lootPoints: 0,
});

/** Trại chưa bị đánh được tới lúc nào, 0 nếu không có gì che chở. */
export const safeUntil = ({ newbieUntil, shieldUntil }: WarState) => Math.max(newbieUntil, shieldUntil);
/** Tự đi đánh người khác thì mất hết che chở. */
export function dropShield(war: WarState, now: number): void {
  war.newbieUntil = Math.min(war.newbieUntil, now);
  war.shieldUntil = Math.min(war.shieldUntil, now);
}

// ------------------------------------------------------------------ Ngọc Triều và của cướp được

export const GEMS = { perWeek: 20 } as const;
/** Tuần của game, sang tuần mới lúc 5 giờ sáng thứ Hai giờ Việt Nam. */
export const gameWeek = (now: number, pace = 1) => Math.floor((gameDay(now, pace) + 3) / 7);
/** Cất Ngọc Triều vào trại, trả về số thật sự nhận được trong mức trần tuần. */
export function takeGems(camp: CampState, gems: number, now: number, pace: number): number {
  const week = gameWeek(now, pace);
  if (camp.war.gemWeek !== week) Object.assign(camp.war, { gemWeek: week, gemGot: 0 });
  const got = Math.max(0, Math.min(gems, GEMS.perWeek - camp.war.gemGot));
  camp.war.gemGot += got;
  camp.gems += got;
  return got;
}

export const LOOT = { share: 0.5, tripsPerDay: 1, razeTrips: 3 } as const;
/** Hôm nay còn nhận được bao nhiêu điểm từ cướp và cống nạp. */
export const lootRoom = (camp: CampState, day: number) =>
  Math.max(0, campRow(camp).trip * LOOT.tripsPerDay - (camp.war.lootDay === day ? camp.war.lootPoints : 0));
/** Nhận của cướp được trong mức trần ngày, trả về phần thật sự nhận. */
export function takeLoot<B extends Goods>(camp: CampState, bag: B, now: number, pace: number): B {
  const day = gameDay(now, pace);
  const points = bagPoints(bag);
  if (points <= 0) return {} as B;
  const k = Math.min(1, lootRoom(camp, day) / points);
  const got = Object.fromEntries(Object.entries(bag).map(([good, n]) => [good, Math.floor(n * k)] as const).filter(([, n]) => n > 0)) as B;
  camp.war.lootPoints = (camp.war.lootDay === day ? camp.war.lootPoints : 0) + bagPoints(got);
  camp.war.lootDay = day;
  return got;
}

export const VAULT = { trips: 2, price: 0.5, foodHours: 12 } as const;
/**
 * Hố Trữ cỡ `share` giữ được bao nhiêu của một loại. Lấy số lớn hơn trong hai mức: vài chuyến chở,
 * hoặc nửa giá một mốc của Bậc Trại đang có, để trại lớn vẫn dành dụm được cho lần nới nhà sau.
 */
export function vaultHold(camp: CampState, resource: Resource, share: number): number {
  const { trip, food, stone } = campRow(camp);
  const price = { luong: food, go: food, da: stone, quang: 0 }[resource];
  return share * Math.max((trip * VAULT.trips) / POINTS[resource], price * VAULT.price);
}
/** Phần của cải không ai lấy được: Hố Trữ giữ, cộng thức ăn đủ dùng 12 giờ. */
export function safeStock(camp: CampState, resource: Resource): number {
  const share = buildingShare(camp, "kho") * working(camp, "kho") * (1 + quirk(camp, "ho_sau") + quirk(camp, "kho_hai_tang"));
  const held = vaultHold(camp, resource, share);
  return resource === "luong" ? Math.max(held, ratesPerHour(camp).eaten * VAULT.foodHours) : held;
}

// ------------------------------------------------------------------ Vây trại

export const SIEGE = {
  /** Khung Giờ Chiến: thứ Ba, thứ Năm, Chủ nhật, 19 giờ tới 22 giờ, giờ Việt Nam. */
  weekdays: [0, 2, 4] as readonly number[], fromHour: 19, toHour: 22,
  noticeHours: 24, leaveHours: 12, perWindow: 3,
  /** Không tuyên chiến được với trại kém mình quá chừng này Bậc Trại. */
  marksGap: 12,
  shieldHours: 48, truceDays: 3, exileHours: 72, razeGapDays: 14, absentHours: 72,
  facesToBreak: 2, queue: 10,
  /** Hai bên luôn nhìn thấy trại đang bị vây và ba mặt rào trong bán kính này. */
  sight: 6,
  /** Một đạo lính thường đầy sức chứa cùng cỡ trại phá một mặt rào trong chừng này nhịp. */
  wallBeats: 30, beatSeconds: 2.5,
  /** Trại tự cử ra tối đa số đội giữ rào bằng chừng này lần số đạo, tính cho mỗi khung. */
  guardsPerArmy: 2,
  razedShieldDays: 7,
  rebuildCost: 0.3, rebuildTime: 0.2,
} as const;

export const FACES = [{ name: "Mặt tây", at: [-4, 0] }, { name: "Mặt nam", at: [0, 4] }, { name: "Mặt đông", at: [4, 0] }] as const;
export const facePoint = (camp: { x: number; y: number }, face: number): [number, number] => [camp.x + FACES[face]!.at[0], camp.y + FACES[face]!.at[1]];

/** Khung Giờ Chiến đầu tiên mở từ `after` trở đi. Chơi thử nhanh thì ngày của game ngắn lại, nên khung cũng tới sớm và ngắn theo. */
export function nextWindow(after: number, pace = 1): { opensAt: number; closesAt: number } {
  const real = (game: number) => Math.ceil(game / pace - 7 * HOUR);
  const game = (after + 7 * HOUR) * pace;
  for (let d = Math.floor(game / DAY); ; d++) {
    // Ngày 0 của lịch máy tính là thứ Năm.
    if (!SIEGE.weekdays.includes((d + 4) % 7)) continue;
    const opensAt = real(d * DAY + SIEGE.fromHour * HOUR);
    if (opensAt >= after) return { opensAt, closesAt: real(d * DAY + SIEGE.toHour * HOUR) };
  }
}

const RAM: Partial<Record<string, number>> = { quang_lua: 3, bay_ho: 2 };
/** Độ bền của rào, tính bằng số lính phá được nó trong một lượt. Chưa dựng Hàng Rào Trại thì vẫn còn bờ đất. */
export const wallStrength = (camp: CampState): number => Math.max(levelRow(1).capacity, campRow(camp).capacity * buildingShare(camp, "tuong") * (1 + quirk(camp, "rao_gai")));
/** Số giây để đạo này phá xong phần rào còn lại (left từ 1 về 0). */
export function breachSeconds(troops: Troops, wall: number, left: number, lead?: LeadSide): number {
  const force = Object.entries(troops).reduce((n, [key, count]) => n + count * (RAM[BRANCH[parseTroop(key).branch].role] ?? 1), 0) * (1 + orderOf(lead, "sa_nhuoc_lan"))
    * (lead?.bond === "ruot" && lead.chief.id === "sa_nhuoc_lan" ? 1 + BOND.breach : 1);
  return Math.max(1, (left * SIEGE.wallBeats * wall) / Math.max(1, force)) * SIEGE.beatSeconds;
}

/** Phần rào còn lại lúc này. */
export function wallLeft({ left, since, until }: Pick<FaceView, "left" | "since" | "until">, now: number): number {
  return since === null || until === null ? left : Math.max(0.001, left * (1 - (now - since) / (until - since)));
}

/** Đầu hàng. rut: dời về vùng nhà. o_lai: ở nguyên chỗ, nộp cống và hai bên không đánh nhau trong chừng này ngày. */
export const SURRENDER = { days: 7, tributeTrips: 0.4, exileDays: 7 } as const;
export const PLEAS = ["rut", "o_lai"] as const;
export type Plea = (typeof PLEAS)[number];

/** Cống một ngày, chia đều theo của cải nằm ngoài phần Hố Trữ giữ. Trại ít của thì nộp ít. */
export function tributeBag(camp: CampState): Partial<Bag> {
  const open = Object.fromEntries(RESOURCES.map((r) => [r, Math.max(0, stockWithYard(camp, r) - safeStock(camp, r))])) as Bag;
  const k = Math.min(1, (campRow(camp).trip * SURRENDER.tributeTrips) / Math.max(1, bagPoints(open)));
  return Object.fromEntries(RESOURCES.map((r) => [r, Math.floor(open[r] * k)]));
}

export interface TributeView {
  id: string; payer: { id: string; name: string }; to: AllyBrief;
  /** Mình có phần trong số cống này. */
  taking: boolean;
  paid: number; nextAt: number; until: number;
}

export interface FaceView {
  /** Phần rào còn lại, từ 1 về 0. Đang bị phá thì hết ở giờ `until`. */
  left: number; since: number | null; until: number | null;
  attackers: number; defenders: number;
}
/** Một cuộc vây, chỉ gửi cho hai bên trong cuộc. */
export interface SiegeView {
  id: string;
  /** Chỗ trại. Bỏ trống khi người nhận còn mây che ở đó. */
  x?: number; y?: number;
  /** occupied: trại đã bị chiếm, giờ bên tuyên chiến giữ và bên chủ trại đánh để giải vây. */
  stage: "declared" | "occupied";
  owner: { id: string; name: string }; by: AllyBrief;
  /** Mình đứng về phía nào. */
  mine: "owner" | "by";
  leaveUntil: number; opensAt: number; closesAt: number;
  raze: boolean; faces: FaceView[];
  /** Lời xin đầu hàng đang chờ trả lời, và những lời đã bị từ chối. */
  plea: Plea | null; refused: Plea[];
}

/**
 * Trại bị hủy: mọi nhà về cỡ nhỏ và mất tối đa 3 chuyến của cải nằm ngoài phần được giữ. Trả về phần bị lấy.
 * Bậc Trại, nghề, quân, người bị thương, bậc lính đã học, Ngọc Triều và phút rút ngắn còn nguyên.
 */
export function razeCamp(camp: CampState, now: number, pace: number): Partial<Bag> {
  const open = Object.fromEntries(RESOURCES.map((r) => [r, Math.max(0, stockWithYard(camp, r) - safeStock(camp, r))])) as Bag;
  const k = Math.min(1, (campRow(camp).trip * LOOT.razeTrips) / Math.max(1, bagPoints(open)));
  const lost = Object.fromEntries(RESOURCES.map((r) => [r, Math.floor(open[r] * k)])) as Bag;
  for (const r of RESOURCES) drawStock(camp, r, lost[r]);

  const { war } = camp;
  for (const b of BUILDINGS) {
    const { level } = camp.buildings[b];
    if (level > 0) war.best[b] = Math.max(war.best[b] ?? 0, level);
    camp.buildings[b].level = Math.min(1, level);
  }
  for (const job of camp.jobs) {
    if (job.kind === "heal") addTroops(camp.wounded, job.troops);
    if (job.kind === "learn") addTroops(camp.troops, job.from);
  }
  camp.jobs = camp.jobs.filter((j) => j.kind === "study" || j.kind === "research");
  Object.assign(camp.nature, { damaged: [], repair: {}, repairUntil: null });
  delete war.walls;
  Object.assign(war, {
    occupied: false, razedAt: now, shieldUntil: now + (SIEGE.razedShieldDays * DAY) / pace,
  });
  return lost;
}
