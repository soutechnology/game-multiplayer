import {
  GEAR, GEAR_KINDS, GRADES, GRADE_NAME, BATTLE_KINDS, BATTLE_KIND_NAME, BEAST, BEASTS, BRANCH, GENERAL, GENERALS, LAND_KEYS, LEAD_KEYS, ORDER_BEATS, POWER_RANGE, RULE_KEYS, RULE_RANGE, SHARE_RANGE, SPEED_RANGE, type RuleKey, TROOPS, isFlyer, isShip, type Troop, STAT_KEYS, STAT_NAME, STAT_RANGE, TIERS, TIER_RANGE, TIME_RANGE, TuningBody, fight,
  type BattleTime, type LandKey, type LeadKey, type Tuning,
} from "@game/shared";

/** Mỗi ô nhập là một đường dẫn như "branch.vach_da.attack", giữ nguyên chữ đang gõ. */
export type Draft = Record<string, string>;

export const TIME_NAME: Record<keyof BattleTime, string> = { beat: "Mỗi nhịp", min: "Ngắn nhất", max: "Dài nhất" };
export const TIME_KEYS = ["beat", "min", "max"] as const;

export const LEAD_NAME: Record<LeadKey, string> = { own: "Sở trường với quân ruột", kin: "Sở trường với loại khác cùng quân chủng", land: "Quen đất", pair: "Phần sở trường của phó tướng", cap: "Trần tổng ba kỹ năng" };
export const LAND_NAME: Record<LandKey, string> = { home: "Trên đất của mình, mạnh thêm", away: "Ở đất khác, yếu đi", own: "Lính riêng của phe trên đất của mình, mạnh thêm" };

export const RULE_NAME: Record<RuleKey, string> = {
  counter: "Đánh trúng loại mình khắc, mạnh thêm (%)", ground: "Đất hợp thì mạnh thêm, đất kỵ thì yếu đi (%)", season: "Mùa Xuân cộng trừ (%)",
  breakAt: "Vỡ trận khi quân còn lại (%)", maxBeats: "Số nhịp tối đa của một trận", crew: "Số đạo tối đa cùng đánh hội đồng một mục tiêu",
};

/** percent: trong game lưu phần đơn vị, ở ô nhập ghi phần trăm. */
interface Field { name: string; range: readonly [number, number]; percent?: true }
const share = (name: string): Field => ({ name, range: SHARE_RANGE.map((n) => n * 100) as [number, number], percent: true });
/** Tên người đọc được và khoảng cho phép của từng ô. */
export const FIELDS: ReadonlyMap<string, Field> = new Map<string, Field>([
  ...TROOPS.flatMap((b) => STAT_KEYS.map((k) => [`branch.${b}.${k}`, { name: `${BRANCH[b].name}, ${STAT_NAME[k].toLowerCase()}`, range: STAT_RANGE[k] }] as const)),
  ...BEASTS.flatMap((b) => STAT_KEYS.map((k) => [`beast.${b}.${k}`, { name: `${BEAST[b].name}, ${STAT_NAME[k].toLowerCase()}`, range: STAT_RANGE[k] }] as const)),
  ...TIERS.map((t) => [`tier.${t}`, { name: `Hệ số bậc ${t}`, range: TIER_RANGE }] as const),
  ...TIERS.map((t) => [`power.${t}`, { name: `Lực chiến một lính bậc ${t}`, range: POWER_RANGE }] as const),
  ...TROOPS.map((b) => [`speed.${b}`, { name: `${BRANCH[b].name}, tốc độ đi`, range: SPEED_RANGE }] as const),
  ...RULE_KEYS.map((k): [string, Field] => [`rules.${k}`, k === "maxBeats" || k === "crew" ? { name: RULE_NAME[k], range: RULE_RANGE[k] }
    : { name: RULE_NAME[k], range: RULE_RANGE[k].map((n) => n * 100) as [number, number], percent: true }]),
  ...BATTLE_KINDS.flatMap((k) => TIME_KEYS.map((t) => [`time.${k}.${t}`, { name: `${BATTLE_KIND_NAME[k]}, ${TIME_NAME[t].toLowerCase()}`, range: TIME_RANGE[t] }] as const)),
  ...GENERALS.flatMap((g) => [
    [`leader.${g}.power`, share(`${GENERAL[g].order} của ${GENERAL[g].name}, sức (%)`)],
    [`leader.${g}.beats`, { name: `${GENERAL[g].order} của ${GENERAL[g].name}, số nhịp`, range: ORDER_BEATS }],
  ] as [string, Field][]),
  ...LEAD_KEYS.map((k) => [`lead.${k}`, share(`${LEAD_NAME[k]} (%)`)] as const),
  ...LAND_KEYS.map((k) => [`land.${k}`, share(`Quân vùng. ${LAND_NAME[k]} (%)`)] as const),
  ...GEAR_KINDS.flatMap((k) => GRADES.map((g) => [`gear.${k}.${g}`, share(`${GEAR[k].name} ${GRADE_NAME[g]} (%)`)] as const)),
]);

const at = (tuning: Tuning, path: string) => path.split(".").reduce<unknown>((o, k) => (o as Record<string, unknown>)[k], tuning) as number;
/** Làm tròn để số như 14,199999 không hiện ra ô nhập. */
const tidy = (n: number) => Math.round(n * 1_000) / 1_000;
export const toDraft = (tuning: Tuning): Draft => Object.fromEntries([...FIELDS.keys()].map((path) => [path, inCell(path, at(tuning, path))]));

/** Đổi một số trong Tuning sang chữ của ô nhập. */
export const inCell = (path: string, value: number) => String(tidy(value * (FIELDS.get(path)!.percent ? 100 : 1)));

export const isBad = (path: string, text: string) => {
  const [min, max] = FIELDS.get(path)!.range;
  return text.trim() === "" || !(Number(text) >= min && Number(text) <= max);
};

/** null khi còn ô chưa hợp lệ. */
export function fromDraft(draft: Draft): { tuning: Tuning; error: null } | { tuning: null; error: string } {
  for (const [path, { name, range }] of FIELDS) {
    if (isBad(path, draft[path]!)) return { tuning: null, error: `${name}: hãy nhập số từ ${range[0].toLocaleString("vi-VN")} đến ${range[1].toLocaleString("vi-VN")}.` };
  }
  const tuning: Record<string, unknown> = {};
  for (const path of FIELDS.keys()) {
    const keys = path.split(".");
    const last = keys.pop()!;
    const home = keys.reduce((o, k) => (o[k] ??= {}) as Record<string, unknown>, tuning);
    home[last] = Number(draft[path]) / (FIELDS.get(path)!.percent ? 100 : 1);
  }
  const parsed = TuningBody.safeParse(tuning);
  return parsed.success ? { tuning: parsed.data as Tuning, error: null } : { tuning: null, error: parsed.error.issues[0]!.message };
}

export const changesOf = (from: Draft, to: Draft) => [...FIELDS].filter(([path]) => Number(from[path]) !== Number(to[path]))
  .map(([path, { name }]) => ({ path, name, before: Number(from[path]), after: Number(to[path]) }));

/** Hai loại này không bao giờ gặp nhau trong trận: một bên là thuyền, bên kia là quân bộ. */
export const forceClash = (a: Troop, b: Troop): boolean => (isShip(a) && !isShip(b) && !isFlyer(b)) || (isShip(b) && !isShip(a) && !isFlyer(a));

/** Các cặp quân cùng bậc, cùng số lượng mà đánh hết số nhịp vẫn chưa bên nào vỡ. */
export function stalemates(tuning: Tuning): string[] {
  const found: string[] = [];
  TROOPS.forEach((a, i) => {
    for (const b of TROOPS.slice(i)) {
      // Thuyền và quân bộ không đánh nhau. Quân bay thì đánh được cả hai.
      if (forceClash(a, b)) continue;
      const { history } = fight({ troops: { [`${a}:1`]: 1_000 } }, { troops: { [`${b}:1`]: 1_000 } }, undefined, tuning);
      const [left, right] = history.at(-1)!;
      if (Math.min(left, right) > 1_000 * tuning.rules.breakAt) found.push(a === b ? `${BRANCH[a].name} với chính nó` : `${BRANCH[a].name} với ${BRANCH[b].name}`);
    }
  });
  return found;
}
