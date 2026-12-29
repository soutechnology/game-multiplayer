import { expect, test } from "vitest";
import { assignOfficer, chooseChief, firstPair, readyLead } from "../src/ui/officers.ts";

const chief = "ma_phi_van";
const deputy = "kieu_thanh_moc";
const pair = { chief, deputy } as const;

test("chọn và bỏ từng vị trí, không có tướng chính thì không có phó", () => {
  expect(assignOfficer(null, "chief", chief)).toEqual({ chief });
  expect(assignOfficer(null, "deputy", deputy)).toBeNull();
  expect(assignOfficer({ chief }, "deputy", deputy)).toEqual(pair);
  expect(assignOfficer(pair, "deputy", null)).toEqual({ chief });
  expect(assignOfficer(pair, "chief", null)).toBeNull();
});

test("đổi tướng chính giữ phó tướng trừ khi chính người đó được chọn", () => {
  expect(assignOfficer(pair, "chief", "le_hai_trieu")).toEqual({ chief: "le_hai_trieu", deputy });
  expect(assignOfficer(pair, "chief", deputy)).toEqual({ chief: deputy });
  expect(assignOfficer({ chief }, "deputy", chief)).toEqual({ chief });
});

test("tướng vừa bận không còn trong đội hình xuất phát", () => {
  expect(readyLead(pair, [chief, deputy])).toEqual(pair);
  expect(readyLead(pair, [chief])).toEqual({ chief });
  expect(readyLead(pair, [deputy])).toBeNull();
  expect(readyLead(null, [])).toBeNull();
});

test("chọn tướng chính thì phó tướng đi theo cặp đã cài", () => {
  const pairs = [{ chief: "le_hai_trieu" }, pair] as const;
  expect(chooseChief(null, chief, pairs)).toEqual(pair);
  expect(chooseChief({ chief: "le_hai_trieu" }, chief, pairs)).toEqual(pair);
  expect(chooseChief(pair, "le_hai_trieu", pairs)).toEqual({ chief: "le_hai_trieu" });
  expect(chooseChief({ chief, deputy }, "cat_tham", pairs)).toEqual({ chief: "cat_tham", deputy });
});

test("đội hình gợi ý lấy cặp đã cài, ưu tiên đúng tướng hợp đạo", () => {
  const pairs = [{ chief: "le_hai_trieu", deputy: "cat_tham" }, pair] as const;
  const free = [chief, deputy, "le_hai_trieu", "cat_tham"] as const;
  expect(firstPair(pairs, free, chief)).toEqual(pair);
  expect(firstPair(pairs, free, "cat_tham")).toEqual(pairs[0]);
  expect(firstPair(pairs, [chief], undefined)).toEqual({ chief });
  expect(firstPair(pairs, ["cat_tham"], undefined)).toBeNull();
  expect(firstPair([], free, chief)).toBeNull();
});
