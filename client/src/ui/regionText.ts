import { DISASTER, REGION, type NatureEvent, type Region } from "@game/shared";

/** Từng loại thiên tai của đợt này rơi vào những vùng nào, nặng đứng trước. */
export function hitsText({ regions = {} }: Pick<NatureEvent, "regions">): string[] {
  const groups = new Map<string, { level: number; names: string[] }>();
  for (const [region, { kind, level }] of Object.entries(regions) as [Region, NonNullable<(typeof regions)[Region]>][]) {
    const title = `${DISASTER[kind].name} cấp ${level}`;
    const group = groups.get(title) ?? { level, names: [] };
    group.names.push(REGION[region].name);
    groups.set(title, group);
  }
  return [...groups].sort(([, a], [, b]) => b.level - a.level).map(([title, { names }]) => `${title}: ${names.join(", ")}`);
}
