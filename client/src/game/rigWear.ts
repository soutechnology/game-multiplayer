import type { Sprite } from "pixi.js";
import { RIG_FPS, turnTo, yawOf, type Clip } from "./rig.ts";
import { RIG_UNIT, rigStage, wear, type Troop3D } from "./rigStage.ts";

/** Đổi động tác thì dáng cũ tan dần sang dáng mới trong chừng này giây. */
const BLEND = 0.16;
/** Quay người nhanh nhất chừng này radian mỗi giây. */
const TURN = 7;
/** Chân bước nhanh hay chậm hơn động tác gốc nhiều nhất chừng này, quá nữa thì trông như phim tua. */
const HURRY = [0.8, 1.9] as const;

/** Chỗ xa nhất người lính vươn tới, kể cả vũ khí, xe kéo và bóng, tính bằng điểm trên bản đồ. */
const REACH = 5 * RIG_UNIT;

export interface Wish {
  clip: Clip;
  /** Đã làm động tác này bao lâu, chỉ cần cho động tác chạy một lần. Bỏ trống thì lặp mãi. */
  age?: number;
  /** Hướng quay mặt trên mặt đất: 0 là sang phải, một phần tư vòng là về phía người xem. */
  heading: number;
  /** Đi nhanh bao nhiêu điểm bản đồ mỗi giây, để chân bước theo kịp. */
  speed?: number;
}

/** Một người lính 3D: nhớ đang làm động tác gì, quay về đâu, để mọi thay đổi đều liền mạch. */
export class RigBody {
  private readonly troop: Troop3D;
  private readonly color: number;
  private clip: Clip | null = null;
  private frame = 0;
  private from: { clip: Clip; frame: number } | null = null;
  private changed = -Infinity;
  private clock: number;
  private last = 0;
  private heading: number | null = null;

  /** phase: lệch nhịp so với người bên cạnh, tính bằng giây. */
  constructor(troop: Troop3D, color: number, phase: number) {
    this.troop = troop;
    this.color = color;
    this.clock = phase;
  }

  /** x, y, scale: chỗ đứng và cỡ trong hệ tọa độ mà RigStage.look đang nhìn. scale gồm mọi lần phóng của các lớp bọc ngoài sprite. */
  show(sprite: Sprite, { clip, age, heading, speed }: Wish, seconds: number, x: number, y: number, scale: number): void {
    const stage = rigStage();
    if (!stage) return;
    const dt = Math.min(0.1, Math.max(0, seconds - this.last));
    this.last = seconds;
    const { clips, pace } = this.troop.rig;
    const rate = clip === "di" && speed ? Math.max(HURRY[0], Math.min(HURRY[1], speed / (pace * RIG_UNIT))) : 1;
    this.clock += dt * rate;
    this.heading = this.heading === null ? heading : turnTo(this.heading, heading, TURN * dt);
    if (clip !== this.clip) {
      this.from = this.clip && { clip: this.clip, frame: this.frame };
      this.changed = this.clip ? seconds : -Infinity;
      this.clip = clip;
    }
    // Dáng cuối của động tác lặp trùng với dáng đầu, nên bỏ đi một dáng.
    const last = clips[clip].length - 1;
    this.frame = age === undefined ? Math.floor(this.clock * RIG_FPS) % last : Math.min(last, Math.floor(age * RIG_FPS));
    sprite.visible = stage.sees(x, y, REACH * scale);
    if (!sprite.visible) return;
    const left = 1 - (seconds - this.changed) / BLEND;
    wear(sprite, stage.ask(this.troop, { clip, frame: this.frame, from: left > 0 && this.from ? { ...this.from, left } : null }, yawOf(this.heading), this.color, scale));
  }

  /** Số giây một động tác kéo dài. */
  lasts(clip: Clip): number { return (this.troop.rig.clips[clip].length - 1) / RIG_FPS; }
}
