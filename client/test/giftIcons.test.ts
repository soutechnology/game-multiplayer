import { existsSync } from "node:fs";
import { COUPON_CHOICES } from "@game/shared";
import { expect, test } from "vitest";
import { giftPicture } from "../src/ui/GiftNotice.tsx";

test("Mọi món quà đều có ảnh trong game", () => {
  for (const { id } of COUPON_CHOICES) {
    const src = giftPicture(id);
    expect(existsSync(new URL(`../../assets${src}`, import.meta.url)), id).toBe(true);
  }
});
