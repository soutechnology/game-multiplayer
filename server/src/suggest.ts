import {
  BATTLE_STATS, SHARE_RANGE, STAT_RANGE, battleVerdict, fight, readTuning,
  type BattleGroup, type BattleSide, type Ground, type Shift, type SuggestTarget, type Suggestion, type Tuning,
} from "@game/shared";
import { sql } from "kysely";
import type { LoggedArmy } from "./battleLog.ts";
import { turns } from "./battleStats.ts";
import type { Db } from "./db.ts";

const DAY = 86_400_000;
/** Chỉ đánh lại chừng này trận mới nhất, đủ để kết luận mà không bắt người quản trị chờ. */
const MAX_FIGHTS = 5_000;
/** Đánh lại từng này trận thì nhường máy cho người chơi một nhịp. */
const BATCH = 50;
/** Bên khác đổi tỉ lệ thắng từ mức này thì mới đáng kể ra. */
const NOTABLE = 0.03;
const STEPS = [0.03, 0.06, 0.09, 0.12, BATTLE_STATS.step];

interface Fought {
  ground: Ground | null;
  won: boolean;
  attacker: LoggedArmy;
  defender: LoggedArmy;
  turns: { seat: 0 | 1; group: BattleGroup; key: string; player: string }[];
}
interface Tally { even: number; won: number; players: Set<string> }

const sideOf = ({ troops, lead, hungry, power, first, hold }: LoggedArmy): BattleSide => ({ troops, hungry, power, first, hold, ...(lead && { lead }) });
/** null: trận có loại quân hay tướng đã bỏ khỏi game nên không đánh lại được. */
function replay(f: Fought, t: Tuning): boolean | null {
  try {
    return fight(sideOf(f.attacker), sideOf(f.defender), f.ground ?? undefined, t).won;
  } catch {
    return null;
  }
}
async function replayAll(fights: readonly Fought[], t: Tuning): Promise<(boolean | null)[]> {
  const results: (boolean | null)[] = [];
  for (const f of fights) {
    if (results.length % BATCH === BATCH - 1) await new Promise(setImmediate);
    results.push(replay(f, t));
  }
  return results;
}

function tally(fights: readonly Fought[], won: readonly boolean[], group: BattleGroup): Map<string, Tally> {
  const all = new Map<string, Tally>();
  fights.forEach((f, i) => {
    for (const turn of f.turns) {
      if (turn.group !== group) continue;
      const row = all.get(turn.key) ?? { even: 0, won: 0, players: new Set() };
      all.set(turn.key, row);
      row.even++;
      row.players.add(turn.player);
      if (won[i] === (turn.seat === 0)) row.won++;
    }
  });
  return all;
}
const rate = ({ won, even }: Tally) => won / even;
/** Cả nhóm xa mức một nửa tới đâu, để không chữa một loại mà làm hỏng loại khác. */
const unevenness = (rows: Map<string, Tally>) => [...rows.values()].filter((r) => r.even >= BATTLE_STATS.fights).reduce((n, r) => n + (rate(r) - 0.5) ** 2, 0);

const read = (t: Tuning, path: string) => path.split(".").reduce<unknown>((o, k) => (o as Record<string, unknown>)[k], t) as number;
function write(t: Tuning, path: string, value: number): Tuning {
  const next = structuredClone(t);
  const keys = path.split(".");
  const last = keys.pop()!;
  (keys.reduce<unknown>((o, k) => (o as Record<string, unknown>)[k], next) as Record<string, number>)[last] = value;
  return next;
}

/** Từng số mới sẽ thử: chỉ đổi một chỉ số, tăng khi đang yếu và giảm khi đang mạnh. */
function trials({ theo, ma }: SuggestTarget, live: Tuning, sign: 1 | -1): { path: string; from: number; to: number }[] {
  const knobs = theo === "quan"
    ? (["attack", "hp"] as const).map((k) => ({ path: `branch.${ma}.${k}`, range: STAT_RANGE[k], digits: 1 }))
    : [{ path: `leader.${ma}.power`, range: SHARE_RANGE, digits: 3 }];
  return knobs.flatMap(({ path, range: [min, max], digits }) => {
    const from = read(live, path);
    const values = new Set(STEPS.map((s) => Math.min(max, Math.max(min, Number((from * (1 + sign * s)).toFixed(digits))))));
    return [...values].filter((to) => to !== from).map((to) => ({ path, from, to }));
  });
}

/**
 * Đánh lại những trận ngang sức thật bằng nhiều con số khác nhau rồi chọn số làm cả nhóm đều nhất.
 * Chỉ dùng trận của bản đang áp dụng: vừa chỉnh xong mà chưa có trận mới thì không gợi ý chồng thêm.
 */
export async function suggest(db: Db, target: SuggestTarget, days: number, now = Date.now()): Promise<Suggestion> {
  const { theo, ma } = target;
  const saved = await db.selectFrom("tunings").select(["id", "body"]).orderBy("id", "desc").limit(1).executeTakeFirst();
  const version = saved?.id ?? 0;
  const live = readTuning(saved?.body ?? {});
  const { rows } = await db.transaction().setAccessMode("read only").execute(async (tx) => {
    await sql`set local jit = off`.execute(tx);
    return sql<Fought>`
    ${turns(new Date(now - days * DAY), false)}, picked as (
      select id, jsonb_agg(jsonb_build_object('seat', seat, 'group', "group", 'key', key, 'player', player)) as turns
      from turns where even and tuning = ${version} group by id
    )
    select b.ground, b.won, b.attacker, b.defender, p.turns from picked p join battle_log b using (id) order by b.at desc limit ${MAX_FIGHTS}`.execute(tx);
  });
  // Trận đánh lại không ra đúng kết quả đã ghi là trận của luật cũ, không dùng để đoán được.
  const replayed = await replayAll(rows, live);
  const fights = rows.filter((f, i) => replayed[i] === f.won);
  const real = fights.map((f) => f.won);
  const base = tally(fights, real, theo);
  const mine = base.get(ma);
  const even = mine?.even ?? 0;
  const verdict = mine ? battleVerdict({ even, won: mine.won, players: mine.players.size }) : "it";
  if (!mine || verdict === "it" || verdict === "can_bang") return { version, even, state: verdict === "can_bang" ? "can_bang" : "it" };

  const has = ({ troops, lead }: LoggedArmy) => (theo === "quan" ? Object.keys(troops).some((key) => key.startsWith(`${ma}:`)) : lead?.chief.id === ma);
  const touched = fights.flatMap((f, i) => (has(f.attacker) || has(f.defender) ? [i] : []));
  let best: { path: string; from: number; to: number; rows: Map<string, Tally> } | null = null;
  let least = unevenness(base);
  for (const trial of trials(target, live, verdict === "manh" ? -1 : 1)) {
    const results = await replayAll(touched.map((i) => fights[i]!), write(live, trial.path, trial.to));
    const won = [...real];
    touched.forEach((i, n) => { won[i] = results[n] ?? real[i]!; });
    const after = tally(fights, won, theo);
    const score = unevenness(after);
    if (score < least && Math.abs(rate(after.get(ma)!) - 0.5) < Math.abs(rate(mine) - 0.5)) [best, least] = [{ ...trial, rows: after }, score];
  }
  if (!best) return { version, even, state: "khong_ra" };
  const others: Shift[] = [...base].flatMap(([key, was]) => {
    const [before, after] = [rate(was), rate(best.rows.get(key)!)];
    return key !== ma && was.even >= BATTLE_STATS.fights && Math.abs(after - before) >= NOTABLE ? [{ key, before, after }] : [];
  }).sort((a, b) => Math.abs(b.after - b.before) - Math.abs(a.after - a.before));
  return { version, even, state: "goi_y", path: best.path, from: best.from, to: best.to, before: rate(mine), after: rate(best.rows.get(ma)!), others };
}
