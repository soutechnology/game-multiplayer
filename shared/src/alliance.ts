import { LOG_KEEP_DAYS } from "./constants.ts";
import { SITES, type Bag, type Troop } from "./balance.ts";
import type { Faction } from "./constants.ts";
import type { Setting } from "./war.ts";

/** Mọi con số của liên minh và chat. Tất cả là ước đoán, chờ chơi thử để chỉnh. */
export const ALLIANCE = {
  maxMembers: 80,
  create: { marks: 4, cost: { luong: 2_000, go: 2_000 } as Partial<Bag> },
  /** Góp kho không giới hạn, tùy lòng người góp. Giới hạn viện trợ nằm ở cấu hình vien_tro trong war.ts. */
  aidSpeed: 2,
  keepLog: 50,
  /** Đồng minh: mỗi liên minh có tối đa chừng này đồng minh, không tính mình, và số giờ phải báo trước khi rời khối. */
  pact: { max: 5, noticeHours: 24 },
} as const;

export const FLAG = {
  /** Bán kính vùng đất quanh mỗi cột, tính bằng ô. */
  radius: 10,
  /** Hai cột cùng liên minh cách nhau không quá mức này thì đất nối liền. */
  link: 20,
  /** Không cắm được trong vòng đất quanh cột của liên minh khác. Xa hơn thì cắm được, chỗ đất chồng nhau thuộc về cột cắm trước. */
  foreignGap: 11,
  /** Số đạo quân đứng được trong một thành cờ, thêm mỗi cấp liên minh, và phần sức thủ được cộng khi đánh từ trong thành. */
  garrison: 6, garrisonPerCap: 2, guard: 0.2,
  ownGap: 6, campGap: 4,
  baseCount: 10,
  /** Giá cột thứ n (không tính cột đầu tiên, miễn phí) bằng n lần số này. */
  cost: { go: 2_000, da: 750 } as Partial<Bag>,
  buildSeconds: 900, burnSeconds: 3_600, ruinHours: 24,
} as const;

export const RELOCATE = { freeDays: 7, gapHours: 24, trips: 2, campGap: 5 } as const;
/**
 * Lệnh Dời Trại: dùng một cái thì dời tới chỗ tự chọn, không cần đất liên minh, không phải chờ và không mất lượt miễn phí.
 * Chỉ cày mới có: trại mới được `start` cái, chế bằng `trips` chuyến tài nguyên, hoặc nhận `boss` cái khi đủ điều kiện thưởng đánh trùm.
 */
export const MOVE_ORDER = { name: "Lệnh Dời Trại", start: 1, trips: 5, boss: 1 } as const;

export const ALLY_LINES = ["cap", "khai_thac", "nghien_cuu", "luyen_binh", "cam_co"] as const;
export type AllyLine = (typeof ALLY_LINES)[number];
export const ALLY_LINE: Record<AllyLine, { name: string; step: number; use: string }> = {
  cap: { name: "Cấp liên minh", step: 4, use: "Cắm được thêm cờ, mỗi thành cờ chứa thêm quân" },
  khai_thac: { name: "Gùi chung", step: 0.02, use: "Thu thập trong đất liên minh nhanh hơn" },
  nghien_cuu: { name: "Kể chuyện chung", step: 0.02, use: "Học nhanh hơn khi trại nằm trong đất liên minh" },
  luyen_binh: { name: "Tập chung", step: 0.02, use: "Luyện lính nhanh hơn khi trại nằm trong đất liên minh" },
  cam_co: { name: "Nối cờ", step: 2, use: "Cắm được thêm cột cờ" },
};
export const ALLY_MAX_LEVEL = 10;
export type AllyLevels = Record<AllyLine, number>;
export const allyPrice = (level: number): { cost: Partial<Bag>; seconds: number } => ({
  cost: { luong: 20_000 * level, go: 20_000 * level, da: 8_000 * level }, seconds: 3_600 * level,
});
/** Số cờ chỉ tăng theo cấp: liên minh cấp 1 đã có đủ số cờ như trước, không ai bị hụt. */
export const maxFlags = (levels: AllyLevels) => FLAG.baseCount + levels.cap * ALLY_LINE.cap.step + levels.cam_co * ALLY_LINE.cam_co.step;
export const allyLevel = (levels: AllyLevels) => 1 + levels.cap;
export const garrisonMax = (levels: AllyLevels) => FLAG.garrison + levels.cap * FLAG.garrisonPerCap;
export const noLevels = (): AllyLevels => ({ cap: 0, khai_thac: 0, nghien_cuu: 0, luyen_binh: 0, cam_co: 0 });

/**
 * Màu địa bàn của một liên minh, dạng 0xRRGGBB, bốc ngẫu nhiên. Bốc nhiều lần rồi lấy màu khác xa các màu đang dùng nhất.
 * Độ đậm và độ sáng giữ trong khoảng nhìn rõ trên bản đồ, chữ trắng đặt lên vẫn đọc được.
 */
export function randomColor(taken: Iterable<number>, random: () => number = Math.random): number {
  const used = [...taken].map(rgb);
  let best = 0, far = -1;
  for (let i = 0; i < 24; i++) {
    const color = hsl(random() * 360, 0.55 + random() * 0.4, 0.38 + random() * 0.22);
    const [r, g, b] = rgb(color);
    const gap = Math.min(...used.map(([x, y, z]) => Math.hypot(r - x, g - y, b - z)));
    if (gap > far) [best, far] = [color, gap];
  }
  return best;
}
const rgb = (c: number) => [c >> 16, (c >> 8) & 255, c & 255] as const;
function hsl(h: number, s: number, l: number): number {
  const part = (n: number) => {
    const k = (n + h / 30) % 12;
    return Math.round(255 * (l - s * Math.min(l, 1 - l) * Math.max(-1, Math.min(k - 3, 9 - k, 1))));
  };
  return (part(0) << 16) | (part(8) << 8) | part(4);
}
export const cssColor = (color: number) => `#${color.toString(16).padStart(6, "0")}`;

/** Vành ngoài là vùng an toàn. Mọi chỗ bên trong là vùng chiến tranh. */
export const isWarLand = (x: number, y: number) => Math.hypot(x, y) < SITES.homeRadius;

/** Năm bậc từ Minh chủ xuống Thành viên. "thanh_vien" là bậc đầu tiên, giữ tên cũ để dữ liệu đang có không phải đổi. */
export const ALLY_RANKS = ["chu", "pho", "r3", "r2", "thanh_vien"] as const;
export type AllyRank = (typeof ALLY_RANKS)[number];
export const RANK_NAME: Record<AllyRank, string> = { chu: "Minh chủ", pho: "Phó minh chủ", r3: "Trưởng lão", r2: "Trụ cột", thanh_vien: "Thành viên" };
export const RANK_LEVEL: Record<AllyRank, number> = { chu: 5, pho: 4, r3: 3, r2: 2, thanh_vien: 1 };
export const RANK_USE: Record<AllyRank, string> = {
  chu: "Toàn quyền: nghiên cứu, phong bậc, giao quyền minh chủ",
  pho: "Cắm và tháo cờ, tuyên chiến, sửa hồ sơ và thông báo, đổi chức danh cho ba bậc dưới mình",
  r3: "Duyệt người xin vào",
  r2: "Bậc ghi nhận người góp sức đều",
  thanh_vien: "Người mới vào",
};
/** Phó và chủ: được quyết việc của cả liên minh. */
export const isOfficer = (rank: AllyRank) => RANK_LEVEL[rank] >= RANK_LEVEL.pho;
/** Từ Trưởng lão được nhận người. */
export const canRecruit = (rank: AllyRank) => RANK_LEVEL[rank] >= RANK_LEVEL.r3;
/** Ai phong được cho ai: chủ phong mọi bậc, phó chỉ đổi qua lại giữa ba bậc thấp nhất. Không ai tự phong mình. */
export const canPromote = (by: AllyRank, from: AllyRank, to: AllyRank) =>
  by === "chu" ? from !== "chu" : by === "pho" && RANK_LEVEL[from] < RANK_LEVEL.pho && RANK_LEVEL[to] < RANK_LEVEL.pho;
/** Chỉ mời được người bậc thấp hơn mình, và phải từ phó trở lên. */
export const canKick = (by: AllyRank, target: AllyRank) => isOfficer(by) && RANK_LEVEL[target] < RANK_LEVEL[by];

/** Huy hiệu là một số: hình khiên nhân với dấu hiệu ở giữa. */
export const EMBLEM = { shapes: 4, signs: 8 } as const;
export const EMBLEM_COUNT = EMBLEM.shapes * EMBLEM.signs;

export const PROFILE = { name: [3, 24], tag: [2, 4], intro: 120, notice: 300, maxMinMarks: 100 } as const;
export const LABEL_PATTERN = /^[\p{L}\p{M}\p{N}_ ]+$/u;
/** Vì sao một tên hay ký hiệu chưa dùng được. null là được. Máy khách báo đúng câu này trước khi gửi. */
export function labelProblem(text: string, what: string, [min, max]: readonly [number, number]): string | null {
  const clean = text.trim();
  if (!clean) return `Hãy nhập ${what}.`;
  if (!LABEL_PATTERN.test(clean)) return `${what[0]!.toUpperCase()}${what.slice(1)} chỉ được gồm chữ, số, dấu cách và dấu gạch dưới.`;
  if (clean.length < min) return `${what[0]!.toUpperCase()}${what.slice(1)} cần ít nhất ${min} ký tự.`;
  if (clean.length > max) return `${what[0]!.toUpperCase()}${what.slice(1)} dài tối đa ${max} ký tự, đang có ${clean.length}.`;
  return null;
}

export interface FlagPoint { x: number; y: number; anchor: boolean; readyAt: number }

/** Những cột đang giữ được đất: đã dựng xong và nối được về một cột gốc. Mất một cột thì phần phía sau nó cũng tắt. */
export function liveFlags<T extends FlagPoint>(flags: readonly T[], now: number): T[] {
  const ready = flags.filter((f) => f.readyAt <= now);
  const live = new Set(ready.filter((f) => f.anchor));
  for (const from of live) {
    for (const to of ready) if (!live.has(to) && Math.hypot(from.x - to.x, from.y - to.y) <= FLAG.link) live.add(to);
  }
  return [...live];
}
/** Ô này thuộc cột nào: trong các cột đang giữ đất phủ lên nó, cột cắm trước thắng. */
export function claimAt<T extends { x: number; y: number; since: number; id: string }>(live: Iterable<T>, x: number, y: number): T | undefined {
  let best: T | undefined;
  for (const f of live) {
    if (Math.hypot(f.x - x, f.y - y) <= FLAG.radius && (!best || f.since < best.since || (f.since === best.since && f.id < best.id))) best = f;
  }
  return best;
}
export const inLand = (live: readonly FlagPoint[], x: number, y: number) =>
  live.some((f) => Math.hypot(f.x - x, f.y - y) <= FLAG.radius);

export interface AllyBrief { id: string; name: string; tag: string; color: number; faction: Faction; emblem: number }

export interface FlagView {
  id: string; x: number; y: number;
  ally: AllyBrief;
  /** cut: còn cột nhưng đứt liên lạc với cột gốc, nên không giữ được đất. */
  state: "building" | "live" | "cut" | "burning";
  /** Lúc dựng xong hoặc lúc cháy hết. */
  until: number | null;
  /** Cột đầu tiên của liên minh. */
  first: boolean;
  /** Lúc cột dựng xong. Đất chồng nhau thuộc về cột nhỏ số này hơn. */
  since: number;
  /** Số đạo quân đang đứng trong thành và sức chứa. */
  garrison: number; room: number;
  /** Cả liên minh đang giữ bao nhiêu ô. */
  tiles: number;
}

export type AllyNews = { id: string; at: number } & (
  | { kind: "alarm"; target: "co" | "quan" | "trai" | "doanh_trai"; victim: string; attacker: string; soldiers: number; /** Số quân chỉ là ước chừng. */ about?: true; /** Những loại quân địch mang theo, khi có người gác đêm. */ troops?: Troop[]; x?: number; y?: number; arriveAt: number }
  | { kind: "burning"; attacker: string; x?: number; y?: number; until: number }
  | { kind: "lost" | "taken"; other: string; x?: number; y?: number }
  | { kind: "saved"; x?: number; y?: number }
  | { kind: "text"; text: string; x?: number; y?: number }
);

export interface AllyMember {
  id: string; name: string; rank: AllyRank; marks: number; online: boolean; inLand: boolean;
  power: number;
  /** Lần cuối có mặt trong game. */
  seenAt: number;
  /** Cống hiến: điểm tài nguyên đã góp kho và số việc đã giúp, tổng từ lúc vào và riêng tuần này. */
  given: number; helped: number; weekGiven: number; weekHelped: number;
}

/** Đồng minh của liên minh mình. */
export interface AllyPact {
  /** Các liên minh khác trong khối, leaveAt: lúc họ rời khối nếu đã báo. */
  allies: (AllyBrief & { leaveAt: number | null })[];
  /** Lúc liên minh mình rời khối, null là chưa báo rời. */
  leaveAt: number | null;
  /** Lời mời đang chờ mình trả lời. */
  offers: AllyBrief[];
  /** Những liên minh mình đã mời mà chưa trả lời. */
  sent: AllyBrief[];
  /** Những liên minh còn mời được. */
  others: AllyBrief[];
}

/** Toàn bộ chuyện trong liên minh, chỉ gửi cho thành viên. */
export interface AllyState extends AllyBrief {
  open: boolean;
  intro: string;
  notice: string;
  /** Bậc Trại tối thiểu để vào. 0 là không đòi. */
  minMarks: number;
  /** Lực chiến của liên minh, tính như bảng xếp hạng. */
  power: number;
  rank: AllyRank;
  treasury: Bag;
  levels: AllyLevels;
  study: { line: AllyLine; startAt: number; endAt: number } | null;
  members: AllyMember[];
  requests: { id: string; name: string; marks: number }[];
  /** Số điểm còn được nhận trong hôm nay. */
  aidLeft: number;
  aidRules: Setting<"vien_tro">;
  /** Giờ xong của từng việc đồng minh mình còn giúp được. Việc nào tới giờ thì máy người chơi tự bỏ, khỏi chờ máy chủ báo. */
  helpEnds: number[];
  /** Viện trợ đang trên đường tới mình. */
  incoming: { id: string; from: string; bag: Partial<Bag>; arriveAt: number }[];
  flagCount: number;
  /** Số ô đất liên minh đang giữ, và phần liên minh được hưởng khi thành viên khai thác trên đó. */
  tiles: number; share: number;
  /** Toạ độ trại của mọi thành viên, kể cả trại ở chỗ mình chưa mở mây. */
  camps: Record<string, { x: number; y: number }>;
  ruins: { x: number; y: number; until: number }[];
  news: AllyNews[];
  pact: AllyPact;
}

export interface AllyListing extends AllyBrief { members: number; open: boolean; asked: boolean; leader: string; power: number; intro: string; minMarks: number }

// ------------------------------------------------------------------ Chat

export const CHAT = { maxLength: 200, reportsPerDay: 30, history: 50, perMinute: 12, gapMs: 1_000, worldMarks: 2, keepDays: LOG_KEEP_DAYS, maxGroups: 10, groupSize: 50, noticeLength: 500, noticeHistory: 5 } as const;

/** "the_gioi", "lien_minh" hoặc mã của một nhóm. */
export type Channel = string;
/** system: thông báo của ban quản trị, không có người gửi nên from rỗng và faction null. */
export interface ChatLine { id: string; seq: number; channel: Channel; from: string; name: string; tag: string | null; faction: Faction | null; at: number; text: string; system?: true }
/** Tên người gửi của thông báo hệ thống. */
export const SYSTEM_NAME = "Hệ thống";
export interface ChatGroup { id: string; name: string; owner: string; members: { id: string; name: string }[] }

/** Số việc còn giúp được tại lúc này. */
export const toHelp = (ally: Pick<AllyState, "helpEnds">, now: number): number => ally.helpEnds.filter((end) => end > now).length;
