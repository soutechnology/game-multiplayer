import { expect, test } from "vitest";
import { PAIR_SLOT_MARKS, newCamp, pairSlots, pairsBlocked, type CampState } from "@game/shared";

const campAt = (marks: number) => {
  const camp: CampState = newCamp(0, "moc_khe", "kieu_thanh_moc");
  camp.craft.ranks.hai_luom = marks;
  return camp;
};

test("số ô cặp tướng mở dần theo Bậc Trại", () => {
  expect(pairSlots(campAt(0))).toBe(1);
  PAIR_SLOT_MARKS.forEach((marks, i) => {
    expect(pairSlots(campAt(marks))).toBe(i + 1);
    if (marks) expect(pairSlots(campAt(marks - 1))).toBe(i);
  });
});

test("danh sách cặp hợp lệ: đủ ô, không trùng, hai người khác nhau, đã có tướng", () => {
  const camp = campAt(PAIR_SLOT_MARKS[2]!);
  camp.leaders.owned.ma_phi_van = structuredClone(camp.leaders.owned.kieu_thanh_moc!);
  const solo = { chief: "kieu_thanh_moc" } as const;
  const duo = { chief: "kieu_thanh_moc", deputy: "ma_phi_van" } as const;
  expect(pairsBlocked(camp, [solo, duo])).toBeNull();
  expect(pairsBlocked(camp, [])).toBeNull();
  expect(pairsBlocked(camp, [duo, duo])).toMatch(/đã có/);
  expect(pairsBlocked(camp, [{ chief: "ma_phi_van", deputy: "ma_phi_van" }])).toMatch(/hai người/);
  expect(pairsBlocked(camp, [{ chief: "le_hai_trieu" }])).toMatch(/chưa có/);
  expect(pairsBlocked(campAt(0), [solo, duo])).toMatch(/Bậc Trại/);
  // Tướng tử trận vẫn nằm trong cặp, để sửa cặp khác không bị chặn.
  camp.leaders.fallen.le_hai_trieu = { level: 3, at: 0 };
  expect(pairsBlocked(camp, [{ chief: "le_hai_trieu" }])).toBeNull();
});
