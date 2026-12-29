import { expect, it, vi } from "vitest";
import { MapView } from "../src/game/MapView.ts";

const view = (active: boolean) => ({ active, viewport: { scale: { x: 1 } }, effects: { play: vi.fn() } });

it("pháo mừng bắn ngay trên chỗ vừa đánh", () => {
  const near = view(true), far = view(true);
  MapView.prototype.cheerBattle.call(near as never, 10, 20, 3);
  MapView.prototype.cheerBattle.call(far as never, 11, 20, 3);
  expect(near.effects.play).toHaveBeenCalledTimes(3);
  const [a, b] = [near.effects.play.mock.calls[0]!, far.effects.play.mock.calls[0]!];
  expect(a[0]).toBe("mung");
  expect(b[1]).toBeGreaterThan(a[1]);
  expect(b[2]).toBe(a[2]);
});

it("không mở bản đồ thì không bắn", () => {
  const hidden = view(false);
  MapView.prototype.cheerBattle.call(hidden as never, 10, 20, 1);
  expect(hidden.effects.play).not.toHaveBeenCalled();
});
