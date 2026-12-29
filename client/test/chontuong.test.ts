import { expect, test } from "vitest";
import { assignOfficer, readyLead } from "../src/ui/officers.ts";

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
