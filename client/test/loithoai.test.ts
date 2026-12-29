import { existsSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { BEASTS } from "@game/shared";
import { LOOPS, SOUNDS, roarOf, takesOf, type Sound } from "../src/fx/audio.ts";
import { BattleCues } from "../src/fx/events.ts";
import { BOSS_VOICES, allLines, leaderLine } from "../src/fx/lines.ts";
import { placeBubble } from "../src/ui/bubble.ts";

describe("Lời thoại", () => {
  it("mỗi câu có mã riêng dùng được làm tên tệp, và đủ ngắn để đọc kịp", () => {
    const lines = allLines();
    expect(new Set(lines.map((l) => l.code)).size).toBe(lines.length);
    expect(new Set(lines.map((l) => l.text)).size).toBe(lines.length);
    for (const { code, text } of lines) {
      expect(code).toMatch(/^[a-z_]+\.[a-z_]+\.\d+$/);
      expect(text.length, code).toBeLessThanOrEqual(64);
    }
  });

  it("nói lần lượt từng câu rồi quay lại câu đầu", () => {
    const codes = [1, 2, 3].map(() => leaderLine("cat_tham", "thang").code);
    expect(codes).toEqual(["cat_tham.thang.1", "cat_tham.thang.2", "cat_tham.thang.1"]);
  });

  it("mỗi trận tướng chỉ ra lệnh một lần, mở game muộn thì thôi", () => {
    const cues = new BattleCues();
    expect(cues.called("a", null, 1_000)).toBe(false);
    expect(cues.called("a", 1_000, 900)).toBe(false);
    expect(cues.called("a", 1_000, 1_016)).toBe(true);
    expect(cues.called("a", 1_000, 1_032)).toBe(false);
    expect(cues.called("b", 1_000, 9_000)).toBe(false);
  });
});

it("tiếng nào khai báo cũng có tệp, thú và trùm nào cũng có tiếng gầm", () => {
  for (const name of [...(Object.keys(SOUNDS) as Sound[]).flatMap(takesOf), ...Object.keys(LOOPS)]) expect(existsSync(new URL(`../../assets/am_thanh/${name}.mp3`, import.meta.url)), name).toBe(true);
  for (const beast of BEASTS) expect(SOUNDS).toHaveProperty(roarOf({ beast }));
  expect(roarOf({ beast: "quan_reu", bandit: true })).toBe("gam_cuop");
  for (const boss of BOSS_VOICES) expect(SOUNDS).toHaveProperty(`gam_${boss}`);
});

it("bong bóng lời thoại đứng trên đầu người nói và không tràn khỏi màn hình", () => {
  const size = { width: 200, height: 60 };
  expect(placeBubble({ x: 400, y: 300 }, size, 800)).toEqual({ left: 300, top: 240, tail: 100 });
  expect(placeBubble({ x: 20, y: 30 }, size, 800)).toEqual({ left: 6, top: 6, tail: 14 });
  expect(placeBubble({ x: 790, y: 300 }, size, 800)).toEqual({ left: 594, top: 240, tail: 186 });
});
