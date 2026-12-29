import { expect, test } from "vitest";
import type { FerryTransfer } from "@game/shared";
import { ferryTransferFrame } from "../src/game/ferryTransfer.ts";

const board: FerryTransfer = {
  kind: "board", branch: "sao_vot", unitId: "test",
  from: { x: 4.5, y: 2.5 }, to: { x: 8.5, y: 4.5 },
};

test("lính đi từ bờ và khuất vào thuyền", () => {
  expect(ferryTransferFrame(board, 0)).toMatchObject({ ...board.from, alpha: 1 });
  expect(ferryTransferFrame(board, .5)).toMatchObject({ x: 6.5, y: 3.5 });
  expect(ferryTransferFrame(board, 2)).toMatchObject({ ...board.to, alpha: 0 });
});

test("lính hiện dần từ thuyền và dừng ở vị trí đổ bộ", () => {
  const land: FerryTransfer = { ...board, kind: "land", from: board.to, to: board.from };
  expect(ferryTransferFrame(land, -1)).toMatchObject({ ...land.from, alpha: 0 });
  expect(ferryTransferFrame(land, 1)).toMatchObject({ ...land.to, alpha: 1, scale: 1 });
});
