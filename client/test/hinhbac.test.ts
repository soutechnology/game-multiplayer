import { existsSync } from "node:fs";
import { expect, it } from "vitest";
import { TIERS, TROOPS } from "@game/shared";

it("mọi loại lính đều có hình riêng cho từng bậc, bậc 3 dùng hình chung", () => {
  const missing = TROOPS.flatMap((troop) => TIERS.filter((t) => t !== 3).map((t) => `${troop}_${t}`))
    .filter((name) => !existsSync(new URL(`../../assets/hinh_bac/${name}.webp`, import.meta.url)));
  expect(missing).toEqual([]);
});
