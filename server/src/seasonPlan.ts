import {
  BOSS, BOSSES, RING, RINGS, SEASON_WEEKS, bossForecast, eventName, eventOf, forecast, seasonWeek, serverWeek,
  type SeasonPlan, type SeasonWeek, type Upcoming,
} from "@game/shared";
import type { World } from "./world.ts";

const SOON = 5;

/** Lịch cả mùa cho trang quản trị, tính từ cấu hình đang dùng bằng đúng các hàm mà game dùng. */
export function seasonPlan(world: World, now: number): SeasonPlan {
  const { openedAt, pace, settings } = world;
  const nature = settings.get("thien_tai");
  const spiral = settings.get("vong_xoay");
  const boss = settings.get("trum");
  const homes = spiral.bat ? spiral.lich_nha : undefined;
  const openings = [
    ...RINGS.map((r) => ({ at: world.sites.ringOpensAt[r], name: RING[r].name })),
    { at: world.regionalsAt, name: "quân vùng" },
  ].filter((o) => o.at > openedAt);

  const weeks = Array.from({ length: SEASON_WEEKS }, (_, i): SeasonWeek => {
    const week = i + 1;
    const event = nature.bat ? eventOf(week, openedAt, pace, nature.lich, homes) : null;
    return {
      week, disaster: event?.kind ?? null, storm: event?.storm ?? false,
      boss: (boss.bat && BOSSES.find((b) => BOSS[b].week === week)) || null,
      opens: openings.filter((o) => serverWeek(o.at, openedAt, pace) === week).map((o) => o.name),
    };
  });
  const upcoming: Upcoming[] = [
    ...(nature.bat ? forecast(now, openedAt, pace, nature.lich, SOON, homes).filter((e) => e.strikeAt > now).map((e) => ({ at: e.strikeAt, kind: "thien_tai" as const, name: eventName(e) })) : []),
    ...(boss.bat ? bossForecast(now, openedAt, pace, boss.gio, SOON * boss.gio.length).filter((s, i, all) => s.key !== all[i - 1]?.key).map((s) => ({ at: s.at, kind: "trum" as const, name: BOSS[s.boss].name })) : []),
    ...openings.filter((o) => o.at > now).map((o) => ({ at: o.at, kind: "mo_cua" as const, name: `Mở ${o.name}` })),
  ];
  return {
    day: Math.floor(world.ageDays(now)) + 1, week: seasonWeek(Math.max(1, serverWeek(now, openedAt, pace))), weeks,
    upcoming: upcoming.sort((a, b) => a.at - b.at).slice(0, SOON),
  };
}
