import { BATTLE_STATS, PEOPLE, TIER, TIERS, type BattleRow, type BattleSides, type BattleStats } from "@game/shared";
import { sql } from "kysely";
import type { Db } from "./db.ts";

const DAY = 86_400_000;
const stats = sql`array[${sql.join(TIERS.map((t) => sql`${TIER[t].stat}::float8`))}]`;

/**
 * Mỗi trận tách thành từng lượt của từng bên theo loại quân, tướng và phe, kèm lượt đó có ngang sức không.
 * Sức một bên là số lính nhân hệ số bậc nhân căn bậc hai của hệ số sức đánh, đúng với cách fight() tính: sức đánh gấp 4 thì bằng đông gấp đôi.
 * Tướng đi một mình không tính được theo cách này nên trận đó không bao giờ là ngang sức.
 */
export const turns = (since: Date, beast: boolean) => sql`with fights as (
  select id, tuning, won, attacker, defender from battle_log where at >= ${since} and (kind = 'beast') = ${beast}
), seats as (
  select id, tuning, 0 as seat, won, attacker as side from fights union all select id, tuning, 1, not won, defender from fights
), sized as (
  select s.id, s.tuning, s.seat, s.won, s.side->>'player' as player, s.side->>'faction' as faction, s.side->'lead'->'chief'->>'id' as chief,
    (s.side->>'left')::float8 as remain, (s.side->>'start')::float8 as start,
    case when a.top >= a.heads * ${BATTLE_STATS.main}::float8 then a.branch end as branch,
    a.might * sqrt(coalesce((s.side->>'power')::float8, 1) * case when (s.side->>'hungry')::boolean then ${1 - PEOPLE.hungryWeakness}::float8 else 1 end) as might
  from seats s cross join lateral (
    select sum(n) as heads, max(n) as top, (array_agg(branch order by n desc, branch))[1] as branch, sum(might) as might from (
      select split_part(key, ':', 1) as branch, sum(value::float8) as n, sum(value::float8 * (${stats})[split_part(key, ':', 2)::int]) as might
      from jsonb_each_text(s.side->'troops') group by 1
    ) as by_branch
  ) as a
), turns as (
  select me.id, me.seat, me.tuning, me.won, me.player, g.name as "group", g.key,
    coalesce(me.might <= foe.might * ${BATTLE_STATS.even}::float8 and foe.might <= me.might * ${BATTLE_STATS.even}::float8, false) and g.key is distinct from g.foe as even,
    1 - me.remain / nullif(me.start, 0) as lost
  from sized me join sized foe on foe.id = me.id and foe.seat <> me.seat
  cross join lateral (values ('quan', me.branch, foe.branch), ('tuong', me.chief, foe.chief), ('phe', me.faction, foe.faction)) as g(name, key, foe)
  where me.player is not null and g.key is not null
)`;

/** Gộp sổ trận theo loại quân chính, chủ tướng và phe. */
export async function battleStats(db: Db, sides: BattleSides, days: number, now = Date.now()): Promise<BattleStats> {
  const beast = sides === "thu";
  const since = new Date(now - days * DAY);
  const { rows } = await db.transaction().setAccessMode("read only").execute(async (tx) => {
    // Câu này nhiều phép tính nhỏ: để PostgreSQL biên dịch trước thì riêng việc biên dịch đã lâu gấp mấy lần chạy.
    await sql`set local jit = off`.execute(tx);
    return sql<BattleRow>`
    ${turns(since, beast)}
    select tuning, "group", key, count(*)::int as fights, (count(*) filter (where even))::int as even, (count(distinct player) filter (where even))::int as players,
      (count(*) filter (where even and won))::int as won, coalesce(avg(lost) filter (where even), 0)::float8 as lost
    from turns group by grouping sets (("group", key, tuning), ("group", key)) order by fights desc, key`.execute(tx);
  });
  const versions = await db.selectFrom("battle_log").select(["tuning as version", (eb) => eb.fn.countAll<string>().as("fights")])
    .where("at", ">=", since).where("kind", beast ? "=" : "<>", "beast").groupBy("tuning").orderBy("tuning", "desc").execute();
  const counted = versions.map((v) => ({ version: v.version, fights: Number(v.fights) }));
  return { total: counted.reduce((n, v) => n + v.fights, 0), versions: counted, rows };
}
