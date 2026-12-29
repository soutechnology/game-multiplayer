import { Container, Graphics, Sprite, Text, Texture } from "pixi.js";
import { BOSS, bossName, type BossView } from "@game/shared";
import { loadModel } from "./actor.ts";
import { TILE_H, TILE_W } from "./ground.ts";
import { isRigged, loadRig } from "./rigStage.ts";
import { RigBody } from "./rigWear.ts";

/** Trùm to và nặng, nên cử động chậm hơn lính. */
const FPS = 8;
const FRAMES = 8;
/** Lần ra đòn chạm đất ở khung này. */
const IMPACT = 4;
const SCALE = 1.5;
const BAR = 190;
/** Trùm 3D đứng yên thì quay mặt chếch về phía người xem. */
const FRONT = Math.PI / 3.4;
/** Đầu trùm cao chừng này so với chân, để bấm trúng giữa thân. */
export const BOSS_HEIGHT = 220;
/** Chỗ ba mặt trên mặt đất, khớp với chỗ máy chủ cho quân đứng. */
const FACE_SPOTS: readonly (readonly [number, number])[] = [[0, 7.2], [-5.4, 0.5], [5.4, 0.5]];

export interface BossLook { name: string; /** Phần máu của riêng con này. */ left: number; fighting: boolean; down: boolean; /** Màu dấu ở từng mặt, null thì không vẽ. */ faces: (number | null)[] }

/** Hai tướng bùn đứng hai nơi, nên mỗi tướng một gói hình. */
const modelOf = (boss: BossView["boss"], spot: number) => (boss === "song_tuong_bun" ? `trum_${boss}_${spot}` : `trum_${boss}`);

/** Trạng thái một con trùm trên bản đồ, lấy từ tin của máy chủ. */
export function bossLook(b: BossView, spot: number, now: number): BossLook {
  const { faces } = BOSS[b.boss];
  const pair = b.boss === "song_tuong_bun";
  const looted = b.lootUntil !== null;
  const mark = (i: number): number | null => {
    if (looted || now < b.openAt) return null;
    if (b.faces) return b.faces.hit[i] ? 0x4fa35a : 0xc9402c;
    if (b.tide?.phase === "xoay") return b.tide.open === i ? 0x4fa35a : null;
    return null;
  };
  return {
    name: pair ? faces[spot]! : bossName(b.boss, b.mini), left: pair ? b.hp[spot]! : b.left, down: looted || (pair && b.hp[spot] === 0),
    fighting: now >= b.openAt && !looted && b.fighters > 0 && b.tide?.phase !== "dung" && !b.move, faces: faces.length === 3 ? faces.map((_, i) => mark(i)) : [],
  };
}

/** Một con trùm: hình có khối, tên và thanh máu lớn. */
export class BossSprite {
  readonly root = new Container();
  /** Chữ và thanh máu, bản đồ vẽ lên trên ánh lửa. */
  readonly caption = new Container();
  private readonly ground = new Graphics();
  private readonly sprite = new Sprite(Texture.EMPTY);
  private readonly bar = new Graphics();
  private readonly label: Text;
  private readonly code: string;
  /** Đã từng thấy trùm này còn đứng. */
  private stood = false;
  private frames: Record<string, Texture> = {};
  private startedAt = 0;
  private beaten = -1;
  private measured = false;
  private rig: RigBody | null = null;
  private heading = FRONT;
  /** Chỗ đứng ở khung hình trước, để biết trùm đang bay sang chỗ khác. */
  private last: { x: number; y: number; seconds: number } | null = null;
  /** Lúc bắt đầu đánh và lúc gục, tính bằng giây. */
  private fightAt = -1;
  private fellAt: number | null = null;
  private drawn = "";
  /** Phần máu đang vẽ, trượt dần về phần máu thật. */
  private shown = -1;

  constructor(boss: BossView["boss"], spot: number) {
    this.code = modelOf(boss, spot);
    this.label = new Text({
      text: "", resolution: 2,
      style: { fontFamily: "Be Vietnam Pro", fontWeight: "800", fontSize: 19, fill: 0xffe9b8, stroke: { color: 0x4a1410, width: 6, join: "round" } },
    });
    this.label.anchor.set(0.5, 1);
    this.caption.position.set(0, -BOSS_HEIGHT);
    this.caption.addChild(this.bar, this.label);
    this.root.addChild(this.ground, this.sprite, this.caption);
    const flat = () => { if (!this.root.destroyed) loadModel(this.code, this.root)?.then((model) => { this.frames = model.body; }, () => undefined); };
    if (!isRigged(this.code)) flat();
    else {
      loadRig(this.code, this.root).then((troop) => {
        if (this.root.destroyed) return;
        this.rig = new RigBody(troop, 0xffffff, spot * 1.7);
        this.caption.y = -this.rig.tall(FRONT) - 22;
      }, flat);
    }
  }

  /** Trả về true đúng lúc trùm vừa giáng đòn xuống đất. */
  update(x: number, y: number, look: BossLook, seconds: number, boost: number): boolean {
    this.root.position.set(x * TILE_W, y * TILE_H);
    this.root.zIndex = this.root.y;
    this.root.scale.set(boost);
    this.shown = this.shown < 0 || Math.abs(this.shown - look.left) < 0.002 ? look.left : this.shown + (look.left - this.shown) * 0.08;
    this.draw({ ...look, left: this.shown });
    if (this.rig) return this.act(this.rig, look, seconds, boost);
    const action = look.fighting && !look.down ? "danh" : "dung";
    if (!this.startedAt) this.startedAt = seconds;
    const beat = Math.floor((seconds - this.startedAt) * FPS);
    // Đã ngã thì đứng yên một khung.
    const frame = look.down ? 0 : beat % FRAMES;
    const texture = this.frames[`${this.code}_${action}_dn_0${frame}`];
    if (texture && this.sprite.texture !== texture) {
      this.sprite.texture = texture;
      this.sprite.anchor.copyFrom(texture.defaultAnchor ?? { x: 0.5, y: 0.65 });
      this.sprite.scale.set(SCALE);
      if (!this.measured) {
        // Mỗi trùm cao thấp khác nhau, nên thanh máu đặt ngay trên đầu theo hình.
        this.measured = true;
        this.caption.y = ((texture.trim?.y ?? 0) - this.sprite.anchor.y * texture.orig.height) * SCALE - 22;
      }
    }
    this.sprite.tint = look.down ? 0x8a8794 : 0xffffff;
    const strike = Math.floor(beat / FRAMES);
    if (action !== "danh" || frame < IMPACT || strike === this.beaten) return false;
    this.beaten = strike;
    return true;
  }

  /** Trùm 3D: đứng thở, bay sang chỗ khác, ra đòn, gục xuống. */
  private act(rig: RigBody, look: BossLook, seconds: number, boost: number): boolean {
    const { x, y } = this.root;
    const [dx, dy, dt] = this.last ? [(x - this.last.x) / TILE_W, (y - this.last.y) / TILE_H, seconds - this.last.seconds] : [0, 0, 0];
    this.last = { x, y, seconds };
    const moving = dt > 0 && Math.hypot(dx, dy) > 0.002;
    this.heading = moving ? Math.atan2(dy, dx) : FRONT;
    const fighting = look.fighting && !look.down && !moving;
    if (!fighting) this.fightAt = this.beaten = -1;
    else if (this.fightAt < 0) this.fightAt = seconds;
    // Mở game lên mà trùm đã gục từ trước thì thấy nó nằm sẵn.
    if (!look.down) this.fellAt = null;
    else this.fellAt ??= this.stood ? seconds : -Infinity;
    this.stood ||= !look.down;
    const round = fighting ? Math.floor((seconds - this.fightAt) / rig.lasts("danh")) : 0;
    const age = seconds - this.fightAt - round * rig.lasts("danh");
    const wish = this.fellAt !== null ? { clip: "guc" as const, age: Math.min(60, seconds - this.fellAt) } : moving ? { clip: "di" as const } : fighting ? { clip: "danh" as const, age } : { clip: "dung" as const };
    rig.show(this.sprite, { ...wish, heading: this.heading }, seconds, x, y, boost);
    this.sprite.tint = look.down ? 0xb9b6c2 : 0xffffff;
    // Cua Gánh Chợ gục gần giống lúc đứng (mai che hết chân), nên cho sụp bẹp xuống và nghiêng hẳn một bên.
    const slump = this.fellAt !== null && this.code === "trum_cua_ganh_cho" ? Math.min(1, (seconds - this.fellAt) / 0.9) : 0;
    this.sprite.rotation = 0.3 * slump;
    this.sprite.scale.y = 1 - 0.42 * slump;
    if (!fighting || age < rig.hit || round === this.beaten) return false;
    this.beaten = round;
    return true;
  }

  private draw({ name, left, down, faces }: BossLook): void {
    const key = `${name}:${left}:${down}:${faces.join()}`;
    if (key === this.drawn) return;
    this.drawn = key;
    this.label.text = name;
    this.label.position.set(0, -6);
    const color = left > 0.5 ? 0xc9402c : left > 0.2 ? 0xe0702a : 0xf0b03a;
    this.bar.clear().roundRect(-BAR / 2 - 3, -3, BAR + 6, 18, 8).fill({ color: 0x26100c, alpha: 0.92 });
    if (left > 0) this.bar.roundRect(-BAR / 2, 0, Math.max(8, BAR * left), 12, 6).fill(color);
    this.ground.clear();
    faces.forEach((mark, i) => {
      if (mark === null) return;
      const [dx, dy] = FACE_SPOTS[i]!;
      this.ground.ellipse(dx * TILE_W, dy * TILE_H, 62, 34).fill({ color: mark, alpha: 0.24 }).stroke({ color: mark, width: 4, alpha: 0.95 });
    });
  }
}
