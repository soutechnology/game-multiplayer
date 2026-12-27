import { Sprite, Texture, type Container } from "pixi.js";
import { RIG_FPS, boxOf, turnTo, yawOf, type Clip } from "./rig.ts";
import { RIG_UNIT, loadRig, rigStage, wear, type Troop3D } from "./rigStage.ts";

/** Đổi động tác thì dáng cũ tan dần sang dáng mới trong chừng này giây. */
const BLEND = 0.16;
/** Quay người nhanh nhất chừng này radian mỗi giây. */
const TURN = 7;
/** Chân bước nhanh hay chậm hơn động tác gốc nhiều nhất chừng này, quá nữa thì trông như phim tua. */
const HURRY = [0.8, 1.9] as const;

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
    sprite.visible = stage.sees(x, y, this.troop.rig.reach * RIG_UNIT * scale);
    if (!sprite.visible) return;
    const left = 1 - (seconds - this.changed) / BLEND;
    wear(sprite, stage.ask(this.troop, { clip, frame: this.frame, from: left > 0 && this.from ? { ...this.from, left } : null }, yawOf(this.heading), this.color, scale));
  }

  /** Số giây một động tác kéo dài. */
  lasts(clip: Clip): number { return (this.troop.rig.clips[clip].length - 1) / RIG_FPS; }

  /** Giây mà đòn đánh chạm đích. */
  get hit(): number { return this.troop.rig.hit ?? this.lasts("danh") / 2; }

  /** Đỉnh đầu lúc đứng cao hơn chỗ đặt chân mấy điểm bản đồ. */
  tall(heading: number): number { return -boxOf(this.troop.rig.clips.dung, 0, yawOf(heading)).top * RIG_UNIT; }
}

/** Một nhóm vài hình 3D khác nhau đứng chung một chỗ. x, y: chỗ đứng trong nhóm, tính bằng điểm bản đồ. */
export class RigGroup {
  private readonly members: { sprite: Sprite; x: number; y: number; body: RigBody | null }[];

  /** failed: gọi một lần khi có hình không tải được. */
  constructor(root: Container, cast: readonly { code: string; x: number; y: number }[], color: number, failed: () => void) {
    // Người đứng sau vẽ trước.
    const ranks = [...cast].sort((a, b) => a.y - b.y);
    this.members = ranks.map(({ x, y }) => ({ sprite: root.addChild(new Sprite({ texture: Texture.EMPTY, x, y })), x, y, body: null }));
    Promise.all(ranks.map(({ code }) => loadRig(code, root))).then((troops) => {
      troops.forEach((troop, i) => { this.members[i]!.body = new RigBody(troop, color, i * 1.3); });
    }, () => { if (!root.destroyed) failed(); });
  }

  /** x, y, scale: chỗ của cả nhóm trong hệ tọa độ mà RigStage.look đang nhìn. */
  show(wish: Wish, seconds: number, x: number, y: number, scale: number): void {
    for (const { sprite, body, x: dx, y: dy } of this.members) body?.show(sprite, wish, seconds, x + dx * scale, y + dy * scale, scale);
  }
}
