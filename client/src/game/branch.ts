import { parseTroop, soloRole, type General, type Troops } from "@game/shared";

/** Binh chủng đông nhất quyết định hình của cả đạo. */
export function mainBranch(troops: Troops, wounded: Troops, chief?: General): string {
  const all = { ...wounded, ...troops };
  const [first] = Object.keys(all).sort((a, b) => all[b]! - all[a]!);
  return first ? parseTroop(first).branch : chief ? soloRole(chief) : "vach_da";
}
