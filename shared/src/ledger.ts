import { BRANCH, BUILDING, GENERAL, GOODS, GOOD_NAME, RESOURCES, goodPoints, type Building, type General, type Good } from "./balance.ts";
import { type CampState, type Troops } from "./camp.ts";
import { GEAR, GRADE_NAME, type GearKind, type Grade } from "./gear.ts";
import { CRAFT, type Craft } from "./craft.ts";
import type { Command } from "./protocol.ts";

/**
 * Sổ của cải: mỗi lần tài nguyên, lính, tướng của một người thay đổi thì có một dòng ghi rõ ai, lúc nào, vì việc gì, tăng giảm bao nhiêu và còn lại bao nhiêu.
 * Ai đọc sổ cũng chỉ cần các tên ở tệp này, không cần đọc mã game.
 */

// ------------------------------------------------------------------ Món

/** Tên một món trong sổ: tài nguyên và vật liệu dùng thẳng tên của chúng, món khác có tên nhóm đứng trước, ví dụ "linh:giao:2". */
export type Item = Good | "ngoc" | "phut" | "lua" | "cap_linh" | `linh:${string}` | `tuong:${string}` | `ky_nang:${string}` | `manh:${string}` | `nha:${string}` | `nghe:${string}` | `trang_bi:${string}` | "manh_trang_bi" | "lenh_doi";
/** Số đang có của từng món. Món bằng 0 thì bỏ trống. */
export type Holdings = Partial<Record<Item, number>>;

export const ITEM_GROUPS = { cua_cai: "Tài nguyên", linh: "Lính", tuong: "Tướng", trai: "Nhà và nghề" } as const;
export type ItemGroup = keyof typeof ITEM_GROUPS;
export function groupOf(item: string): ItemGroup {
  const head = item.split(":")[0]!;
  if (head === "linh") return "linh";
  if (head === "tuong" || head === "ky_nang" || head === "manh" || head === "trang_bi" || head === "manh_trang_bi") return "tuong";
  return head === "nha" || head === "nghe" || head === "cap_linh" ? "trai" : "cua_cai";
}

const SHARD_NAME: Record<string, string> = { su_thi: "Mảnh sử thi", huyen_thoai: "Mảnh huyền thoại" };
export function itemName(item: string): string {
  const [head, id = "", tier] = item.split(":") as [string, string?, string?];
  switch (head) {
    case "linh": return `${BRANCH[id as keyof typeof BRANCH]?.name ?? id} bậc ${tier}`;
    case "tuong": return `Cấp của ${GENERAL[id as General]?.name ?? id}`;
    case "ky_nang": return `Kỹ năng của ${GENERAL[id as General]?.name ?? id}`;
    case "manh": return SHARD_NAME[id] ?? id;
    case "nha": return `Cỡ ${BUILDING[id as Building]?.name ?? id}`;
    case "nghe": return `Cấp nghề ${CRAFT[id as Craft]?.name ?? id}`;
    case "trang_bi": return `${GEAR[id as GearKind]?.name ?? "Món tự chọn"} ${GRADE_NAME[tier as Grade] ?? tier}`;
    case "manh_trang_bi": return "Mảnh trang bị";
    case "cap_linh": return "Bậc lính đã học";
    case "ngoc": return "Ngọc Triều";
    case "phut": return "Phút rút ngắn";
    case "lua": return "Lửa Thiêng";
    case "lenh_doi": return "Lệnh Dời Trại";
    default: return GOOD_NAME[item as Good] ?? item;
  }
}

/** Đếm mọi thứ một người đang có, gồm cả lính đang ở ngoài, đang chữa, đang học và đang ốm. */
export function holdings(camp: CampState, armies: Iterable<{ troops: Troops; wounded: Troops; cargo?: { troops: Troops; wounded: Troops } | undefined }>): Holdings {
  const all: Record<string, number> = {};
  const put = (item: Item, n: number) => { if (n) all[item] = (all[item] ?? 0) + n; };
  const soldiers = (troops: Troops) => { for (const key in troops) put(`linh:${key}`, troops[key]!); };
  for (const good of RESOURCES) put(good, camp.resources[good]);
  for (const [good, n] of Object.entries(camp.lore.materials)) put(good as Good, n);
  put("ngoc", camp.gems);
  put("phut", camp.speedupMinutes);
  put("lenh_doi", camp.moveOrders);
  put("lua", camp.flames.held);
  put("cap_linh", camp.tier);
  soldiers(camp.troops);
  soldiers(camp.wounded);
  for (const job of camp.jobs) {
    if (job.kind === "heal") soldiers(job.troops);
    if (job.kind === "learn") soldiers(job.from);
  }
  for (const { troops } of camp.nature.sick) soldiers(troops);
  for (const { troops, wounded, cargo } of armies) {
    soldiers(troops);
    soldiers(wounded);
    if (cargo) { soldiers(cargo.troops); soldiers(cargo.wounded); }
  }
  for (const [id, own] of Object.entries(camp.leaders.owned)) {
    put(`tuong:${id}`, own.level);
    put(`ky_nang:${id}`, own.skills.reduce((n, s) => n + s, 0));
  }
  for (const [rarity, n] of Object.entries(camp.leaders.shards)) put(`manh:${rarity}`, n);
  const { bag, worn, choice, pieces } = camp.leaders.gear;
  for (const [key, n] of Object.entries(bag)) put(`trang_bi:${key}`, n);
  for (const set of Object.values(worn)) for (const [kind, grade] of Object.entries(set)) put(`trang_bi:${kind}:${grade}`, 1);
  for (const [grade, n] of Object.entries(choice)) put(`trang_bi:tu_chon:${grade}`, n);
  put("manh_trang_bi", pieces);
  for (const [building, { level }] of Object.entries(camp.buildings)) put(`nha:${building}`, level);
  for (const [craft, rank] of Object.entries(camp.craft.ranks)) put(`nghe:${craft}`, rank);
  return all as Holdings;
}

/** Món tự tăng giảm từng giây theo thời gian. Các món còn lại chỉ đổi khi có việc. */
export const isFlowing = (item: string): boolean => (GOODS as readonly string[]).includes(item);

/** Phần tăng giảm, làm tròn. Chỗ lệch dưới nửa đơn vị do số lẻ thì bỏ qua. */
export function changesOf(before: Holdings, after: Holdings, wanted: (item: string) => boolean = () => true): Holdings {
  const changes: Holdings = {};
  for (const item of new Set([...Object.keys(before), ...Object.keys(after)]) as Set<Item>) {
    if (!wanted(item)) continue;
    const by = Math.round((after[item] ?? 0) - (before[item] ?? 0));
    if (by) changes[item] = by;
  }
  return changes;
}

/** Số còn lại sau một dòng sổ, gộp theo nhóm để đối chiếu với dòng kế. */
export interface Left { luong: number; go: number; da: number; quang: number; ngoc: number; phut: number; linh: number; tuong: number }
export const LEFT_NAME: Record<keyof Left, string> = { luong: GOOD_NAME.luong, go: GOOD_NAME.go, da: GOOD_NAME.da, quang: GOOD_NAME.quang, ngoc: "Ngọc Triều", phut: "Phút rút ngắn", linh: "Tổng số lính", tuong: "Tổng cấp tướng" };
export function leftOf(all: Holdings): Left {
  const left: Left = { luong: 0, go: 0, da: 0, quang: 0, ngoc: 0, phut: 0, linh: 0, tuong: 0 };
  for (const [item, n] of Object.entries(all) as [Item, number][]) {
    const head = item.startsWith("linh:") ? "linh" : item.startsWith("tuong:") ? "tuong" : item;
    if (head in left) left[head as keyof Left] += n;
  }
  for (const key of Object.keys(left) as (keyof Left)[]) left[key] = Math.round(left[key]);
  return left;
}

/** Quy tài nguyên và vật liệu ra điểm, để so được nhiều loại với nhau. */
export function pointsOf(changes: Holdings): { up: number; down: number } {
  let [up, down] = [0, 0];
  for (const good of GOODS) {
    const points = (changes[good] ?? 0) * goodPoints(good);
    if (points > 0) up += points;
    else down -= points;
  }
  return { up, down };
}

// ------------------------------------------------------------------ Vì sao

/** Việc máy chủ tự làm, không phải lệnh người chơi vừa bấm. */
export type AutoWhy =
  | "tu_nhien" | "viec_xong" | "ve_trai" | "toi_noi" | "xong_viec_ngoai" | "danh_thu" | "danh_nguoi" | "trinh_sat" | "co_mat" | "giu_co" | "giu_rao" | "tin_bao" | "vao_tran"
  | "quang_cao" | "nhan_vien_tro" | "nhan_hang" | "giao_hang" | "tra_hang" | "tra_coc" | "den_coc" | "cuop_hang" | "cuop_trai" | "bi_cuop_hang" | "cong_nop" | "mat_trai" | "huy_trai" | "thuong_trum" | "trum_doi_cho" | "cong_ai" | "thuong_ai"
  | "tran_lien_minh" | "thien_tai" | "sau_thien_tai" | "tra_do_phong" | "dich_benh" | "qua" | "nuoc_dang" | "sunk";
export type Why = Command["t"] | AutoWhy;

/** Thứ được phép tăng nhờ việc này. Việc khác mà tăng là sổ có chuyện, vì không có nguồn nào hợp lệ. */
type Gain = "tai_nguyen" | "ngoc" | "phut" | "lua" | "linh" | "tuong" | "manh" | "nha" | "nghe" | "trang_bi" | "lenh_doi";
export interface WhyInfo {
  name: string;
  gains?: readonly Gain[];
  /** Của đi từ người này sang người kia. */
  passes?: true;
  /** Không giới hạn một lần được bao nhiêu, vì đó là hàng của chính họ hoặc quà của quản trị viên. */
  free?: true;
}
const HUNT = ["tai_nguyen", "ngoc", "phut", "tuong", "manh"] as const;
export const WHY: Partial<Record<Why, WhyInfo>> = {
  // Lệnh người chơi bấm
  build: { name: "Dựng nhà" }, upgrade: { name: "Nâng cấp nhà" }, finish: { name: "Bấm xong ngay" }, place: { name: "Dời nhà" },
  train: { name: "Luyện lính" }, learn: { name: "Cho lính học lên quân vùng" }, promote: { name: "Nâng bậc lính cũ" }, cancel: { name: "Hủy mẻ đang luyện", gains: ["tai_nguyen"], free: true },
  speedup: { name: "Dùng phút rút ngắn" }, dismiss: { name: "Cho lính về làm dân" }, heal: { name: "Chữa thương" }, study: { name: "Học bậc lính" }, research: { name: "Nghiên cứu ở Hang Bí Truyền" }, oathTrain: { name: "Luyện kỹ năng liên minh" },
  leaderUnlock: { name: "Chiêu mộ tướng", gains: ["tuong"] }, leaderSkill: { name: "Nâng kỹ năng tướng", gains: ["tuong"] }, leaderGround: { name: "Đổi đất quen của tướng" }, leaderPairs: { name: "Cài cặp tướng" },
  gearWear: { name: "Đổi trang bị cho tướng" }, gearPick: { name: "Chọn loại trang bị", gains: ["trang_bi"] }, gearBreak: { name: "Tách trang bị ra mảnh", gains: ["trang_bi"] }, gearTrade: { name: "Đổi mảnh lấy trang bị", gains: ["trang_bi"] },
  carve: { name: "Khắc cấp nghề", gains: ["nghe"] }, quirk: { name: "Chọn nét riêng" }, quirkReset: { name: "Đặt lại nét riêng" }, tidy: { name: "Thu tài nguyên và dọn bãi", gains: ["tai_nguyen"], free: true }, resplit: { name: "Chia lại cấp nghề", gains: ["nghe"] },
  claim: { name: "Nhận thưởng nhiệm vụ", gains: ["tai_nguyen", "phut", "manh"] },
  claim_event: { name: "Nhận thưởng sự kiện", gains: ["tai_nguyen", "phut", "manh", "trang_bi", "lenh_doi"] },
  coupon: { name: "Nhập mã quà", gains: ["tai_nguyen", "phut", "ngoc", "lua", "manh", "trang_bi", "lenh_doi"], free: true },
  claim_daily: { name: "Nhận thưởng việc hôm nay", gains: ["tai_nguyen", "phut"] },
  claim_inner: { name: "Nhận thưởng việc vòng trong", gains: ["tai_nguyen", "phut"] },
  guard: { name: "Phòng thiên tai" }, repair: { name: "Sửa trại sau thiên tai" }, cure: { name: "Chữa dịch" }, meal: { name: "Đổi cách ăn" },
  aid: { name: "Cứu trợ vùng đất" }, band: { name: "Giúp đoàn chạy đói" },
  dispatch: { name: "Đưa quân ra khỏi trại" }, march: { name: "Điều quân" }, explore: { name: "Cho trinh sát dò mây" }, stop: { name: "Cho quân dừng" }, recall: { name: "Gọi quân về" }, skip: { name: "Bỏ qua phần xem trận" }, hurry: { name: "Xem trận nhanh gấp đôi" },
  wharfBuild: { name: "Dựng Bến Chở Quân" }, ferryBuild: { name: "Đóng Thuyền Chở Quân" }, sunk: { name: "Thuyền chở quân bị đánh chìm" }, board: { name: "Lên thuyền" }, land: { name: "Xuống thuyền" }, strike: { name: "Nhổ doanh trại", gains: ["tai_nguyen"] }, relocate: { name: "Dời trại" }, moveOrderCraft: { name: "Chế Lệnh Dời Trại", gains: ["lenh_doi"] },
  pass: { name: "Ra lệnh công ải" }, passAllow: { name: "Duyệt hội qua ải" }, bossFace: { name: "Đổi mặt đánh trùm" }, bossRest: { name: "Nghe trùm kể" }, bossSupply: { name: "Tiếp tế đánh trùm" }, bossGrab: { name: "Cướp hàng trên mai cua", gains: ["tai_nguyen"] },
  allyCreate: { name: "Lập liên minh" }, allyGive: { name: "Góp kho liên minh" }, allyAid: { name: "Gửi viện trợ cho đồng minh", passes: true }, allyHelp: { name: "Giúp việc cho đồng minh" },
  allyJoin: { name: "Vào liên minh" }, tran_lien_minh: { name: "Trần kỹ năng liên minh đổi" }, allyAnswer: { name: "Duyệt người vào liên minh" },
  tradeOffer: { name: "Treo hàng để đổi" }, tradeAccept: { name: "Đổi hàng ở chợ", gains: ["tai_nguyen"], passes: true, free: true }, tradeDrop: { name: "Rút lời đổi hàng", gains: ["tai_nguyen"], free: true }, tradeEnd: { name: "Thôi hiệp định giao thương", gains: ["tai_nguyen"], free: true },
  siegeDeclare: { name: "Tuyên chiến" }, siegeAnswer: { name: "Trả lời xin hàng" }, siegePlea: { name: "Xin hàng" },
  flameJob: { name: "Dùng Lửa Thiêng rút ngắn" }, flameStudy: { name: "Học bậc lính bằng Lửa Thiêng" }, flameLeader: { name: "Dùng Lửa Thiêng cho tướng", gains: ["tuong"] },
  // Máy chủ tự làm
  rename: { name: "Đổi biệt danh" },
  quang_cao: { name: "Xem quảng cáo nhận thưởng", gains: ["tai_nguyen", "lua"], free: true },
  tu_nhien: { name: "Bãi sản xuất, dân làm và ăn", gains: ["tai_nguyen"], free: true },
  viec_xong: { name: "Việc trong trại tới giờ xong", gains: ["linh", "nha", "tuong", "phut", "tai_nguyen"], free: true },
  ve_trai: { name: "Quân về tới trại", gains: ["tai_nguyen", "ngoc", "phut", "manh"] },
  toi_noi: { name: "Quân tới nơi", gains: ["tai_nguyen"] },
  xong_viec_ngoai: { name: "Quân xong việc ở ngoài", gains: ["tai_nguyen"] },
  danh_thu: { name: "Đánh thú", gains: HUNT }, danh_nguoi: { name: "Đánh nhau với người chơi", gains: ["tuong", "manh"] },
  vao_tran: { name: "Hai đạo vào trận" }, trinh_sat: { name: "Trinh sát tới nơi" }, co_mat: { name: "Vào hoặc rời game" }, giu_co: { name: "Giữ cờ" }, giu_rao: { name: "Lính ra giữ rào" }, tin_bao: { name: "Báo tin" },
  nhan_vien_tro: { name: "Nhận viện trợ", gains: ["tai_nguyen"], passes: true }, nhan_hang: { name: "Nhận hàng đổi", gains: ["tai_nguyen"], passes: true, free: true },
  giao_hang: { name: "Giao hàng theo hiệp định", gains: ["tai_nguyen"], free: true }, tra_hang: { name: "Hàng treo được trả lại", gains: ["tai_nguyen"], free: true }, tra_coc: { name: "Trả lại tiền cọc", gains: ["tai_nguyen"], free: true },
  den_coc: { name: "Bội ước, tiền cọc về bên kia", gains: ["tai_nguyen"], passes: true, free: true },
  cuop_hang: { name: "Cướp đoàn hàng" }, cuop_trai: { name: "Cướp trại" }, bi_cuop_hang: { name: "Đoàn hàng bị chặn" },
  cong_nop: { name: "Cống nộp sau khi đầu hàng", gains: ["tai_nguyen"], passes: true }, mat_trai: { name: "Trại bị chiếm" }, huy_trai: { name: "Trại bị hủy, bên thắng chia của", gains: ["tai_nguyen"], passes: true },
  thuong_trum: { name: "Thưởng đánh trùm", gains: [...HUNT, "trang_bi", "lenh_doi"] }, trum_doi_cho: { name: "Trùm đổi chỗ" },
  cong_ai: { name: "Công ải" }, thuong_ai: { name: "Thưởng và cống từ cửa ải", gains: ["tai_nguyen", "phut"] },
  thien_tai: { name: "Thiên tai" }, sau_thien_tai: { name: "Hết thiên tai", gains: ["phut", "tai_nguyen"] }, tra_do_phong: { name: "Trả lại đồ phòng thiên tai", gains: ["tai_nguyen"], free: true }, dich_benh: { name: "Dịch bệnh" },
  qua: { name: "Quà của quản trị viên", gains: ["tai_nguyen", "phut", "ngoc", "lua", "manh", "trang_bi", "lenh_doi"], free: true }, nuoc_dang: { name: "Nước đổi chỗ" },
};
export const whyName = (why: string): string => WHY[why as Why]?.name ?? why;

const GAIN_OF: Record<string, Gain> = { ngoc: "ngoc", phut: "phut", lua: "lua", linh: "linh", tuong: "tuong", ky_nang: "tuong", manh: "manh", nha: "nha", nghe: "nghe", cap_linh: "nha", trang_bi: "trang_bi", manh_trang_bi: "trang_bi", lenh_doi: "lenh_doi" };
/** Những món tăng lên mà việc này không thể làm tăng. */
export function strayGains(why: Why, changes: Holdings): Holdings {
  const allowed = WHY[why]?.gains ?? [];
  return Object.fromEntries((Object.entries(changes) as [Item, number][]).filter(([item, by]) => by > 0 && !allowed.includes(GAIN_OF[item.split(":")[0]!] ?? "tai_nguyen"))) as Holdings;
}

// ------------------------------------------------------------------ Dấu hiệu bất thường

export type Level = 1 | 2 | 3;
export const LEVEL_NAME: Record<Level, string> = { 1: "Để ý", 2: "Nên xem", 3: "Xem ngay" };
/** Dấu hiệu nghiêng về phía nào. Lỗi game thì báo người làm game, chơi gian thì xử người chơi. */
export const SIDE_NAME = { loi: "Có thể game bị lỗi", gian_lan: "Nghi chơi gian" } as const;
export const SUSPICIONS = {
  so_khong_khop: { name: "Của cải tự đổi, không rõ vì sao", level: 3, cause: "loi", about: "Số đang có khác với số còn lại ở dòng sổ trước. Có người sửa thẳng cơ sở dữ liệu, hoặc game có lỗ hổng.",
    todo: "Báo người làm game xem ngay, và hỏi có ai vừa sửa thẳng dữ liệu không." },
  tang_sai_cho: { name: "Được thêm của một cách vô lý", level: 3, cause: "loi", about: "Ví dụ luyện lính mà gỗ lại tăng. Gần như chắc chắn là lỗ hổng đang bị lợi dụng.",
    todo: "Báo người làm game vá ngay, rồi mới tính chuyện người này có cố ý không." },
  tang_qua_lon: { name: "Một lần được quá nhiều", level: 3, cause: "loi", about: "Một việc duy nhất đem về nhiều hơn hẳn mức trại cỡ này có thể nhận.",
    todo: "Xem dòng tô đỏ trong sổ để biết của đó từ đâu ra, rồi báo người làm game." },
  don_cua: { name: "Dồn của cho người khác mà không nhận lại", level: 2, cause: "gian_lan", about: "Trong 7 ngày một người gửi nhiều mà gần như không nhận lại. Hay gặp ở nick phụ nuôi nick chính, nhưng cũng có thể là đồng minh thật lòng giúp nhau.",
    todo: "Xem sổ cả hai người. Người gửi gần như chỉ cho đi, không lo cho trại mình, thì nhiều khả năng là nick phụ." },
  choi_lien_tuc: { name: "Bấm lệnh gần như suốt ngày đêm", level: 2, cause: "gian_lan", about: "Có lệnh ở hầu hết các nửa giờ trong 24 giờ qua. Có thể là máy chơi hộ, hoặc nhiều người thay nhau chơi một tài khoản.",
    todo: "Nhắn hỏi thử trong game. Không trả lời mà vẫn bấm lệnh đều thì nhiều khả năng là máy." },
  bam_deu: { name: "Bấm lệnh đều như máy", level: 2, cause: "gian_lan", about: "Khoảng cách giữa các lệnh gần như bằng nhau. Người thật bấm lúc nhanh lúc chậm.",
    todo: "Nhắn hỏi thử trong game. Không trả lời mà vẫn bấm lệnh đều thì nhiều khả năng là máy." },
  goi_tin_hong: { name: "Gửi tin mà game không bao giờ gửi", level: 2, cause: "gian_lan", about: "Máy của người này gửi tin sai dạng hoặc gửi dồn quá nhanh. Bản game cũ chưa tải lại cũng có thể gây ra, nên xem cùng dấu hiệu khác.",
    todo: "Xem người này có dấu hiệu nào khác không. Chỉ có một mình dấu hiệu này thì chờ thêm." },
  lenh_bi_tu_choi: { name: "Quá nhiều lệnh bị từ chối", level: 1, cause: "gian_lan", about: "Game thường tự làm mờ nút không bấm được, nên bị từ chối nhiều là đang dò thử.",
    todo: "Chưa cần làm gì. Để ý nếu mai vẫn còn." },
  giau_nhanh: { name: "Được nhiều gấp bội người cùng cỡ trại", level: 1, cause: "gian_lan", about: "Hôm nay nhận nhiều hơn hẳn mức giữa của những người có trại cùng cỡ.",
    todo: "Mở sổ xem các dòng tô đỏ. Đánh thắng lớn hay được liên minh giúp thì là bình thường." },
} as const satisfies Record<string, { name: string; level: Level; cause: keyof typeof SIDE_NAME; about: string; /** Quản trị viên nên làm gì tiếp. */ todo: string }>;
export type SuspicionKind = keyof typeof SUSPICIONS;

/** Các con số làm bằng chứng của từng loại dấu hiệu. Tên viết rõ nghĩa vì người và AI đọc thẳng từ cơ sở dữ liệu. */
export interface Facts {
  so_khong_khop: { lech: Partial<Record<keyof Left, { theo_so: number; thuc_te: number }>>; dong_so_truoc: string };
  tang_sai_cho: { viec: Why; tang: Holdings };
  tang_qua_lon: { viec: Why; diem: number; so_chuyen: number; tang: Holdings };
  don_cua: { da_dua: number; nhan_lai: number; so_lan: number; bang_so_chuyen: number; chung_mang: boolean };
  choi_lien_tuc: { so_nua_gio_co_bam_lenh: number };
  bam_deu: { so_lenh: number; cach_nhau_giay: number; phan_tram_deu: number };
  goi_tin_hong: { so_tin_hong_hom_nay: number };
  lenh_bi_tu_choi: { bi_tu_choi_hom_nay: number; lenh_hom_nay: number };
  giau_nhanh: { diem_hom_nay: number; nguoi_o_giua: number; so_nguoi_so_sanh: number };
}

/** Các ngưỡng của máy dò. Cố ý để rộng, vì báo nhầm nhiều thì không ai đọc nữa. */
export const WATCH = {
  /** Sổ giữ chừng này ngày. Người đang có dấu hiệu chưa xem thì giữ mãi tới khi xem xong. */
  keepDays: 14,
  /** Tài nguyên tự nhiên được phép nhiều hơn mức tính từ sản lượng chừng này lần. */
  naturalSlack: 1.5,
  /** Một việc đem về quá chừng này chuyến đầy thì báo. */
  trips: 40,
  funnel: { days: 7, trips: 10, back: 0.1 },
  /** Số nửa giờ có bấm lệnh trong 24 giờ. */
  halfHours: 44,
  steady: { least: 100, share: 0.7, within: 0.04 },
  broken: 3, refused: 80,
  rich: { times: 6, peers: 10, trips: 12 },
  /** Một ngày cao hơn mức giữa của các ngày khác chừng này lần thì tô nổi. Ít ngày quá thì chưa so. */
  spike: { times: 3, days: 3 },
  /** Mạng có nhiều người hơn mức này là quán net hoặc mạng di động, không nói lên điều gì. */
  crowd: 12,
} as const;

// ------------------------------------------------------------------ Trang quản trị đọc

export interface LedgerLine {
  /** Số thứ tự, tăng dần theo lúc ghi. */
  id: string; at: number; playerId: string; why: Why;
  /** Người ở đầu bên kia: người gửi, người nhận, đối thủ. */
  other: { id: string; name: string } | null;
  changes: Holdings; left: Left;
  /** Mã lệnh người chơi đã bấm, và nội dung lệnh. Trống khi máy chủ tự làm. */
  commandId: string | null; detail: Record<string, unknown> | null;
  /** Các dấu hiệu chưa xem mà dòng này là bằng chứng. Trống là dòng bình thường. */
  odd: SuspicionKind[];
}
export interface LedgerPage { lines: LedgerLine[]; /** Còn dòng cũ hơn. */ more: boolean }

export type SuspicionLine = SuspicionOf & {
  id: string; level: Level; playerId: string; player: string; other: { id: string; name: string } | null;
  firstAt: number; lastAt: number; times: number;
  closedAt: number | null; closedBy: string | null; note: string;
};
type SuspicionOf = { [K in SuspicionKind]: { kind: K; facts: Facts[K] } }[SuspicionKind];

/** Một ngày của một người. up và down: điểm tài nguyên tăng và giảm, theo từng việc. */
export interface PlayerDay {
  day: string; up: Partial<Record<Why, number>>; down: Partial<Record<Why, number>>;
  soldiersUp: number; soldiersDown: number; commands: number; refused: number; broken: number;
  /** Số nửa giờ có bấm lệnh trong ngày, nhiều nhất 48. */
  halfHours: number;
}
/** given và got: điểm tài nguyên đã đưa và đã nhận trong 14 ngày. */
export interface Partner { id: string; name: string; given: number; got: number; sameNetwork: boolean }
export interface Dossier {
  suspicions: SuspicionLine[]; days: PlayerDay[]; partners: Partner[];
  /** Tài khoản khác từng vào game từ cùng một mạng. */
  neighbours: { id: string; name: string; lastAt: number }[];
}

/** Một dòng thống kê: trong một ngày, việc này làm món này tăng và giảm tổng cộng bao nhiêu trên cả máy chủ. */
export interface EconomyRow { day: string; why: Why; item: string; up: number; down: number }
export interface WealthDay { day: string; players: number; active: number; commands: number; held: Left; /** Điểm tài nguyên đang giữ của người ở giữa, và phần của 10% người giàu nhất. */ median: number; topShare: number }
/** Người được nhiều nhất nhờ một việc trong một ngày. */
export interface Gainer { id: string; name: string; gained: number }
export interface Economy {
  days: string[]; rows: EconomyRow[]; wealth: WealthDay[];
  richest: { id: string; name: string; points: number; soldiers: number }[];
  fastest: { id: string; name: string; gained: number; soldiers: number }[];
}

/** Những chỗ cao vọt so với mức giữa của các chỗ còn lại. usual là mức giữa đó. */
export function spikesOf(values: readonly number[]): { at: number; value: number; usual: number }[] {
  return values.flatMap((value, at) => {
    const others = values.filter((v, i) => i !== at && v > 0).sort((a, b) => a - b);
    if (others.length < WATCH.spike.days) return [];
    const usual = (others[(others.length - 1) >> 1]! + others[others.length >> 1]!) / 2;
    return value > usual * WATCH.spike.times ? [{ at, value, usual }] : [];
  });
}
