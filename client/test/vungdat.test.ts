import { describe, expect, it } from "vitest";
import { REGIONS, regionAt, type NatureEvent } from "@game/shared";
import { SECTOR, WORLD_RADIUS, isRegionOpen, labelSpots, worseTone } from "../src/game/regions.ts";
import { hitsText } from "../src/ui/regionText.ts";

describe("vùng đất trên bản đồ", () => {
  it("mảnh tô màu khớp đúng với ranh giới vùng của máy chủ", () => {
    for (const region of REGIONS) {
      const { from, to, inner, outer } = SECTOR[region];
      for (const [t, r] of [[0.02, 0.02], [0.98, 0.98], [0.5, 0.5], [0.02, 0.98]] as const) {
        const angle = (from + (to - from) * t - 0.25) * 2 * Math.PI;
        const radius = inner + (outer - inner) * r;
        expect(regionAt(Math.cos(angle) * radius, Math.sin(angle) * radius)).toBe(region);
      }
    }
  });

  it("tên vùng nằm trong phần đang nhìn thấy, mỗi vùng một tên", () => {
    const view = { x: -200, y: -700, width: 400, height: 300 };
    const spots = labelSpots(view);
    expect(spots.size).toBeGreaterThanOrEqual(3);
    for (const [region, [x, y]] of spots) {
      expect(regionAt(x, y)).toBe(region);
      expect(x >= view.x && x <= view.x + view.width && y >= view.y && y <= view.y + view.height).toBe(true);
      expect(Math.hypot(x, y)).toBeLessThan(WORLD_RADIUS);
    }
  });

  it("màu của vùng là màu xấu hơn trong hai thước", () => {
    expect(worseTone({ luong: 80, khoe: 20 })).toBe("do");
    expect(worseTone({ luong: 45, khoe: 90 })).toBe("vang");
    expect(worseTone({ luong: 60, khoe: 60 })).toBe("xanh");
  });

  it("vùng giữa chưa mở thì chưa nhận giúp", () => {
    const rings = { bien_vien: 100, day_can: 200, ron_nuoc: 300 };
    expect(isRegionOpen("moc_khe", rings, 0)).toBe(true);
    expect(isRegionOpen("co_thu", rings, 50)).toBe(false);
    expect(isRegionOpen("co_thu", rings, 150)).toBe(true);
    expect(isRegionOpen("rung_san_ho", rings, 150)).toBe(false);
  });
});

it("nơi bị thiên tai gộp theo loại và cấp, gọi đúng tên vùng", () => {
  const event = { kind: "giong_set", storm: false, regions: { moc_khe: { kind: "giong_set", level: 1 }, gio_kho: { kind: "giong_set", level: 1 }, thach_ban: { kind: "ret_muon", level: 1 } } } as unknown as NatureEvent;
  expect(hitsText(event)).toEqual(["Giông Sét cấp 1: Rừng Mộc Khê, Sa mạc Gió Khô", "Rét Muộn cấp 1: Cao nguyên Thạch Bàn"]);
});
