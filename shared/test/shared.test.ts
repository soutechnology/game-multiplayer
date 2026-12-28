import { describe, expect, it } from "vitest";
import { createMarch, ExploredMap, marchAt } from "../src/index.ts";

describe("marchAt", () => {
  const march = createMarch([[0, 0], [10, 0], [10, 5]], 2, 1_000);

  it("đứng ở điểm đầu trước giờ đi và ở điểm cuối sau giờ đến", () => {
    expect(marchAt(march, 0)).toMatchObject({ x: 0, y: 0 });
    expect(march.arriveAt).toBe(8_500);
    expect(marchAt(march, 9_000)).toMatchObject({ x: 10, y: 5, vx: 0, vy: 0 });
  });

  it("đi đúng tốc độ qua chỗ rẽ", () => {
    expect(marchAt(march, 3_500)).toMatchObject({ x: 5, y: 0, vx: 2, vy: 0, segmentEndsAt: 6_000 });
    expect(marchAt(march, 7_000)).toMatchObject({ x: 10, y: 2, vx: 0, vy: 2, segment: 1 });
  });

  it("không lỗi khi điểm đến trùng chỗ đang đứng", () => {
    expect(marchAt(createMarch([[3, 3], [3, 3]], 1, 0), 0)).toMatchObject({ x: 3, y: 3, vx: 0 });
  });
});

describe("ExploredMap", () => {
  it("mở đúng quanh tọa độ âm và chỉ báo khối mới một lần", () => {
    const map = new ExploredMap();
    const opened = map.reveal(-325, -5, 12);
    expect(opened).toContainEqual([-33, -1]);
    expect(map.hasTile(-325, -5)).toBe(true);
    expect(map.hasTile(-300, -5)).toBe(false);
    expect(map.reveal(-325, -5, 12)).toEqual([]);
  });

  it("đọc lại đúng từ dữ liệu đã lưu", () => {
    const map = new ExploredMap();
    const opened = map.reveal(5, 315, 25);
    const copy = new ExploredMap();
    for (const block of map.takeDirty()) copy.load(block);
    for (const [cx, cy] of opened) expect(copy.hasCell(cx, cy)).toBe(true);
    expect(copy.reveal(5, 315, 25)).toEqual([]);
    expect(map.takeDirty()).toEqual([]);
  });
});

describe("cạn sức giữa đường", () => {
  // Đi 2 ô mỗi giây, còn sức đi 4 ô, sau đó cứ 6 ô nghỉ 10 giây.
  const march = createMarch([[0, 0], [15, 0]], 2, 0, { first: 4, every: 6, ms: 10_000 });

  it("đứng lại đúng ô đó, hồi xong đi tiếp", () => {
    expect(march.arriveAt).toBe(27_500);
    expect(marchAt(march, 1_000)).toMatchObject({ x: 2, vx: 2, segmentEndsAt: 2_000 });
    expect(marchAt(march, 2_000)).toMatchObject({ x: 4, vx: 0, halted: true, segmentEndsAt: 12_000 });
    expect(marchAt(march, 12_000)).toMatchObject({ x: 4, vx: 2, segmentEndsAt: 15_000 });
    expect(marchAt(march, 20_000)).toMatchObject({ x: 10, halted: true });
    expect(marchAt(march, 27_500)).toMatchObject({ x: 15, vx: 0 });
  });

  it("đủ sức đi hết đường thì không dừng", () => {
    expect(createMarch([[0, 0], [4, 0]], 2, 0, { first: 4, every: 6, ms: 10_000 }).breather).toBeUndefined();
  });
});
