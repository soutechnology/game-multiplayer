import { BEAST_LEVELS } from "./balance.ts";
import type { Supply } from "./supply.ts";
import { OATHS, TECHS } from "./tech.ts";
import type { EventSetting } from "./sukien.ts";
import type { FlameRules } from "./flame.ts";
import type { CouponItems } from "./coupon.ts";
import { GEAR_KINDS, GRADES, TRADE_GRADES } from "./gear.ts";
import { z } from "zod";
import { BUILDINGS, GENERALS, PAIR_SLOT_MARKS, GROUNDS, GOODS, type Goods, REGIONALS, RESOURCES, SKILLS, TROOPS, YARDS, type Beast, type General, type Good, type Leader, type Material, type Origin, type Rarity, type Resource, type Troop } from "./balance.ts";
import { ALLY_LINES, ALLY_RANKS, CHAT, EMBLEM_COUNT, LABEL_PATTERN, PROFILE, type AllyListing, type AllyNews, type AllyState, type ChatGroup, type ChatLine, type FlagView } from "./alliance.ts";
import { RANKS, RANK_BOARDS, type RankBoard, type RankRow } from "./rank.ts";
import { MAX_TRADE_AMOUNT, TRADE, type TradeState, type TradeView } from "./trade.ts";
import { isTroopKey, type CampState, type Troops } from "./camp.ts";
import { CRAFTS, INNER_TASK_IDS, QUIRKS, RANK_MAX, type Craft, type CraftRules } from "./craft.ts";
import { FACTIONS, type Faction, type UnitKind } from "./constants.ts";
import type { BattleEnd, BattleOrder } from "./battle.ts";
import type { Meter, Outpost } from "./field.ts";
import type { FerryState, Wharf } from "./ferry.ts";
import type { Lead } from "./leaders.ts";
import type { Tuning } from "./tuning.ts";
import { REGIONS, type Region } from "./regions.ts";
import type { March } from "./geometry.ts";
import type { Blow, Aftermath, NatureEvent, NatureView } from "./nature.ts";
import type { Aid, SpiralView } from "./spiral.ts";
import type { Boss, BossGear, BossPart, BossesView } from "./boss.ts";
import { FEEDBACK, type MyFeedback } from "./account.ts";
import { FACES, PLEAS, type Ring, type SiegeView, type TributeView } from "./war.ts";
import type { PassView } from "./pass.ts";

const tile = z.number().int().min(-4096).max(4096);
const id = z.uuid();
const count = z.number().int().min(1).max(1_000_000);
const squad = z.record(z.string().refine(isTroopKey), count).refine((t) => Object.keys(t).length <= 15);
const troops = squad.refine((t) => Object.keys(t).length > 0);
/** Tài nguyên góp hoặc gửi đi. */
const bag = z.partialRecord(z.enum(RESOURCES), count).refine((b) => Object.keys(b).length > 0);
/** Góp kho và viện trợ kéo được cả kho trại, nên trần rộng hơn hẳn. Trại không đủ thì máy chủ từ chối bằng lời. */
const wholeBag = z.partialRecord(z.enum(RESOURCES), z.number().int().min(1).max(1_000_000_000)).refine((b) => Object.keys(b).length > 0);
/** Hàng đem đổi, có cả vật liệu. */
const goods = z.partialRecord(z.enum(GOODS), z.number().int().min(1).max(MAX_TRADE_AMOUNT)).refine((b) => Object.keys(b).length > 0);
const label = (min: number, max: number) => z.string().trim().min(min).max(max).regex(LABEL_PATTERN);
const emblem = z.number().int().min(0).max(EMBLEM_COUNT - 1);
const channel = z.union([z.literal("the_gioi"), z.literal("lien_minh"), id]);
/** Đem quân tới một mặt trại đang bị vây. Máy chủ tự biết mình đánh hay giữ, và tự chọn chỗ đứng. */
const siege = z.object({ id, face: z.number().int().min(0).max(FACES.length - 1) }).optional();
/** Đem quân tới đánh một trùm. Máy chủ tự chọn chỗ đứng quanh mặt đã chọn. */
const face = z.number().int().min(0).max(2);
const boss = z.object({ id, face }).optional();
/** Tướng dẫn quân. */
const lead = z.object({ chief: z.enum(GENERALS), deputy: z.enum(GENERALS).optional() });
const leaders = lead.optional();
const chunk = z.number().int().min(-128).max(128);

export const ClientMessage = z.discriminatedUnion("t", [
  z.object({ t: z.literal("hello"), token: z.string().max(100), device: z.enum(["web", "mobile"]).optional() }),
  /** Khung nhìn hiện tại, tính bằng mảnh bản đồ. */
  z.object({ t: z.literal("view"), x0: chunk, y0: chunk, x1: chunk, y1: chunk }),
  /** id do client tạo: gửi lại cùng id thì máy chủ trả kết quả cũ, không chạy lệnh lần hai. */
  z.object({ t: z.literal("march"), id, unitId: id, x: tile, y: tile, raid: id.optional(), plunder: id.optional(), siege, boss, found: z.boolean().optional() }),
  /** Nhổ doanh trại của mình, lấy lại một phần vật liệu. */
  z.object({ t: z.literal("strike"), id, outpost: id }),
  /** Dựng Bến Chở Quân ở ô này. */
  z.object({ t: z.literal("wharfBuild"), id, x: tile, y: tile }),
  /** Đóng một Thuyền Chở Quân ở bến của mình. */
  z.object({ t: z.literal("ferryBuild"), id }),
  z.object({ t: z.literal("stop"), id, unitId: id }),
  /** Trinh sát tự bay tới phần mây gần nhất. */
  z.object({ t: z.literal("explore"), id, unitId: id }),
  /** Cho một đạo quân mới rời trại. Chỗ đến có bầy thú thì đánh, có bãi thì thu thập, có cờ thì giữ hoặc hạ, không có gì thì đóng quân. raid: đánh đạo quân này của người khác. found: tới nơi thì dựng doanh trại rồi ở lại nghỉ. */
  z.object({ t: z.literal("dispatch"), id, /** Bỏ trống thì tướng đi một mình. */ troops: squad, leaders, x: tile, y: tile, raid: id.optional(), plunder: id.optional(), siege, boss, found: z.boolean().optional() }),
  z.object({ t: z.literal("recall"), id, unitId: id }),
  /** Bỏ qua phần xem trận đánh thú. Thắng thua đã tính từ lúc vào trận, chỉ cho xong sớm. */
  z.object({ t: z.literal("skip"), id, unitId: id }),
  /** Xem trận nhanh gấp đôi. */
  z.object({ t: z.literal("hurry"), id, unitId: id }),
  /** Đạo quân bộ đang đứng cạnh nước lên đoàn thuyền của mình. */
  z.object({ t: z.literal("board"), id, unitId: id, fleet: id }),
  /** Đoàn thuyền cho quân bộ đổ xuống một ô đất sát bờ. */
  z.object({ t: z.literal("land"), id, unitId: id, x: tile, y: tile }),
  z.object({ t: z.literal("upgrade"), id, building: z.enum(BUILDINGS) }),
  z.object({ t: z.literal("build"), id, building: z.enum(BUILDINGS), x: tile, y: tile }),
  z.object({ t: z.literal("finish"), id, jobId: z.uuid() }),
  z.object({ t: z.literal("place"), id, building: z.enum(BUILDINGS), x: tile, y: tile }),
  z.object({ t: z.literal("train"), id, barracks: z.enum(YARDS), branch: z.enum(TROOPS), tier: z.number().int().min(1).max(5), count }),
  /** Cho lính chung cùng vai học lên quân vùng. */
  z.object({ t: z.literal("learn"), id, branch: z.enum(REGIONALS), tier: z.number().int().min(1).max(5), count }),
  /** Nâng lính cũ lên bậc cao hơn. tier: bậc muốn tới. */
  z.object({ t: z.literal("promote"), id, branch: z.enum(TROOPS), tier: z.number().int().min(2).max(5), count }),
  z.object({ t: z.literal("leaderUnlock"), id, general: z.enum(GENERALS) }),
  z.object({ t: z.literal("leaderSkill"), id, general: z.enum(GENERALS), skill: z.number().int().min(0).max(SKILLS.length - 1) }),
  z.object({ t: z.literal("leaderGround"), id, general: z.enum(GENERALS), ground: z.enum(GROUNDS) }),
  /** Lưu cả danh sách cặp tướng cài sẵn: thêm, sửa, xóa đều gửi lại danh sách mới. */
  z.object({ t: z.literal("leaderPairs"), id, pairs: z.array(lead).max(PAIR_SLOT_MARKS.length) }),
  /** Trang bị của tướng: đeo hoặc tháo (grade là null), chọn loại cho món tự chọn, tách ra mảnh, đổi mảnh lấy món. */
  z.object({ t: z.literal("gearWear"), id, general: z.enum(GENERALS), kind: z.enum(GEAR_KINDS), grade: z.enum(GRADES).nullable() }),
  z.object({ t: z.literal("gearPick"), id, kind: z.enum(GEAR_KINDS), grade: z.enum(GRADES) }),
  z.object({ t: z.literal("gearBreak"), id, kind: z.enum(GEAR_KINDS), grade: z.enum(GRADES) }),
  z.object({ t: z.literal("gearTrade"), id, kind: z.enum(GEAR_KINDS), grade: z.enum(TRADE_GRADES) }),
  z.object({ t: z.literal("cancel"), id, jobId: id }),
  z.object({ t: z.literal("speedup"), id, jobId: id, minutes: count }),
  /** Dùng Lửa Thiêng: rút ngắn một việc đang chạy, trả thay giá bài học kế, hoặc hồi máu, gọi lại một tướng. count: nhiều nhất chừng này, để giá đổi thì không bị trừ quá. */
  z.object({ t: z.literal("flameJob"), id, jobId: z.uuid(), count }),
  z.object({ t: z.literal("flameStudy"), id, count }),
  z.object({ t: z.literal("flameLeader"), id, general: z.enum(GENERALS), count }),
  /** Cho lính về làm dân. */
  z.object({ t: z.literal("dismiss"), id, troops }),
  z.object({ t: z.literal("heal"), id }),
  /** Phòng đợt thiên tai sắp tới, sửa mọi nhà bị hư, và chữa mọi lính bị ốm. at: đợt mà người chơi đang nhìn. */
  z.object({ t: z.literal("guard"), id, at: z.number() }),
  z.object({ t: z.literal("repair"), id }),
  z.object({ t: z.literal("cure"), id }),
  /** Trại sắp hết thức ăn: ăn no hay ăn dè. */
  z.object({ t: z.literal("meal"), id, meal: z.enum(["no", "de"]) }),
  /** Chở lương hoặc đưa thuốc cho một vùng. */
  z.object({ t: z.literal("aid"), id, region: z.enum(REGIONS as [Region, ...Region[]]), aid: z.enum(["luong", "thuoc"]) }),
  /** Đón một Đoàn Chạy Đói về trại, hoặc cho ăn rồi tiễn về. */
  z.object({ t: z.literal("band"), id, band: id, act: z.enum(["don", "tien"]) }),
  /** Đổi mặt đang đánh cho một đạo, bỏ trống unitId là mọi đạo của mình ở đó. */
  z.object({ t: z.literal("bossFace"), id, boss: id, face, unitId: id.optional() }),
  /** Ngừng tay để nghe Người Giữ Đáy kể, hoặc đánh tiếp. */
  z.object({ t: z.literal("bossRest"), id, boss: id, on: z.boolean() }),
  /** Chở một chuyến tiếp tế, và cướp một món hàng trên mai cua. */
  z.object({ t: z.literal("bossSupply"), id, boss: id }),
  z.object({ t: z.literal("bossGrab"), id, boss: id }),
  /** Chủ hoặc phó hội phát lệnh công một ải, rồi chọn cách đánh. */
  z.object({ t: z.literal("pass"), id, gate: z.enum(FACTIONS), ring: z.enum(["bien_vien", "day_can", "ron_nuoc"]), order: z.enum(["start", "don_cong", "dung_khien"]) }),
  /** Hội đứng tên ải cho hay không cho một hội khác qua cổng, ally bỏ trống là người cùng phe không vào hội. */
  z.object({ t: z.literal("passAllow"), id, gate: z.enum(FACTIONS), ring: z.enum(["bien_vien", "day_can", "ron_nuoc"]), ally: id.nullable(), allow: z.boolean() }),
  z.object({ t: z.literal("study"), id }),
  /** Nghiên cứu cấp kế ở Hang Bí Truyền, và luyện một kỹ năng liên minh bằng công. */
  z.object({ t: z.literal("research"), id, tech: z.enum(TECHS) }),
  z.object({ t: z.literal("oathTrain"), id, skill: z.enum(OATHS) }),
  /** Nâng nghề này một cấp, trại cũng lên một Bậc Trại. */
  z.object({ t: z.literal("carve"), id, craft: z.enum(CRAFTS) }),
  z.object({ t: z.literal("quirk"), id, quirk: z.enum(QUIRKS) }),
  z.object({ t: z.literal("quirkReset"), id }),
  /** Dọn mọi bãi sản xuất chưa dọn hôm nay. */
  z.object({ t: z.literal("tidy"), id }),
  /** Trại chuyển từ cách cũ sang: chia lại cấp cho năm nghề, một lần. */
  z.object({ t: z.literal("resplit"), id, ranks: z.object(Object.fromEntries(CRAFTS.map((c) => [c, z.number().int().min(0).max(RANK_MAX)])) as Record<Craft, z.ZodNumber>) }),
  z.object({ t: z.literal("claim"), id, quest: z.string().max(40) }),
  z.object({ t: z.literal("claim_daily"), id, craft: z.enum(CRAFTS) }),
  z.object({ t: z.literal("claim_inner"), id, task: z.enum(INNER_TASK_IDS) }),
  z.object({ t: z.literal("claim_event"), id, event: z.string().max(40) }),
  z.object({ t: z.literal("rename"), id, nickname: z.string().max(80), previous: z.string().max(20) }),
  z.object({ t: z.literal("allyCreate"), id, name: label(...PROFILE.name), tag: label(...PROFILE.tag), emblem: emblem.optional() }),
  /** Hồ sơ liên minh, chỉ gửi phần muốn đổi. */
  z.object({ t: z.literal("allyProfile"), id, emblem: emblem.optional(), intro: z.string().trim().max(PROFILE.intro).optional(), notice: z.string().trim().max(PROFILE.notice).optional(), minMarks: z.number().int().min(0).max(PROFILE.maxMinMarks).optional() }),
  z.object({ t: z.literal("allyJoin"), id, ally: id }),
  z.object({ t: z.literal("allyStarter"), id }),
  z.object({ t: z.literal("allyAnswer"), id, player: id, accept: z.boolean() }),
  z.object({ t: z.literal("allyLeave"), id }),
  z.object({ t: z.literal("allyKick"), id, player: id }),
  z.object({ t: z.literal("allyRank"), id, player: id, rank: z.enum(ALLY_RANKS) }),
  z.object({ t: z.literal("allyOpen"), id, open: z.boolean() }),
  z.object({ t: z.literal("allyGive"), id, bag: wholeBag }),
  z.object({ t: z.literal("allyAid"), id, player: id, bag: wholeBag }),
  /** Giúp mọi việc đang chạy của đồng minh mà mình chưa giúp. */
  z.object({ t: z.literal("allyHelp"), id }),
  z.object({ t: z.literal("allyPactOffer"), id, ally: id }),
  z.object({ t: z.literal("allyPactAnswer"), id, ally: id, accept: z.boolean() }),
  z.object({ t: z.literal("allyPactLeave"), id }),
  z.object({ t: z.literal("allyStudy"), id, line: z.enum(ALLY_LINES) }),
  z.object({ t: z.literal("flagBuild"), id, x: tile, y: tile }),
  z.object({ t: z.literal("flagRemove"), id, flag: id }),
  /** item: dùng một Lệnh Dời Trại thay cho lượt dời trong đất liên minh. */
  z.object({ t: z.literal("relocate"), id, x: tile, y: tile, item: z.boolean().optional() }),
  z.object({ t: z.literal("moveOrderCraft"), id }),
  /** Tuyên chiến với trại của một người ở vùng giữa. */
  z.object({ t: z.literal("siegeDeclare"), id, player: id }),
  /** Chủ trại bỏ chỗ, dời cả trại về vùng nhà trong những giờ đầu sau khi bị tuyên chiến. */
  z.object({ t: z.literal("siegeLeave"), id }),
  /** Bên chiếm được trại: ra lệnh hủy hoặc bỏ lệnh hủy, và cho chủ trại rút về ngay. */
  z.object({ t: z.literal("siegeRaze"), id, siege: id, on: z.boolean() }),
  z.object({ t: z.literal("siegeRelease"), id, siege: id }),
  /** Chủ trại bị chiếm xin đầu hàng, và bên chiếm trả lời. Không trả lời tới hết Giờ Chiến thì coi như đồng ý. */
  z.object({ t: z.literal("siegePlea"), id, how: z.enum(PLEAS) }),
  z.object({ t: z.literal("siegeAnswer"), id, siege: id, yes: z.boolean() }),
  /** Rao đổi hàng ở chợ. Có người nhận là đổi ngay. days từ 2 trở lên là hiệp định, mỗi ngày đổi một lần. */
  z.object({ t: z.literal("tradeOffer"), id, give: goods, want: goods, days: z.number().int().min(1).max(TRADE.maxDays) }),
  z.object({ t: z.literal("tradeAccept"), id, trade: id }),
  /** Gỡ tin mình đang rao. */
  z.object({ t: z.literal("tradeDrop"), id, trade: id }),
  /** Thôi hiệp định. now: hủy ngang ngay và chịu phạt, thay vì báo trước. */
  z.object({ t: z.literal("tradeEnd"), id, trade: id, now: z.boolean() }),
  z.object({ t: z.literal("say"), id, channel, text: z.string().max(CHAT.maxLength * 2) }),
  z.object({ t: z.literal("groupCreate"), id, name: label(2, 24) }),
  z.object({ t: z.literal("groupAdd"), id, group: id, name: z.string().trim().min(1).max(20) }),
  z.object({ t: z.literal("groupRemove"), id, group: id, player: id }),
  z.object({ t: z.literal("block"), id, player: id, on: z.boolean() }),
  z.object({ t: z.literal("reportLine"), id, line: id }),
  /** Góp ý hoặc báo lỗi cho người làm game. device: bản game, loại máy và cỡ màn hình, để dò lỗi. */
  z.object({ t: z.literal("coupon"), id, code: z.string().max(60) }),
  z.object({ t: z.literal("feedback"), id, kind: z.enum(FEEDBACK.kinds), text: z.string().trim().min(FEEDBACK.minLength).max(FEEDBACK.maxLength), device: z.string().max(240) }),
  /** Xem danh sách liên minh của phe mình. */
  z.object({ t: z.literal("browse") }),
  /** Tìm chỗ cấp này gần trại chính nhất, trên phần đất đã mở. Có good thì tìm bãi tài nguyên loại đó, không thì tìm bầy thú. */
  z.object({ t: z.literal("find"), level: z.number().int().min(1).max(BEAST_LEVELS.length), good: z.enum(GOODS).optional() }),
  /** Xem chợ. */
  z.object({ t: z.literal("market") }),
  z.object({ t: z.literal("ranks"), board: z.enum(RANK_BOARDS), faction: z.enum(FACTIONS).nullable(), bracket: z.number().int().min(0).max(Math.max(RANKS.brackets.length, CRAFTS.length) - 1).nullable().default(null) }),
  z.object({ t: z.literal("ping"), c: z.number() }),
]);
export type ClientMessage = z.infer<typeof ClientMessage>;

export type Command = Extract<ClientMessage, { id: string }>;

/** Diễn biến trận do máy chủ tính sẵn. Mọi thiết bị vẽ lại từ cùng số này theo giờ máy chủ, nên thấy giống hệt nhau. */
export interface BattleView {
  /** Quân lúc vào trận: [mình, địch]. */
  start: [number, number];
  /** Quân còn đứng sau từng nhịp. */
  history: [number, number][];
  /** Lệnh tướng của hai bên. side 0 là mình. */
  orders?: BattleOrder[];
  /** Thanh nộ [mình, địch] sau từng nhịp, từ 0 tới 1. Trận tính từ bản cũ không có. */
  rage?: [number, number][];
}

export interface Foe { name: string; tag: string | null; faction: Faction; look: Troop; leader?: General; /** Tướng đi một mình. */ solo?: true }

/** Việc quay lại làm sau khi thắng một trận. */
export type Post = { kind: "guard" | "siege"; flag: string } | { kind: "camp"; siege: string; face: number } | { kind: "rest"; outpost: string; since: number | null } | { kind: "storm"; outpost: string } | { kind: "hold" } | { kind: "return" } | { kind: "plunder"; camp: string; cleared?: true };

export type Task =
  /** Đang đi tới để làm việc, hoặc đang làm khi `until` khác null. */
  | { kind: "gather"; site: string; resource: Good; since: number | null; until: number | null }
  | { kind: "fight"; site: string; beast: Beast; bandit?: true; alpha?: true; level: number; since: number | null; until: number | null; battle: BattleView | null }
  /** Tới giữ cờ của liên minh mình, hoặc tới hạ cờ của phe khác. */
  | { kind: "guard"; flag: string }
  | { kind: "siege"; flag: string }
  /** Tới đánh đạo quân của người khác. */
  | { kind: "raid"; unit: string }
  /** Tới đánh trại của người khác rồi khiêng của về. cleared: đã thắng đội giữ trại. */
  | { kind: "plunder"; camp: string; cleared?: true }
  /** Đang đánh với quân của người chơi khác. after: thắng thì làm gì tiếp. */
  | { kind: "duel"; foe: Foe; since: number; until: number; battle: BattleView; after: Post }
  /** Ở một mặt trại đang bị vây, để đánh hoặc để giữ tùy mình thuộc bên nào. */
  | { kind: "camp"; siege: string; face: number }
  /** Đang tới chỗ trùm, hoặc đang đánh trùm khi `since` khác null. */
  | { kind: "boss"; boss: string; code: Boss; face: number; since: number | null }
  /** Đang tới cửa ải, hoặc đang công hay thủ ải khi `since` khác null. */
  | { kind: "pass"; gate: Faction; ring: Ring; since: number | null }
  /** Đang tới dựng doanh trại. */
  | { kind: "found" }
  /** Nghỉ trong doanh trại của mình. since: từ lúc nào người bị thương được chữa, null khi còn đang trên đường tới. */
  | { kind: "rest"; outpost: string; since: number | null }
  /** Tới phá Bến Chở Quân của người khác. at: lúc trừ máu bến lần cuối. */
  | { kind: "wreck"; wharf: string; at?: number }
  /** Tới phá doanh trại của người khác. */
  | { kind: "storm"; outpost: string }
  | { kind: "hold" }
  | { kind: "return" };

/** Phần riêng của đạo quân. Trinh sát không có. */
export interface Army {
  troops: Troops;
  wounded: Troops;
  task: Task;
  /** round: vòng thu thập thứ mấy trong ngày. extra: vật liệu của vùng nhặt kèm khi lấy tài nguyên. */
  load: { resource: Good; amount: number; round: number; gems?: number; extra?: { material: Material; count: number }; /** Của cướp ở trại khác, ngoài món chính. */ spoils?: Goods } | null;
  /** Thức ăn đã trừ trước theo luật cũ, về trại thì trả lại kho. Đội xuất sau này luôn là 0. */
  food: number;
  /** Sức quân, từ 0 tới 100, xem field.ts. */
  vigor: Meter;
  /** Doanh trại đang dùng làm chỗ về: xong việc thì về đó thay vì về trại. */
  base?: string;
  /** Đội trong trại tự ra giữ rào khi bị vây. Không điều đi được và không tính vào số đạo. */
  garrison?: true;
  leaders?: Lead;
  /** Quân bộ đang ở trên đoàn thuyền này. */
  cargo?: Cargo;
  /** Đạo này là một Thuyền Chở Quân: không có lính riêng, chỉ có máu và quân đang chở. */
  ferry?: FerryState;
  /** Được thuyền chở quân đổ xuống: đi sau lưng cửa ải nên lúc về không tính là phá vây. */
  crossed?: true;
  /** Trúng kim Thổi Ống nên đi chậm tới lúc này. */
  slowUntil?: number;
  /** Vừa thua ở doanh trại này: nó bị phá thì người bị thương để lại đó coi như mất. */
  fled?: string;
}
export interface Cargo { troops: Troops; wounded: Troops; leaders?: Lead }

/** Hình ảnh báo sau khi lệnh lên hoặc xuống thuyền đã hoàn tất. */
export interface FerryTransfer {
  kind: "board" | "land";
  unitId: string;
  branch: Troop;
  chief?: General;
  from: { x: number; y: number };
  to: { x: number; y: number };
}

export interface OwnUnit {
  id: string;
  kind: UnitKind;
  x: number;
  y: number;
  march: March | null;
  army: Army | null;
}

/** Phần thêm của mỏ lớn ở vùng giữa. opensAt: còn chưa mọc, chỉ báo trước chỗ. sea: bãi cá hay bãi xương, chỉ thuyền tới được. */
export interface MineInfo { teams: number; slots: number; opensAt: number | null; sea?: true }

/** Một bãi tài nguyên, bầy thú hoặc phế tích trên phần đất đã khám phá. busy: không còn chỗ cho đạo nào nữa. */
export type Site = { id: string; x: number; y: number; level: number; busy: boolean } & (
  | { kind: "node"; resource: Good; points: number; max: number; mine?: MineInfo }
  | { kind: "ruin"; name: string; faction: Faction; by: string; at: number }
  /** bandit: Đám Cướp Đói, đánh như một bầy thú. */
  | { kind: "beast"; beast: Beast; bandit?: true; /** Bầy đầu đàn. */ alpha?: true }
  /** Bến Thuyền chung của một phe. */
  | { kind: "dock"; name: string; faction: Faction }
);

/** Của lấy được của đối phương sau trận. */
export interface Haul { resource: Good; amount: number; gems: number }

export interface Solo { hp: number; loss: number }
export type Report = { id: string; at: number; x: number; y: number } & (
  | { kind: "battle"; /** Mã trong sổ trận của máy chủ, để tra lại khi có lỗi. */ /** Gọi quân rút giữa trận. */ truce?: true; battle?: string; /** Tướng đi một mình: máu lúc vào trận và phần máu đã mất. */ solo?: Solo; /** Chủ tướng dẫn đạo quân mình. */ chief?: General; beast: Beast; bandit?: true; alpha?: true; level: number; won: boolean; sent: Troops; fallen: Troops; /** Lính gục được hồi lại ngay sau trận. */ revived?: number; enemy: Troops; history: [number, number][]; /** Trận cũ ghi trước bản này không có. */ end?: BattleEnd; reward: Partial<Record<Resource, number>>; minutes: number; shards?: Record<Rarity, number>; orders?: BattleOrder[]; lost?: General[]; grave?: General[] }
  | { kind: "duel"; /** Trận dừng giữa chừng vì hai bên đã là đồng minh. */ truce?: true; battle?: string; end?: BattleEnd; solo?: Solo; chief?: General; orders?: BattleOrder[]; foe: Foe; won: boolean; sent: Troops; fallen: Troops; revived?: number; enemy: number; enemyLeft: number; dead?: number; /** Tướng tử trận, và tướng vừa trọng thương. */ lost?: General[]; grave?: General[]; looted?: Haul; robbed?: Haul; /** Thắng xong ở lại khai thác mỏ, dù là bên chiếm hay bên giữ. */ seized?: true }
  /** Trinh sát vừa tới một mỏ lớn. held: số hàng đạo đó đang giữ lúc nhìn. */
  | { kind: "recon"; resource: Good; armies: { name: string; tag: string | null; faction: Faction; soldiers: number; gathering: boolean; held: number }[] }
  | { kind: "gather"; resource: Good; amount: number; round: number; gems?: number; extra?: { material: Material; count: number } }
  /** Quà do quản trị viên tặng, hoặc nhận bằng mã quà (lúc đó có code, và items là các món ngoài tài nguyên và phút). */
  | { kind: "gift"; bag: Partial<Record<Resource, number>>; minutes: number; note: string; code?: string; items?: CouponItems }
  | { kind: "note"; text: string; showOnMap?: boolean }
  /** Thiên tai vừa ập tới trại, và tổng kết khi nó qua. outside: lính bị thương ở ngoài trại. */
  | { kind: "strike"; event: NatureEvent; level: number; blow: Blow; outside: number; exempt?: string }
  | { kind: "aftermath"; event: NatureEvent; after: Aftermath }
  /** Trận trùm vừa xong. share: phần máu đã đánh được. reward: null khi chưa đủ điều kiện hoặc đã nhận ở lượt trước. */
  | { kind: "boss"; boss: Boss; /** Trùm dạo. */ mini?: boolean; won: boolean; share: number; heard: boolean; points: number; part: BossPart; paid: boolean; reward: { bag: Partial<Record<Resource, number>>; minutes: number; shards: Record<Rarity, number>; /** Báo cáo cũ chưa có trang bị. */ gear?: BossGear; moveOrders?: number } | null }
);

export interface PlayerInfo {
  id: string;
  name: string;
  faction: Faction;
  origin: Origin;
  leader: Leader;
  camp: { x: number; y: number };
}

/**
 * Vật của người khác. Chỉ có vị trí và hướng trong vài giây tới,
 * không có điểm đến, để không lộ đường đi nằm dưới mây.
 */
export type Motion = [id: string, x: number, y: number, vx: number, vy: number, at: number, until: number];
export interface OtherEntity {
  id: string;
  /** cart: xe lương, xe thuốc. band: Đoàn Chạy Đói. outpost: doanh trại ngoài bản đồ. */
  kind: UnitKind | "camp" | "cart" | "band" | "outpost" | "wharf";
  cart?: { aid: Aid; region: Region };
  band?: { from: Region; sick: boolean };
  /** Doanh trại này dựng xong lúc nào. */
  readyAt?: number;
  /** Máu bến hoặc thuyền chở quân, từ 0 tới 1. */
  hull?: number;
  name: string;
  faction: Faction;
  tag: string | null;
  /** Trại này đang mang Dấu Bội Ước. */
  marked?: true;
  /** Binh chủng đông nhất trong đạo, để vẽ đúng hình. */
  look?: Troop;
  /** Tướng dẫn đạo này. */
  leader?: General;
  solo?: true;
  /** Đang đứng giữa đường chờ hồi sức, chưa đánh được vì vẫn đang trên đường. */
  halted?: true;
  x: number;
  y: number;
  vx: number;
  vy: number;
  at: number;
  until: number;
  /** Trận đang đánh, để người đứng xem cũng thấy hai bên và số quân. foeId: đạo bên kia. */
  duel?: { foeId: string; foe: Foe; since: number; until: number; battle: BattleView };
  /** Đạo đang đứng ở cửa ải: phần quân còn đứng và số lính bị thương, để người xung quanh thấy đạo đó mất máu. */
  siege?: { health: number; hurt: number };
  /** Máu (phần quân còn đứng) và thể lực của đạo, chỉ gửi cho người đang đánh đạo này. */
  vitals?: { health: number; vigor: Meter };
  /** Chỉ có ở trại: Bậc Trại, giờ hết được che chở, và trại có đang bị vây hay bị chiếm. */
  camp?: { marks: number; safeUntil: number; siege: SiegeView["stage"] | null };
}

/** pace: máy chủ chạy nhanh gấp bao nhiêu lần, chỉ khác 1 khi chơi thử. */
export type ServerMessage =
  | { t: "renamed"; name: string }
  | { t: "welcome"; now: number; player: PlayerInfo; units: OwnUnit[]; outposts: Outpost[]; wharf: Wharf | null; camp: CampState; reports: Report[]; pace: number; tuning: Tuning; crafts: CraftRules; supply: Supply; flames: FlameRules; events: EventSetting; /** Mã để mạng quảng cáo gửi kèm khi báo người này đã xem xong. */ adRef: string; /** Lúc máy chủ mở, để tính ngày thứ mấy của thế giới. */ openedAt: number; rings: Record<Ring, number>; regionalsAt: number; /** Lúc mùa này kết thúc. */ seasonEndsAt: number; nature: NatureView; spiral: SpiralView; bosses: BossesView; /** Các cửa ải phe mình đụng tới được. Rỗng khi máy chủ tắt cửa ải. */ passes: PassView[]; /** Các Bến Thuyền của phe mình. */ docks: { x: number; y: number }[]; /** Đã có mã khôi phục, để lấy lại trại khi quên mật khẩu. */ recoverable: boolean }
  /** Quản trị viên vừa đổi chỉ số trận. */
  | { t: "tuning"; tuning: Tuning }
  /** Quản trị viên vừa đổi cấu hình: giờ mở từng vành, giờ học được quân vùng và luật điểm nghề. */
  | { t: "opening"; openedAt: number; rings: Record<Ring, number>; regionalsAt: number; seasonEndsAt: number; crafts: CraftRules; supply: Supply; flames: FlameRules; events: EventSetting }
  /** Lịch thiên tai và tình trạng biển, gửi lại mỗi khi có gì đổi. */
  | { t: "nature"; nature: NatureView }
  /** Tình hình các vùng và những đoàn chạy đói mình biết, gửi lại mỗi khi có gì đổi. */
  | { t: "spiral"; spiral: SpiralView }
  /** Các trận trùm mình tham gia được và lịch trùm, gửi lại mỗi khi có gì đổi. */
  | { t: "bosses"; bosses: BossesView }
  /** Biển vừa rút khỏi một vành đất, hoặc vừa dâng lại. */
  | { t: "tide"; ring: Ring; out: boolean }
  | { t: "passes"; passes: PassView[] }
  | { t: "unit"; unit: OwnUnit }
  | { t: "unitGone"; id: string }
  | { t: "ferryTransfer"; transfer: FerryTransfer }
  /** Mọi doanh trại của mình, gửi lại mỗi khi có gì đổi. */
  | { t: "outposts"; outposts: Outpost[] }
  | { t: "wharf"; wharf: Wharf | null }
  | { t: "camp"; camp: CampState }
  | { t: "sites"; show: Site[]; hide: string[] }
  | { t: "report"; report: Report }
  /** Mỗi phần tử là [cx, cy, 100 byte loại đất dạng base64]. */
  | { t: "cells"; cells: [number, number, string][] }
  /** move: vật đã gửi đủ từ trước, lần này chỉ có hướng đi mới. */
  | { t: "others"; show: OtherEntity[]; hide: string[]; move?: Motion[] }
  /** Trại vừa dời chỗ. */
  | { t: "moved"; camp: { x: number; y: number } }
  | { t: "alliance"; state: AllyState | null }
  | { t: "alliances"; list: AllyListing[] }
  /** Trả lời lệnh tìm. id null: phần đất đã mở không có chỗ nào như vậy còn trống. Chỗ tìm thấy được gửi trước trong "sites". */
  | { t: "found"; level: number; good?: Good; id: string | null }
  /** Chuyện vừa xảy ra với liên minh, để hiện ngay. */
  | { t: "news"; news: AllyNews }
  /** Toàn bộ các cuộc vây có mặt mình hoặc liên minh mình. */
  | { t: "sieges"; sieges: SiegeView[]; tributes: TributeView[] }
  | { t: "flags"; show: FlagView[]; hide: string[] }
  /** Toàn bộ các dòng gần nhất khi mới vào hoặc vừa có thêm kênh. */
  | { t: "chat"; lines: ChatLine[] }
  /** Quản trị viên vừa xóa dòng này. */
  | { t: "unsaid"; id: string }
  /** Máy này sắp bị đăng xuất, kèm lý do để hiện cho người chơi. */
  | { t: "bye"; text: string }
  | { t: "groups"; groups: ChatGroup[]; blocked: { id: string; name: string }[] }
  | { t: "trade"; state: TradeState }
  | { t: "market"; list: TradeView[] }
  /** mine: dòng của mình, kể cả khi nằm ngoài các dòng đầu. total: số người hoặc số liên minh được xếp hạng. */
  | { t: "ranks"; board: RankBoard; faction: Faction | null; bracket: number; own: number | null; rows: RankRow[]; mine: RankRow | null; total: number;
      /** Giờ chốt khi hết mùa. Có thì bảng không đổi nữa. */
      closedAt?: number;
      /** Chỉ có ở bảng tuần: lúc chốt, và ba người đứng đầu tuần vừa rồi. own ở trên là nhóm của mình trong bảng tăng trưởng. */
      closesAt?: number; last?: { place: number; name: string; score: number }[] }
  | { t: "sendLimits"; chatUntil: number; feedbackUntil: number }
  | { t: "myFeedback"; items: MyFeedback[] }
  | { t: "result"; id: string; error: string | null }
  | { t: "devices"; count: number }
  | { t: "pong"; c: number; now: number };
