/** Sức máy chủ: đo gì, và khi nào nên nâng máy. Trang quản trị, máy chủ và lệnh tra cứu dùng chung. */

/** Các phần được đo, mỗi phần từ 0 đến 1. busy: phần thời gian thế giới này bận tính, vì mỗi thế giới chỉ dùng được một nhân CPU. */
export const LOADS = ["cpu", "busy", "ram", "disk"] as const;
export type LoadKind = (typeof LOADS)[number];
export type Load = Record<LoadKind, number>;
export interface LoadPoint extends Load { at: number; online: number }

export const LOAD_NAME: Record<LoadKind, string> = { cpu: "CPU cả máy", busy: "Nhân CPU chạy game", ram: "RAM", disk: "Ổ đĩa" };

/** Mức nào thì nên lo. Chỉ tính khi kéo dài ít nhất chừng này khoảng 5 phút, vì tăng vọt một lúc rồi thôi là bình thường. */
export const LOAD_LIMIT = { soon: 0.7, now: 0.9, slots: 6 } as const;

/** level 3: nâng ngay. level 2: nên chuẩn bị. minutes: ở trên mức đó tổng cộng bao lâu. */
export interface Upgrade { kind: LoadKind; level: 2 | 3; top: number; minutes: number; /** Lúc cao nhất và số người trực tuyến khi đó. */ at: number; online: number }

/** Những phần cần nâng, từ các khoảng 5 phút gần đây. */
export function upgradesOf(points: readonly LoadPoint[]): Upgrade[] {
  return LOADS.flatMap((kind): Upgrade[] => {
    // Ổ đĩa chỉ đầy lên chứ không lúc cao lúc thấp, nên chỉ nhìn lần đo cuối.
    const seen = kind === "disk" ? points.slice(-1) : points;
    const least = kind === "disk" ? 1 : LOAD_LIMIT.slots;
    const over = (limit: number) => seen.filter((p) => p[kind] >= limit).length;
    const [hot, warm] = [over(LOAD_LIMIT.now), over(LOAD_LIMIT.soon)];
    if (warm < least) return [];
    const top = seen.reduce((a, b) => (b[kind] > a[kind] ? b : a));
    const level = hot >= least ? 3 : 2;
    return [{ kind, level, top: top[kind], minutes: (level === 3 ? hot : warm) * 5, at: top.at, online: top.online }];
  }).sort((a, b) => b.level - a.level);
}

/** Máy đang chạy có gì. ram và disk tính bằng byte. */
export interface Machine { cores: number; ram: number; disk: number }
/** Một ngày: mức cao nhất của từng thứ, lúc đông người nhất, trung bình số người trực tuyến, và số người có chơi trong ngày. */
export interface LoadDay { day: string; top: Omit<LoadPoint, "at"> | null; busiestAt: number | null; average: number; players: number }
export interface LoadStats {
  now: Load & { online: number }; machine: Machine;
  /** Khoảng thời gian của biểu đồ. Hai điểm cách nhau quá step là lúc giữa máy chủ tắt. */
  from: number; to: number; step: number; points: LoadPoint[];
  /** Đông nhất từ trước tới nay, và số người đúng giờ này hôm qua. Trống là chưa ghi. */
  record: { at: number; online: number } | null; yesterday: number | null;
  /** Hôm nay đứng đầu. */
  days: LoadDay[]; upgrades: Upgrade[];
}
