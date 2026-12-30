import { readFileSync, readdirSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { BEAST, BOSS, GENERALS, TROOPS, isFlyer, isShip, type Troop } from "@game/shared";
import { CLIPS, HIDDEN, RIG_FPS, TILT_COS, TILT_SIN, boxOf, readRig, shelve, skinned, turnTo, type Rig } from "../src/game/rig.ts";

/** Người ngồi trên lưng thú, không đo chiều cao như người đứng. */
const MOUNTED = new Set(["cuoi_gio", "cuoi_mai", "trinh_sat"]);
const folder = new URL("../../assets/quan_3d/", import.meta.url);
const files = readdirSync(folder).filter((f) => f.endsWith(".glb"));
const rigs = new Map<string, Rig>(files.map((file) => {
  const { buffer, byteOffset, byteLength } = readFileSync(new URL(file, folder));
  return [file.slice(0, -4), readRig(buffer.slice(byteOffset, byteOffset + byteLength) as ArrayBuffer)];
}));

describe("lính 3D", () => {
  it("đủ mọi binh chủng trên bộ, thú, trùm, dân và Thuyền Chở, mỗi mẫu có đủ năm động tác 60 dáng mỗi giây", () => {
    const units = TROOPS.filter((code) => !isShip(code) && !isFlyer(code));
    const beasts = Object.keys(BEAST);
    const bosses = Object.keys(BOSS).flatMap((boss) => (boss === "song_tuong_bun" ? [`trum_${boss}_0`, `trum_${boss}_1`] : [`trum_${boss}`]));
    const others = ["trinh_sat", "nguoi_lam", "chay_doi_me", "chay_doi_ganh", "cuop", "cuop_duoc", "thuyen_cho"];
    // Tướng chỉ có mô hình khi đã dựng bản Tripo, còn lại đứng bằng tranh.
    const heroes = [...rigs.keys()].filter((code) => code.startsWith("tuong_"));
    // Thuyền và quân bay cũng vậy: chiếc nào chưa dựng thì vẽ bằng hình.
    const boats = [...rigs.keys()].filter((code) => isShip(code as Troop) || isFlyer(code as Troop));
    for (const code of heroes) expect(GENERALS).toContain(code.slice("tuong_".length));
    expect([...rigs.keys()].sort()).toEqual([...units, ...beasts, ...bosses, ...others, ...heroes, ...boats].sort());
    for (const { clips } of rigs.values()) for (const clip of CLIPS) expect(clips[clip].length).toBeGreaterThan(RIG_FPS / 2);
  });

  it("người đứng thẳng trên mặt đất, cao cỡ người thật", () => {
    for (const [code, rig] of rigs) {
      if (code === "thuyen_cho" || code in BEAST || code.startsWith("trum_") || isShip(code as Troop) || isFlyer(code as Troop) || MOUNTED.has(code)) continue;
      const heights = Array.from(rig.part, (part, v) => (part ? NaN : skinned(rig, v, rig.clips.dung.start)[1])).filter((y) => !Number.isNaN(y));
      expect(Math.min(...heights), code).toBeCloseTo(0, 0);
      expect(Math.max(...heights), code).toBeGreaterThan(1.4);
      expect(Math.max(...heights), code).toBeLessThan(2.4);
    }
  });

  it("khung bao chứa trọn cả người lẫn vũ khí ở mọi hướng quay, nên hình không bị cụt", () => {
    for (const [code, rig] of rigs) {
      for (const clip of CLIPS) {
        const track = rig.clips[clip];
        for (const [frame, yaw] of [[0, 0.1], [track.length >> 1, 2.3], [track.length - 1, 5.9]] as const) {
          const { left, top, right, bottom } = boxOf(track, frame, yaw);
          for (let v = 0; v < rig.part.length; v++) {
            const [x, y, z] = skinned(rig, v, track.start + frame);
            if (y < HIDDEN) continue;
            const [sx, depth] = [x * Math.cos(yaw) + z * Math.sin(yaw), z * Math.cos(yaw) - x * Math.sin(yaw)];
            const sy = depth * TILT_SIN - y * TILT_COS;
            if (sx < left || sx > right || sy < top || sy > bottom) throw new Error(`${code} ${clip} dáng ${frame} thò ra khỏi khung`);
          }
        }
      }
    }
  });

  it("quay người theo đường ngắn, không quá tốc độ cho phép", () => {
    expect(turnTo(3, -3, 0.1)).toBeCloseTo(3.1);
    expect(turnTo(0.1, 0.15, 1)).toBe(0.15);
    expect(turnTo(0, 1, 0.25)).toBeCloseTo(0.25);
  });

  it("xếp các ô không đè lên nhau, chật quá thì báo", () => {
    const cells = Array.from({ length: 40 }, (_, i) => ({ width: 20 + ((i * 7) % 30), height: 15 + ((i * 11) % 40) }));
    const spots = shelve(cells, 256, 512)!;
    cells.forEach((a, i) => {
      expect(spots[i]![0] + a.width).toBeLessThanOrEqual(256);
      expect(spots[i]![1] + a.height).toBeLessThanOrEqual(512);
      cells.slice(0, i).forEach((b, j) => {
        const [[ax, ay], [bx, by]] = [spots[i]!, spots[j]!];
        expect(ax >= bx + b.width || bx >= ax + a.width || ay >= by + b.height || by >= ay + a.height).toBe(true);
      });
    });
    expect(shelve(cells, 256, 64)).toBeNull();
  });
});
