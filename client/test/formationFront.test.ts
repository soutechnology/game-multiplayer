import { expect, test } from "vitest";
import { formationFront } from "../src/game/formationFront.ts";

test("tướng đứng trước cả hàng lính khi đổi hướng hành quân", () => {
  const members = [{ x: 8, y: -15 }, { x: 27, y: 5 }, { x: -20, y: 12 }];
  for (const heading of [0, Math.PI / 2, Math.PI, -Math.PI / 2, Math.PI / 4]) {
    const along = ({ x, y }: { x: number; y: number }) => x * Math.cos(heading) + y * Math.sin(heading);
    expect(along(formationFront(members, heading, 24))).toBeCloseTo(Math.max(...members.map(along)) + 24);
  }
});
