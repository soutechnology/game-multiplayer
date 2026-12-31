import { z } from "zod";
import { FACTIONS, type Faction } from "./constants.ts";
import { GATHER, gameDay, type Bag, type Rarity } from "./balance.ts";
import { SEASON_WEEKS, seasonWeek, serverWeek } from "./nature.ts";
import { tripsToBag, type CampState } from "./camp.ts";
import type { GearKind, GearOdds, Grade } from "./gear.ts";
import type { March, Point } from "./geometry.ts";
import type { Ring } from "./war.ts";

/** Năm trùm của mùa 1, theo docs/kich-ban-mua-1.md. Mã trùng với gói hình trum_<mã>. */
export const BOSSES = ["tuong_canh_nut", "co_muoi", "cua_ganh_cho", "song_tuong_bun", "nguoi_giu_day"] as const;
export type Boss = (typeof BOSSES)[number];

/**
 * week: tuần của mùa, trùm luôn vào thứ Bảy. hp: số phút một người có sức trung bình của máy chủ phải đánh, tính cho mỗi người dự kiến tham gia.
 * points: Điểm Triều tối đa mỗi phe. world: cả thế giới đánh chung một con. faces: những chỗ chọn đứng.
 */
export const BOSS: Record<Boss, { name: string; week: number; place: string; hp: number; points: number; world?: true; faces: readonly string[]; rule: string; tale: string }> = {
  tuong_canh_nut: {
    name: "Tượng Canh Nứt", week: 2, place: "vùng nhà của phe", hp: 20, points: 2_000, faces: ["Mặt trước", "Mặt trái", "Mặt phải"],
    rule: "Giáp đá chỉ vỡ khi đủ các mặt cùng bị đánh. Chia quân ra đứng khắp các mặt.",
    tale: "Dưới lớp đá nứt có khắc một mệnh lệnh cũ: “Canh tới khi nước rút.” Pho tượng vẫn tuần tra, như thể còn người ra lệnh.",
  },
  co_muoi: {
    name: "Bầy Cò Muối", week: 4, place: "hai vùng biên viễn của phe", hp: 80 / 3, points: 3_000, faces: ["Quanh bầy"],
    rule: "Cứ 5 phút bầy cò bay sang chỗ khác, quân tự đuổi theo. Có cờ liên minh của phe gần chỗ đậu thì bầy ở lại 8 phút.",
    tale: "Bầy cò tha muối từ đáy cạn về lót tổ. Trong tổ lẫn những mẩu bia đá, mẩu nào cũng có đủ dấu tay của năm phe.",
  },
  cua_ganh_cho: {
    name: "Cua Gánh Chợ", week: 6, place: "đường từ Đáy cạn ra Biên viễn", hp: 100 / 3, points: 4_000, faces: ["Quanh cua"],
    rule: "Phá gãy bốn chân trước thì cua mới đứng lại. Hạ xong có 3 phút trèo lên mai cướp hàng.",
    tale: "Trên mai cua còn nguyên một dãy sạp chợ chìm. Áo của quân rêu treo ở đó mang màu của cả năm phe.",
  },
  song_tuong_bun: {
    name: "Song Tướng Bùn", week: 8, place: "hai đầu Rốn Nước", hp: 100 / 3, points: 6_000, faces: ["Tướng Khiên", "Tướng Chùy"],
    rule: "Hai tướng phải ngã cách nhau không quá 60 giây, không thì tướng ngã trước đứng dậy. Đánh cho máu hai bên tụt đều.",
    tale: "Hai tướng ngã xuống, tay vẫn chỉ về Cửa Đáy. Cánh cửa ấy được mở từ bên trong.",
  },
  nguoi_giu_day: {
    name: "Người Giữ Đáy", week: 10, place: "gần Cửa Đáy, trong Rốn Nước", hp: 80 / 3, points: 9_000, world: true, faces: ["Mặt trước", "Mặt trái", "Mặt phải"],
    rule: "Nước dâng thì chở tiếp tế để đắp đê. Nước xoáy thì đứng đúng mặt đang hở. Nước đứng thì ngừng đánh 60 giây, nghe nó kể.",
    tale: "Người Giữ Đáy buông cây xiên xuống. Cửa Đáy mở, và tiếng đào bên dưới nghe rõ hơn.",
  },
};
/** Lời kể của Người Giữ Đáy, hiện dần từng câu trong 60 giây mọi người ngừng đánh. */
export const LAST_TALE: readonly string[] = [
  "“Không ai hại ai cả. Chính tay ta đã mở Cửa Đáy.”",
  "“Ba trăm năm trước, có một thứ đào từ dưới lên. Chỉ nước mới đè được nó.”",
  "“Ta thả nước vào nhà của tất cả các ngươi. Năm phe từng cùng ký lời thề ấy, rồi quên.”",
  "“Nay nước rút, nó lại đào. Dù lòng bát còn nước hay cạn, nó cũng sẽ lên tới nơi.”",
  "“Tháo Cạn hay Dâng Lại, các ngươi phải tự chọn. Ta canh đủ lâu rồi.”",
];

/** Mọi khoảng thời gian là phút của thế giới, máy chủ chơi thử nhanh thì ngắn theo. */
export const BOSS_RULE = {
  /** Máu tính theo phần này của số người vào chơi trong activeDays ngày. */
  crew: 0.4, activeDays: 7,
  notice: 10, callNotice: 2, lasts: 40,
  /** Trùm rút đi mà chưa gục thì phải đánh chừng này phút, hoặc giao chừng này chuyến tiếp tế, mới có thưởng. */
  fight: 5, trips: 3,
  /** Một chuyến tiếp tế đi mất chừng này phút, tốn chừng này chuyến tài nguyên, và có ích bằng một người đánh một phút. */
  tripTakes: 1, tripCost: { trips: 0.03, share: { luong: 0.5, go: 0.5 } as Partial<Bag> }, tripHits: 1,
  /** Quân đi tới chỗ trùm và về trại không lâu hơn chừng này. */
  walk: 3,
  /** Sức của một đạo và của một người so với mức trung bình của máy chủ, không tính quá mức này. */
  army: 1.5, player: 3,
  /** Quân đánh trùm chỉ bị thương nhẹ: phần mỗi phút, và nhiều nhất. */
  hurt: 0.004, hurtMost: 0.1,
  /** Có tướng dẫn thì đánh mạnh hơn, và tướng được kinh nghiệm bằng chừng này trận thú. */
  chief: 0.1, deputy: 0.05, exp: 5,
  /** Tượng: giáp cản còn lại chừng này sức đánh, và một mặt tính là đang bị đánh trong chừng này phút. */
  armor: 0.2, face: 0.5,
  /** Cò và cua: ở mỗi chỗ mấy phút, có cờ giữ thì mấy phút, bay mất bao lâu, quân đuổi tới mất bao lâu. */
  stay: 5, held: 8, move: 0.4, chase: 0.6,
  /** Cua: phần máu của mỗi chân, thời gian cướp hàng, số lần cướp và mỗi lần được mấy chuyến. */
  leg: 0.15, legs: 4, loot: 3, grabs: 5, grab: 0.1,
  /** Song tướng: ngã cách nhau tối đa, và đứng dậy với phần máu này. */
  apart: 1, rise: 0.3,
  /** Người Giữ Đáy. dang: đánh yếu đi nhiều nhất khi nước ngập, nước ngập hẳn sau rise phút, mỗi chuyến tiếp tế hạ mực nước. */
  flood: 0.6, floods: 5, dike: 0.6, turn: 1, wrong: 0.3, listen: 1, wait: 5, quiet: 0.5, deaf: 0.2,
} as const;
/** Thưởng mỗi người, một lần cho mỗi trùm. Ai đủ điều kiện cũng nhận như nhau. */
export const BOSS_REWARD = { trips: 1.5, minutes: 60, shards: { su_thi: 10, huyen_thoai: 5 } as Record<Rarity, number> } as const;

/**
 * Trùm dạo: tàn ảnh của bốn trùm, ra hằng ngày để lúc chờ trùm thứ Bảy vẫn có cái đánh.
 * Máu chỉ bằng phần hp của trùm thật, thưởng nhỏ, mỗi lượt một lần, không có trang bị và Điểm Triều.
 */
export const ROAM = { bosses: ["tuong_canh_nut", "co_muoi"] as readonly Boss[], inner: ["cua_ganh_cho", "song_tuong_bun"] as readonly Boss[], hp: 0.4, trips: 0.5, minutes: 15, shards: { su_thi: 3, huyen_thoai: 1 } as Record<Rarity, number> } as const;
export const bossName = (boss: Boss, mini?: boolean): string => (mini ? `Tàn ảnh ${BOSS[boss].name}` : BOSS[boss].name);

/** Tàn ảnh ở vành sâu chỉ ra khi vành đó đã mở. */
export const ROAM_NEEDS: Partial<Record<Boss, Ring>> = { cua_ganh_cho: "day_can", song_tuong_bun: "ron_nuoc" };

/** Mỗi trùm rớt một loại trang bị, ai đủ điều kiện nhận thưởng cũng được một món. null: người chơi tự chọn loại. */
export const BOSS_GEAR: Record<Boss, GearKind | null> = { tuong_canh_nut: "giap", co_muoi: "bua", cua_ganh_cho: null, song_tuong_bun: "vu_khi", nguoi_giu_day: null };
export interface BossGear { kind: GearKind | null; grade: Grade }

// ------------------------------------------------------------------ Cấu hình

const HOUR_RULE = "Giờ mở trùm phải là số nguyên từ 6 đến 23.";
const ODDS: GearOdds = { tot: 0.3, quy: 0.1 };
const ODDS_RULE = "Tỉ lệ món Tốt và món Quý cộng lại không được quá 100%.";
const HP_RULE = "Máu trùm phải từ 5% đến 500%.";
/** gio: những giờ mở trong ngày thứ Bảy, giờ Việt Nam. mau: nhân vào máu của mọi trùm. ti_le: phần trang bị Tốt và Quý, còn lại là Thường. */
export const BossSetting = z.object({
  bat: z.boolean(),
  gio: z.array(z.number(HOUR_RULE).int(HOUR_RULE).min(6, HOUR_RULE).max(23, HOUR_RULE)).min(1, "Cần ít nhất một giờ mở trùm.").max(4, "Tối đa bốn giờ mở trùm mỗi ngày.")
    .refine((hours) => hours.every((h, i) => i === 0 || h - hours[i - 1]! >= 1), "Các giờ mở trùm phải khác nhau và xếp từ sớm tới muộn."),
  /** Giờ trùm dạo ra mỗi ngày. Để trống là tắt trùm dạo. */
  gio_dao: z.array(z.number(HOUR_RULE).int(HOUR_RULE).min(6, HOUR_RULE).max(23, HOUR_RULE)).max(4, "Tối đa bốn lượt trùm dạo mỗi ngày.")
    .refine((hours) => hours.every((h, i) => i === 0 || h - hours[i - 1]! >= 1), "Các giờ trùm dạo phải khác nhau và xếp từ sớm tới muộn.").default([12, 20]),
  mau: z.number(HP_RULE).min(0.05, HP_RULE).max(5, HP_RULE),
  ti_le: z.object({ tot: z.number(ODDS_RULE).min(0, ODDS_RULE).max(1, ODDS_RULE), quy: z.number(ODDS_RULE).min(0, ODDS_RULE).max(1, ODDS_RULE) })
    .refine(({ tot, quy }) => tot + quy <= 1 + 1e-9, ODDS_RULE).default(ODDS),
}).default({ bat: true, gio: [12, 20, 22], gio_dao: [12, 20], mau: 1, ti_le: ODDS });
export type BossSetting = z.infer<typeof BossSetting>;
/** Gọi thử một trùm ngay bây giờ. luc: mỗi lần bấm là một số khác nhau, để một lần bấm chỉ ra một lượt. */
export const BossCall = z.object({ luc: z.number().int().min(1), trum: z.enum(BOSSES) }).nullable().default(null);

// ------------------------------------------------------------------ Lịch

const HOUR = 3_600_000;
const DAY = 24 * HOUR;
/** Một lượt mở. key: cùng một trùm trong cùng tuần, để mỗi người chỉ nhận thưởng một lần. */
export interface BossSlot { boss: Boss; week: number; key: string; at: number; mini?: true }

/** Những lượt trùm của tuần thứ `week` kể từ khi mở máy chủ. */
export function bossSlots(week: number, openedAt: number, pace: number, hours: readonly number[]): BossSlot[] {
  const boss = BOSSES.find((b) => BOSS[b].week === seasonWeek(week));
  if (!boss) return [];
  // Cùng cách tính với lịch thiên tai: ngày 0 của lịch máy tính là thứ Năm, nên thứ Bảy của tuần w là ngày 7w + 2.
  const saturday = (Math.floor((gameDay(openedAt, pace) + 3) / 7) + week - 1) * 7 + 2;
  // Ngày chơi bắt đầu lúc 5 giờ sáng, nên chỉ phần sau 5 giờ mới chạy theo tốc độ máy chủ. Nhờ vậy máy chủ chơi thử nhanh vẫn mở đúng thứ Bảy.
  return hours.map((hour) => ({ boss, week, key: `${boss}:${week}`, at: slotAt(saturday, hour, pace) }));
}
/** Lúc mở của giờ `hour` trong ngày chơi `day`. */
function slotAt(day: number, hour: number, pace: number): number {
  const { resetHourVietnam: dawn } = GATHER;
  return Math.ceil((day * DAY + (hour - dawn) * HOUR) / pace - (7 - dawn) * HOUR);
}
/** Những lượt trùm dạo của một ngày chơi. Ngày đã có trùm thứ Bảy thì nghỉ. */
export function roamSlots(day: number, openedAt: number, pace: number, hours: readonly number[]): BossSlot[] {
  const week = Math.floor((day + 3) / 7) - Math.floor((gameDay(openedAt, pace) + 3) / 7) + 1;
  if (week < 1 || (day % 7 === 2 && bossSlots(week, openedAt, pace, [12]).length)) return [];
  // Đổi con theo giờ và theo ngày, để hôm sau cùng giờ gặp con khác.
  // Mỗi giờ hai lượt: một con ở vòng ngoài và một con ở vành sâu.
  return hours.flatMap((hour, i): BossSlot[] => [ROAM.bosses, ROAM.inner].map((list, deep) => (
    { boss: list[(day + i) % list.length]!, week, key: `dao:${day}:${hour}${deep ? ":sau" : ""}`, at: slotAt(day, hour, pace), mini: true }
  )));
}
/** Các lượt sắp mở của cả trùm thứ Bảy lẫn trùm dạo. */
export function nextBosses(now: number, openedAt: number, pace: number, { gio, gio_dao }: Pick<BossSetting, "gio" | "gio_dao">, count = 3): BossSlot[] {
  const today = gameDay(now, pace);
  const roam = Array.from({ length: count + 2 }, (_, i) => roamSlots(today + i, openedAt, pace, gio_dao)).flat().filter((s) => s.at > now);
  return [...bossForecast(now, openedAt, pace, gio, count), ...roam].sort((a, b) => a.at - b.at).slice(0, count);
}
/** Các lượt sắp mở, theo thứ tự thời gian. */
export function bossForecast(now: number, openedAt: number, pace: number, hours: readonly number[], count = 3): BossSlot[] {
  const first = Math.max(1, serverWeek(now, openedAt, pace));
  return Array.from({ length: SEASON_WEEKS + 1 }, (_, i) => bossSlots(first + i, openedAt, pace, hours)).flat().filter((s) => s.at > now).slice(0, count);
}

// ------------------------------------------------------------------ Trận đánh

export type Tide = "dang" | "xoay" | "dung";
/** Phần của trận thay đổi theo từng nhịp. Mốc giờ tính bằng mili giây thật, máu tính bằng số phút đánh của người có sức trung bình. */
export interface BossFight {
  boss: Boss;
  /** Số người dự kiến tham gia. */
  crew: number;
  hp: number[]; max: number[];
  /** Lần cuối mỗi mặt bị đánh. */
  hits: number[];
  downAt: (number | null)[];
  water: number;
  /** Lúc nước bắt đầu xoáy, và lúc nước bắt đầu đứng. */
  swirlAt: number | null; stillAt: number | null;
  /** Số phút đã nghe kể. */
  heard: number;
}
/** Quân của một người ở một mặt. rate: sức đánh so với mức trung bình của máy chủ. rest: đang ngừng tay để nghe. */
export interface BossSquad { face: number; rate: number; rest: boolean; online: boolean }

/** Sức trung bình của máy chủ, dùng làm mốc cho máu trùm. Người quá mạnh chỉ tính bằng BOSS_RULE.player lần người đứng giữa, để vài người không kéo trùm lên quá sức cả máy chủ. */
export function averageStrength(strengths: readonly number[]): number {
  const list = strengths.filter((n) => n > 0).sort((a, b) => a - b);
  if (!list.length) return 1;
  const most = list[Math.floor(list.length / 2)]! * BOSS_RULE.player;
  return Math.max(1, sum(list.map((n) => Math.min(n, most))) / list.length);
}
export function newBossFight(boss: Boss, crew: number, scale: number): BossFight {
  const hp = Math.max(1, crew) * BOSS[boss].hp * scale;
  const { leg, legs } = BOSS_RULE;
  const max = boss === "song_tuong_bun" ? [hp / 2, hp / 2] : boss === "cua_ganh_cho" ? [...Array.from({ length: legs }, () => hp * leg), hp * (1 - leg * legs)] : [hp];
  return { boss, crew: Math.max(1, crew), hp: [...max], max, hits: BOSS[boss].faces.map(() => 0), downAt: max.map(() => null), water: 0, swirlAt: null, stillAt: null, heard: 0 };
}
const sum = (list: readonly number[]) => list.reduce((a, b) => a + b, 0);
export const bossLeft = ({ hp, max }: Pick<BossFight, "hp" | "max">): number => sum(hp) / sum(max);
export const bossDown = (f: BossFight): boolean => f.hp.every((n) => n <= 0);
/** Tượng: phải đánh cùng lúc mấy mặt. Vùng ít người thì cần ít mặt hơn. */
export const facesNeeded = ({ boss, crew }: Pick<BossFight, "boss" | "crew">): number => Math.min(BOSS[boss].faces.length, Math.max(1, crew));
const minutes = (n: number, pace: number) => (n * 60_000) / pace;
export const facesHit = (f: BossFight, now: number, pace: number): boolean[] => f.hits.map((at) => at > 0 && now - at <= minutes(BOSS_RULE.face, pace));
export const armorBroken = (f: BossFight, now: number, pace: number): boolean => facesHit(f, now, pace).filter(Boolean).length >= facesNeeded(f);
export const legsLeft = ({ boss, hp }: Pick<BossFight, "boss" | "hp">): number => (boss === "cua_ganh_cho" ? hp.slice(0, BOSS_RULE.legs).filter((n) => n > 0).length : 0);
/** Ba pha theo phần máu còn lại. */
export const tideOf = (f: BossFight): Tide => (f.stillAt !== null ? "dung" : f.swirlAt !== null ? "xoay" : "dang");
/** Mặt đang hở trong pha nước xoáy, đổi lần lượt mỗi phút. */
export const openFace = (f: Pick<BossFight, "swirlAt" | "boss">, now: number, pace: number): number => Math.floor(Math.max(0, now - (f.swirlAt ?? now)) / minutes(BOSS_RULE.turn, pace)) % BOSS[f.boss].faces.length;
/** Nước đứng mà chờ quá lâu không ai chịu ngừng tay thì nó thôi kể. */
export const stillWaiting = (f: BossFight, now: number, pace: number): boolean => f.stillAt !== null && now - f.stillAt < minutes(BOSS_RULE.wait, pace);

/** Trừ vào chỗ còn máu đầu tiên, dư thì sang chỗ kế tiếp. */
function wear(f: BossFight, damage: number): void {
  for (let i = 0; i < f.hp.length && damage > 0; i++) {
    const cut = Math.min(f.hp[i]!, damage);
    f.hp[i]! -= cut;
    damage -= cut;
  }
}

/** Một nhịp đánh dài dt phút. Đổi thẳng vào f. Trả về true khi trùm vừa thua. */
export function bossBeat(f: BossFight, squads: readonly BossSquad[], now: number, dt: number, pace: number): boolean {
  const { armor, apart, rise, flood, floods, wrong, listen, quiet, deaf } = BOSS_RULE;
  const force = (list: readonly BossSquad[]) => sum(list.map((s) => s.rate)) * dt;
  const active = squads.filter((s) => !s.rest);
  switch (f.boss) {
    case "tuong_canh_nut": {
      for (const { face } of active) f.hits[face] = now;
      wear(f, force(active) * (armorBroken(f, now, pace) ? 1 : armor));
      break;
    }
    case "song_tuong_bun": {
      f.hp.forEach((hp, i) => {
        if (hp <= 0) return;
        f.hp[i] = Math.max(0, hp - force(active.filter((s) => s.face === i)));
        if (f.hp[i] === 0) f.downAt[i] = now;
      });
      if (bossDown(f)) break;
      f.downAt.forEach((at, i) => {
        if (at === null || now - at <= minutes(apart, pace)) return;
        f.downAt[i] = null;
        f.hp[i] = f.max[i]! * rise;
      });
      break;
    }
    case "nguoi_giu_day": {
      const [max] = f.max as [number];
      const tide = tideOf(f);
      if (tide === "dang") {
        f.water = Math.min(1, f.water + dt / floods);
        f.hp[0] = Math.max((max * 2) / 3, f.hp[0]! - force(active) * (1 - flood * f.water));
        if (f.hp[0] <= (max * 2) / 3) f.swirlAt = now;
      } else if (tide === "xoay") {
        const open = openFace(f, now, pace);
        f.hp[0] = Math.max(max / 3, f.hp[0]! - force(active.filter((s) => s.face === open)) - force(active.filter((s) => s.face !== open)) * wrong);
        if (f.hp[0] <= max / 3) f.stillAt = now;
      } else if (stillWaiting(f, now, pace)) {
        const here = squads.filter((s) => s.online);
        const calm = here.length > 0 && here.filter((s) => s.rest).length >= here.length * quiet;
        if (calm) f.heard = Math.min(listen, f.heard + dt);
        else wear(f, force(active) * deaf);
        if (f.heard >= listen - 1e-9) f.hp[0] = 0;
      } else wear(f, force(squads));
      break;
    }
    default: wear(f, force(active));
  }
  return bossDown(f);
}
/** Một chuyến tiếp tế vừa tới. Không bao giờ tự hạ gục trùm, để đòn cuối luôn là của người đang đánh. */
export function bossSupplied(f: BossFight): void {
  if (f.boss === "nguoi_giu_day") {
    if (tideOf(f) === "dang") f.water = Math.max(0, f.water - BOSS_RULE.dike / f.crew);
    if (tideOf(f) !== "dang") return;
  }
  const i = f.boss === "song_tuong_bun" ? (f.hp[0]! >= f.hp[1]! ? 0 : 1) : f.hp.findIndex((n) => n > 0);
  if (i < 0) return;
  const least = f.boss === "nguoi_giu_day" ? (f.max[0]! * 2) / 3 : f.max[i]! * 0.01;
  f.hp[i] = Math.max(Math.min(f.hp[i]!, least), f.hp[i]! - BOSS_RULE.tripHits);
}
export const heardAll = (f: BossFight): boolean => f.heard >= BOSS_RULE.listen - 1e-9;

/** Giá một chuyến tiếp tế, theo cỡ trại. */
export const bossTripCost = (camp: CampState): Partial<Bag> => tripsToBag(camp, BOSS_RULE.tripCost.trips, BOSS_RULE.tripCost.share);

export interface BossPart { minutes: number; trips: number }
/** Phần quân bị thương sau khi đánh trùm chừng này mili giây. Máy chủ tính lúc rút quân, bản đồ dùng để nảy số trong lúc đánh. */
export const bossHurt = (fought: number, pace: number): number => Math.min(BOSS_RULE.hurtMost, (BOSS_RULE.hurt * Math.max(0, fought) * pace) / 60_000);
/** Đủ điều kiện nhận thưởng. Hạ được trùm thì ai góp sức cũng có phần, dù trận xong nhanh tới đâu. */
export const bossEarned = ({ minutes: fought, trips }: BossPart, won: boolean): boolean => (won ? fought > 0 || trips > 0 : fought >= BOSS_RULE.fight - 1e-6 || trips >= BOSS_RULE.trips);

// ------------------------------------------------------------------ Gửi cho người chơi

export interface BossView {
  id: string; boss: Boss; faction: Faction | null;
  /** Quản trị viên gọi thử. */
  trial: boolean;
  /** Trùm dạo hằng ngày. */
  mini: boolean;
  openAt: number; endAt: number;
  /** Chỗ đứng của trùm. Song Tướng Bùn có hai chỗ. */
  spots: Point[];
  /** Đang bay hoặc bò sang chỗ khác, và lúc nào đi tiếp. */
  move: March | null; movesAt: number | null;
  /** Phần máu còn lại của từng con hoặc từng chân, và của cả trận. */
  hp: number[]; left: number;
  crew: number; fighters: number;
  /** Tượng: mặt nào đang bị đánh, và cần mấy mặt. */
  faces?: { hit: boolean[]; need: number };
  /** Song tướng: tướng nào đang ngã, và lúc nào đứng dậy. */
  riseAt?: (number | null)[];
  tide?: { phase: Tide; water: number; open: number; turnsAt: number; heard: number; waits: boolean; until: number };
  lootUntil: number | null;
  me: BossPart & { tripAt: number | null; rest: boolean; grabs: number; /** Đã nhận thưởng của trùm này trong tuần. */ paid: boolean };
}
export interface BossesView { on: boolean; list: BossView[]; next: { boss: Boss; at: number; mini?: true }[]; points: Record<Faction, number>; /** Tỉ lệ rớt trang bị đang dùng, để người chơi xem được. */ odds: GearOdds }
export const noBosses = (): BossesView => ({ on: false, list: [], next: [], points: Object.fromEntries(FACTIONS.map((f) => [f, 0])) as Record<Faction, number>, odds: ODDS });
