import { z } from "zod";

/** Tỷ lệ tài nguyên quản trị viên cho phép, 1 là đúng số trong balance.ts. */
export const SUPPLY_RANGE = [0.1, 3] as const;
const RULE = `Mỗi tỷ lệ phải từ ${SUPPLY_RANGE[0] * 100}% đến ${SUPPLY_RANGE[1] * 100}%.`;
/** Đi đường được nới rộng hơn, để còn quay lại được tốc độ nhanh cũ (600%). */
export const WALK_RANGE = [0.1, 10] as const;
const WALK_RULE = `Tốc độ đi đường phải từ ${WALK_RANGE[0] * 100}% đến ${WALK_RANGE[1] * 100}%.`;
const share = z.number(RULE).min(SUPPLY_RANGE[0], RULE).max(SUPPLY_RANGE[1], RULE);
/**
 * san_xuat: nhà và dân tự làm ra mỗi giờ, theo từng loại. khai_thac: sức chở mỗi chuyến đi mỏ, cả vật liệu.
 * thuong: phần thưởng đánh thú, trùm, việc hôm nay và phần chia của chương. khoi_dau: tài nguyên người mới được phát.
 * di_duong: tốc độ mọi đội, trinh sát và xe hàng trên bản đồ, đi cùng chỗ vì cũng là một nút chỉnh nhịp game.
 * giuong_trai: số giường mỗi doanh trại ngoài cộng thêm. chua_trai: tốc độ quân nghỉ trong doanh trại lành lại.
 * tam_cuu: tầm quanh trại và doanh trại mà người gục còn được cứu.
 * met_di: thể lực mất khi hành quân. hoi_suc: thể lực hồi lại khi đứng yên và khi nghỉ trong doanh trại.
 */
export const Supply = z.object({ san_xuat: z.object({ luong: share, go: share, da: share, quang: share }), khai_thac: share, thuong: share, khoi_dau: share, di_duong: z.number(WALK_RULE).min(WALK_RANGE[0], WALK_RULE).max(WALK_RANGE[1], WALK_RULE), giuong_trai: share.default(1), chua_trai: share.default(1), met_di: share.default(1), hoi_suc: share.default(1), tam_cuu: share.default(1) });
export type Supply = z.infer<typeof Supply>;
export const DEFAULT_SUPPLY: Supply = { san_xuat: { luong: 1, go: 1, da: 1, quang: 1 }, khai_thac: 1, thuong: 1, khoi_dau: 1, di_duong: 1, giuong_trai: 1, chua_trai: 1, met_di: 1, hoi_suc: 1, tam_cuu: 1 };

let live = DEFAULT_SUPPLY;
/** Tỷ lệ đang dùng. Máy chủ giữ bản gốc, client nhận bản sao khi vào game và mỗi khi đổi. */
export const supply = (): Supply => live;
export function applySupply(next: Supply): void { live = next; }
