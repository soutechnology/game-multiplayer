import type { Breather } from "./geometry.ts";
import { gearShare, returnGear } from "./gear.ts";
import { BOND, type Bag, type General } from "./balance.ts";
import { addTroops, countTroops, tripsToBag, wardCapacity, type CampState, type Troops } from "./camp.ts";
import { campRow } from "./craft.ts";
import { supply } from "./supply.ts";
import { bondOf, type Lead } from "./leaders.ts";
import type { Army } from "./protocol.ts";

const HOUR = 3_600_000;

/**
 * Sức quân, máu tướng và doanh trại ngoài bản đồ. Mọi con số là ước đoán, chờ chơi thử để chỉnh.
 * Vùng rìa an toàn: tướng thua thì mất máu nhưng không chết. Tướng chỉ chết ở vùng giữa, và chỉ khi đã trọng thương từ trước trận.
 */
export const VIGOR = {
  /** Đi mất theo ô, đánh mất theo giây. Đứng yên thì hồi theo giây, nghỉ trong doanh trại hồi gấp đôi. Giây là giây thật, không theo tốc độ máy chủ. */
  perTile: 1, fightPerSecond: 1, idlePerSecond: 1, restPerSecond: 2,
  /** Đang đi mà cạn sức thì đứng lại tại ô đó, hồi lên mức này rồi mới đi tiếp. */
  resume: 20,
  /** Dưới tired thì mỏi, dưới spent thì kiệt sức: đánh yếu đi, và kiệt sức thì số lính chết hẳn nhân lên. */
  tired: 50, spent: 20, tiredPower: 0.9, spentPower: 0.8, spentDead: 2,
  /** Đánh tiếp ở vùng giữa mà còn mang theo người bị thương thì mỗi trận chừng này phần của họ không qua khỏi. */
  dragged: 0.25,
} as const;
export const LEADER_HP = {
  max: 100,
  /** Từ mức này trở xuống là trọng thương: ở trại thì chưa ra trận được, ở vùng giữa mà đánh nữa thì có thể chết. */
  grave: 35,
  /** Mất sau mỗi trận ở vùng giữa: thắng hoặc thua, cộng thêm theo phần quân gục. Phó tướng mất ít hơn. */
  win: 5, lose: 15, fallen: 50, deputy: 0.5,
  /** Thua ở vùng rìa an toàn. */
  safeLose: 40,
  homePerHour: 25, campPerHour: 15,
} as const;
export const OUTPOST = {
  minutes: 10, trips: 0.5, share: { go: 0.7, luong: 0.3 } as Partial<Bag>,
  /** Nhổ trại thì lấy lại chừng này phần vật liệu. */
  refund: 0.5,
  /** Mỗi giờ chừng này phần sức chứa của đạo được chữa lành. */
  healPerHour: 0.1,
  /** Mỗi doanh trại đã dựng xong cộng thêm chừng này phần số giường của Lều Lá Thuốc cho người bị thương của đạo về trại chính. */
  beds: 0.5,
  /** Lính gục xa hơn chừng này ô tính từ trại chính và mọi doanh trại của mình thì không ai cứu được. */
  reach: 60,
  /** Cách doanh trại khác, trại và cờ ít nhất chừng này ô. */
  gap: 5,
  /** Và cách mỏ, bãi, bầy thú hơn chừng này ô. */
  siteGap: 2,
  vision: 14,
  /** Quân nghỉ trong doanh trại đánh trả mạnh hơn chừng này. */
  guard: 0.1,
} as const;

// ------------------------------------------------------------------ Thước đo tự chạy theo giờ

/** Một mức từ 0 đến 100 tự tăng giảm. Chỉ ghi mức lúc `at` và tốc độ mỗi giờ, nên máy chủ và client tính ra cùng một số. */
export interface Meter { value: number; at: number; rate: number }
export const fullMeter = (at: number): Meter => ({ value: 100, at, rate: 0 });
export const meterAt = ({ value, at, rate }: Meter, now: number, pace: number): number =>
  Math.max(0, Math.min(100, value + (rate * Math.max(0, now - at) * pace) / HOUR));
/** Đổi tốc độ từ lúc `from`, phần đã tính tới bây giờ giữ nguyên. */
export const steer = (g: Meter, rate: number, now: number, pace: number, from = now): Meter =>
  (g.rate === rate ? g : { value: meterAt(g, now, pace), at: Math.max(now, from), rate });
const drop = (g: Meter, by: number, now: number, pace: number, floor = 0): Meter =>
  ({ value: Math.max(floor, meterAt(g, now, pace) - by), at: Math.max(now, g.at), rate: g.rate });

// ------------------------------------------------------------------ Sức quân

export const VIGOR_NAME = { fresh: "Khỏe", tired: "Mỏi", spent: "Kiệt sức" } as const;
export type VigorState = keyof typeof VIGOR_NAME;
export const vigorState = (value: number): VigorState => (value < VIGOR.spent ? "spent" : value < VIGOR.tired ? "tired" : "fresh");
/** Nhân vào sức đánh. */
export const vigorPower = (value: number): number => ({ fresh: 1, tired: VIGOR.tiredPower, spent: VIGOR.spentPower })[vigorState(value)];
/** Đạo đang làm gì. march: tốc độ đang đi, số ô mỗi giây. */
export interface Exertion { march?: number; fighting?: boolean; resting?: boolean; /** Nét riêng làm hồi sức nhanh hơn, 1 là bình thường. */ recover?: number }
/** Thể lực đổi bao nhiêu mỗi giờ chơi. Chia cho tốc độ máy chủ vì meterAt nhân lại. */
export const vigorRate = ({ march, fighting, resting, recover = 1 }: Exertion, pace = 1): number => {
  const perSecond = march ? -march * VIGOR.perTile * supply().met_di
    : fighting ? -VIGOR.fightPerSecond : (resting ? VIGOR.restPerSecond : VIGOR.idlePerSecond) * supply().hoi_suc * recover;
  return (perSecond * 3_600) / pace;
};
/** Với sức đang còn thì đi được mấy ô mới phải dừng, dừng bao lâu. */
export const breatherFor = (vigor: number, recover = 1): Breather => {
  const perTile = VIGOR.perTile * supply().met_di;
  return { first: vigor / perTile, every: VIGOR.resume / perTile, ms: (VIGOR.resume / (VIGOR.idlePerSecond * supply().hoi_suc * recover)) * 1_000 };
};
/** Trận xong: thể lực dừng ở mức lúc hết trận, máy chủ xử lý muộn cũng không trừ thêm. */
export const tireArmy = (army: Army, now: number, pace: number): void => {
  const { task } = army;
  const end = (task.kind === "fight" || task.kind === "duel") && task.until !== null ? Math.min(now, task.until) : now;
  army.vigor = { value: meterAt(army.vigor, end, pace), at: now, rate: 0 };
};

const healPerMs = (camp: CampState, pace: number): number => (campRow(camp).capacity * OUTPOST.healPerHour * supply().chua_trai * pace) / HOUR;

/** Quân đang nghỉ trong doanh trại đã dựng xong: người bị thương lành dần rồi quay về hàng. */
export function tendWounded(army: Army, camp: CampState, now: number, pace: number): void {
  const { task, wounded } = army;
  if (task.kind !== "rest" || task.since === null || task.since >= now) return;
  const perMs = healPerMs(camp, pace);
  const hurt = countTroops(wounded);
  const able = Math.floor((now - task.since) * perMs);
  if (hurt <= able) {
    addTroops(army.troops, wounded);
    army.wounded = {};
    task.since = now;
    return;
  }
  if (able <= 0) return;
  const healed: Troops = {};
  let left = able;
  for (const [key, count] of Object.entries(wounded)) {
    const n = Math.min(left, count);
    if (n > 0) healed[key] = n;
    left -= n;
  }
  addTroops(army.wounded, healed, -1);
  addTroops(army.troops, healed);
  // Phần lẻ chưa đủ một người thì để dành cho lần sau.
  task.since += able / perMs;
}
/** Còn bao nhiêu mili giây nữa thì mọi người bị thương trong đạo lành hết. */
export const healTime = (hurt: number, camp: CampState, pace: number): number => hurt / healPerMs(camp, pace);
/** Máy chủ tự ghi phần vừa lành: khi cả đạo lành hết, hoặc đã có người lành và lần ghi trước cách đây vài giây. */
export function healDue({ task, wounded }: Army, camp: CampState, now: number, pace: number): boolean {
  if (task.kind !== "rest" || task.since === null) return false;
  const hurt = countTroops(wounded);
  const able = Math.floor((now - task.since) * healPerMs(camp, pace));
  return hurt > 0 && (able >= hurt || (able >= 1 && now - task.since >= 5_000));
}
/** Số giường một doanh trại ngoài cộng thêm. */
export const outpostBeds = (camp: CampState): number => Math.floor(wardCapacity(camp) * OUTPOST.beds * supply().giuong_trai);

// ------------------------------------------------------------------ Máu tướng

export const leaderHp = (camp: CampState, general: General, now: number, pace: number): number => {
  const own = camp.leaders.owned[general];
  return own ? meterAt(own.hp, now, pace) : 0;
};
export const isGrave = (hp: number): boolean => hp <= LEADER_HP.grave;

export interface Toll { /** Tử trận. */ dead: General[]; /** Vừa trọng thương sau trận này. */ grave: General[] }
/**
 * Trừ máu các tướng dẫn quân sau một trận. war: trận ở vùng giữa. share: phần quân gục.
 * solo: tướng đi một mình, tự lãnh đòn nên trận nào cũng mất máu, đúng bằng phần máu tụt trong trận.
 * Người chưa trọng thương trước trận thì luôn còn sống sau trận đó, nên không ai mất tướng mà chưa được báo trước.
 */
export function hurtLeaders(camp: CampState, lead: Lead | undefined, battle: { won: boolean; share: number; war: boolean; solo: boolean; /** Quân lúc vào trận, để biết có quân ruột che cho tướng không. */ troops?: Troops }, now: number, pace: number): Toll {
  const toll: Toll = { dead: [], grave: [] };
  if (!lead || (!battle.war && battle.won && !battle.solo)) return toll;
  const flat = battle.war ? (battle.won ? LEADER_HP.win : LEADER_HP.lose) + LEADER_HP.fallen * battle.share : LEADER_HP.safeLose;
  for (const [general, part] of [[lead.chief, 1], [lead.deputy, LEADER_HP.deputy]] as const) {
    const own = general && camp.leaders.owned[general];
    if (!general || !own) continue;
    const hp = meterAt(own.hp, now, pace);
    const wasGrave = isGrave(hp);
    const harm = battle.solo ? hp * battle.share + (battle.war && !battle.won ? LEADER_HP.lose : 0) : flat;
    const guard = battle.troops && bondOf(general, battle.troops) === "ruot" ? 1 - BOND.hurt : 1;
    const charm = general === lead.chief ? 1 - gearShare(camp.leaders.gear.worn[general], "bua") : 1;
    own.hp = drop(own.hp, harm * part * guard * charm, now, pace, battle.war && wasGrave ? 0 : 1);
    if (own.hp.value <= 0) {
      returnGear(camp, general);
      delete camp.leaders.owned[general];
      camp.leaders.fallen[general] = { level: own.level, at: now };
      toll.dead.push(general);
    } else if (!wasGrave && isGrave(own.hp.value)) toll.grave.push(general);
  }
  return toll;
}
/** Tướng còn sống để dẫn tiếp. Tướng chính mất thì phó tướng lên thay. */
export function leadAfter(lead: Lead, dead: readonly General[]): Lead | undefined {
  const [chief, deputy] = [lead.chief, lead.deputy].filter((g): g is General => g !== undefined && !dead.includes(g));
  return chief && { chief, ...(deputy && { deputy }) };
}

// ------------------------------------------------------------------ Doanh trại

/** readyAt: dựng xong lúc nào. */
/** sea: trại nổi dựng trên mặt nước, chỉ thuyền tới được. */
export interface Outpost { id: string; x: number; y: number; readyAt: number; sea?: true }
/** Chỗ này có đưa được người bị thương về không. bases: trại chính và các doanh trại đã dựng xong. */
export const inReach = (x: number, y: number, bases: readonly { x: number; y: number }[]): boolean =>
  bases.some((b) => Math.hypot(b.x - x, b.y - y) <= OUTPOST.reach * supply().tam_cuu);
export const outpostCost = (camp: CampState): Partial<Bag> => tripsToBag(camp, OUTPOST.trips, OUTPOST.share);
export const outpostRefund = (camp: CampState): Partial<Bag> =>
  Object.fromEntries(Object.entries(outpostCost(camp)).map(([r, n]) => [r, Math.floor(n * OUTPOST.refund)]));
