import { Assets, Container, Graphics, Sprite, Text, type Spritesheet, type Texture } from "pixi.js";
import { isShip, type Faction, type General, type Troop } from "@game/shared";
import { fightLeft } from "./battleClock.ts";
import { TILE_H, TILE_W } from "./ground.ts";

export const FACTION_COLOR: Record<Faction, number> = {
  lam_uoc: 0x3fa065, thach_tran: 0x7d5fc7, hai_dang: 0x2b8fd0, ky_nguyen: 0xdd4668, sa_lu: 0xe0a01f,
};

/** Hàng trước đứng đầu danh sách, nên khi quân thưa đi thì người ở rìa và phía sau biến mất trước. */
const SQUAD: readonly (readonly [number, number])[] = [[12, 17], [-4, 0], [-24, 17], [30, 0], [-38, 0], [14, -17], [-20, -17]];
/** Thuyền to nên mỗi đoàn chỉ vẽ ba chiếc, đứng thưa. */
const FLEET: readonly (readonly [number, number])[] = [[8, 20], [-46, -8], [50, -14]];
/** Thú, quân cưỡi thú và quân kéo luỹ chiếm nhiều chỗ, nên bốn hình là đủ một đội. */
const HERD: readonly (readonly [number, number])[] = [[-20, 18], [26, 4], [-34, -10], [10, -20]];
const WIDE: ReadonlySet<string> = new Set(["cuoi_mai", "cuoi_gio", "lua_bay", "keo_luy", "thu_gio", "cua_dat", "oc_bun", "quan_reu"]);
const ALONE: readonly (readonly [number, number])[] = [[0, 0]];

/** Hướng nhìn trên màn hình: 8 hướng, đánh số theo chiều kim đồng hồ từ hướng phải. */
const FRAME_DIRECTIONS = [["d", 1], ["dn", 1], ["n", 1], ["dn", -1], ["d", -1], ["db", -1], ["b", 1], ["db", 1]] as const;
/** Ba hướng trái chụp riêng, để bóng đổ cùng phía với bóng nhà thay vì ngả ngược do lật gương. */
const LEFT_SIDE = { dn: "tn", d: "t", db: "tb" } as const;
export const FACE_RIGHT = 0;
export const FACE_LEFT = 4;
type Action = "di" | "dung" | "danh" | "guc";
const FRAMES: Record<Action, number> = { di: 8, dung: 4, danh: 8, guc: 6 };
const FPS: Record<Action, number> = { di: 12, dung: 5, danh: 12, guc: 12 };
/** Gục xong nằm lại một chút rồi mờ đi, tính bằng giây. */
const LIE = 0.7;
const FADE = 0.4;
/** Chiều cao người lính trên bản đồ. Hình nào cũng co về cỡ này nên thay hình mới không phải sửa số. */
const FLAT_SCALE = 0.62;
const MODEL_SCALE = 0.95;
/** Bán kính huy hiệu mang mặt tướng, nổi phía trên đạo quân. */
const BADGE = 21;

export interface Model { body: Record<string, Texture>; tint: Record<string, Texture>; left: "chua" | "dang_tai" | "xong" }
const models = new Map<string, Promise<Model>>();

async function loadSheets(name: string): Promise<Pick<Model, "body" | "tint">> {
  const [body, tint] = await Promise.all([
    Assets.load<Spritesheet>(`/quan_khoi/${name}@2x.json`),
    // Thú không theo phe nào nên không có lớp màu.
    __MODELLED__.includes(`${name}_mau`) ? Assets.load<Spritesheet>(`/quan_khoi/${name}_mau@2x.json`).catch(() => undefined) : undefined,
  ]);
  return { body: { ...body.textures }, tint: { ...tint?.textures } };
}

/** Gói hình khối nặng vài MB, nên chỉ tải khi loại quân đó xuất hiện lần đầu. */
export function loadModel(code: string): Promise<Model> | null {
  if (!__MODELLED__.includes(code)) return null;
  let model = models.get(code);
  if (!model) {
    const left = __MODELLED__.includes(`${code}_trai`) ? "chua" : "xong";
    model = loadSheets(code).then((sheets) => ({ ...sheets, left }));
    model.catch(() => models.delete(code));
    models.set(code, model);
  }
  return model;
}

/** Khung hình theo hướng. Gói hướng trái chỉ tải khi có quân quay sang trái, trong lúc chờ thì lật gương hình hướng phải. */
export function frameOf(model: Model, code: string, action: string, direction: number, step: number): { name: string; flip: 1 | -1 } {
  const [side, flip] = FRAME_DIRECTIONS[direction]!;
  const number = String(step).padStart(2, "0");
  if (flip < 0) {
    const name = `${code}_${action}_${LEFT_SIDE[side as keyof typeof LEFT_SIDE]}_${number}`;
    if (model.body[name]) return { name, flip: 1 };
    if (model.left === "chua") {
      model.left = "dang_tai";
      loadSheets(`${code}_trai`).then(({ body, tint }) => {
        // Lớp màu phải có mặt trước hoặc cùng lúc với hình, không thì quân mất màu phe một nhịp.
        Object.assign(model.tint, tint);
        Object.assign(model.body, body);
      }, () => undefined).finally(() => { model.left = "xong"; });
    }
  }
  return { name: `${code}_${action}_${side}_${number}`, flip };
}

interface Member { root: Container; body: Sprite; tint: Sprite; baseX: number; baseY: number; phase: number; up: boolean; fellAt: number }

export interface ActorLook {
  /** Mã hình: một binh chủng hoặc một loài thú. */
  code: string;
  faction: Faction | null;
  squad: boolean;
  label: string;
  own: boolean;
  /** Tướng dẫn đạo, đứng ở hàng đầu. */
  leader?: General | undefined;
}

/** Một đội trên bản đồ: vài nhân vật đứng thành khối để có chiều sâu, kèm vòng chọn, tên và thanh máu. */
export class Actor extends Container {
  private readonly members: Member[] = [];
  private readonly ring = new Graphics();
  private readonly bar = new Graphics();
  private readonly text: Text;
  private readonly loss: Text;
  private direction = FACE_LEFT - 1;
  private action: Action = "dung";
  private model: Model | null = null;
  private strength = 1;
  private readonly look: ActorLook;
  private readonly flat: Texture | undefined;
  private readonly chief = new Container();
  private readonly cry: Text;

  constructor(look: ActorLook, textures: Record<string, Texture>) {
    super();
    this.look = look;
    this.flat = textures[look.faction ? `${look.code}_${look.faction}` : look.code] ?? textures[look.code];
    const color = look.faction ? FACTION_COLOR[look.faction] : 0xb5532a;
    const reach = look.squad ? 46 : 28;
    this.ring.ellipse(0, 2, reach, reach * 0.55).fill({ color, alpha: 0.18 }).stroke({ color: look.own ? 0xffffff : color, width: 2.5, alpha: 0.95 });
    this.ring.visible = false;
    this.addChild(this.ring);
    const men = (look.squad ? (isShip(look.code as Troop) ? FLEET : WIDE.has(look.code) ? HERD : SQUAD) : ALONE).map(([x, y]): Member => {
      const root = new Container();
      const body = new Sprite(this.flat);
      const tint = new Sprite();
      tint.visible = false;
      if (look.faction) tint.tint = FACTION_COLOR[look.faction];
      root.addChild(body, tint);
      root.position.set(x, y);
      return { root, body, tint, baseX: x, baseY: y, phase: (((x * 7 + y * 13) % 6) + 6) % 6, up: false, fellAt: -Infinity };
    });
    this.members.push(...men);
    this.addChild(...[...men].sort((a, b) => a.baseY - b.baseY).map((m) => m.root), this.bar);

    this.text = label(look.label, 13, 0x26303d);
    this.text.anchor.set(0.5, 0);
    this.text.position.set(0, look.squad ? 24 : 12);
    this.loss = label("", 17, 0x7c1f16);
    this.loss.anchor.set(0.5, 1);
    this.loss.visible = false;
    this.cry = label("", 20, 0x8a3a12);
    this.cry.style.fill = 0xffe08a;
    this.cry.anchor.set(0.5, 1);
    this.cry.visible = false;
    this.chief.visible = false;
    this.addChild(this.chief, this.text, this.loss, this.cry);
    if (look.leader) {
      void Assets.load<Texture>(`/tuong/${look.leader}.webp`).then((texture) => {
        if (this.destroyed) return;
        const face = new Sprite(texture);
        face.anchor.set(0.5, 0.46);
        face.scale.set((BADGE * 2.5) / texture.height);
        const hole = new Graphics().circle(0, 0, BADGE).fill(0xffffff);
        face.mask = hole;
        const back = new Graphics().ellipse(0, BADGE + 11, 9, 3).fill({ color: 0x0b2129, alpha: 0.28 })
          .poly([-7, BADGE, 7, BADGE, 0, BADGE + 10]).fill(0x3b2413).circle(0, 0, BADGE + 4.5).fill(0x3b2413).circle(0, 0, BADGE + 2.8).fill(0xf3dca6).circle(0, 0, BADGE).fill(color);
        this.chief.addChild(back, face, hole);
        this.chief.visible = true;
      }, () => undefined);
    }
    loadModel(look.code)?.then((model) => { if (!this.destroyed) this.model = model; }, () => undefined);
  }

  set selected(value: boolean) { this.ring.visible = value; }
  set caption(value: string) { if (this.text.text !== value) this.text.text = value; }

  /** Phần quân còn đứng được, từ 0 đến 1. Số hình trong đội thưa đi theo. */
  setStrength(share: number): void { this.strength = Math.max(0, Math.min(1, share)); }

  place(x: number, y: number, vx: number, vy: number, seconds: number): void {
    this.position.set(x * TILE_W, y * TILE_H);
    this.zIndex = this.y;
    const moving = vx !== 0 || vy !== 0;
    if (moving) this.direction = (Math.round((Math.atan2(vy * TILE_H, vx * TILE_W) / Math.PI) * 4) + 8) % 8;
    this.action = moving ? "di" : "dung";
    this.bar.visible = this.loss.visible = this.cry.visible = false;
    this.draw(seconds);
  }

  /** Đang đánh: quay mặt vào nhau, thanh máu tụt, số lính mất bay lên, người trúng đòn khựng lại. */
  fight(x: number, y: number, offset: number, seconds: number, now: { count: number; start: number; lost: number; sinceStrike: number; strike: number }): void {
    this.position.set(x * TILE_W + offset, y * TILE_H);
    // Nổi lên trước cây cối quanh đó để không che mất trận.
    this.zIndex = this.y + TILE_H * 4;
    this.direction = offset < 0 ? FACE_RIGHT : FACE_LEFT;
    this.action = "danh";
    const left = fightLeft(now.count, now.start);
    this.setStrength(left);
    this.draw(seconds, now.lost > 0 ? now.sinceStrike : Infinity);
    this.drawBar(left);
    this.drawLoss(now);
  }

  /** Tên lệnh tướng hiện trên đầu quân trong nhịp ra lệnh. */
  shout(order: string | null): void {
    this.cry.visible = order !== null;
    if (order === null) return;
    if (this.cry.text !== `${order}!`) this.cry.text = `${order}!`;
    this.cry.position.set(0, this.top - 84);
  }

  private draw(seconds: number, sinceHit = Infinity): void {
    const facing = this.direction >= 3 && this.direction <= 5 ? -1 : 1;
    const flinch = Math.max(0, 1 - sinceHit / 0.35);
    const { code } = this.look;
    this.chief.position.set(0, this.top - (this.bar.visible ? 40 : 30) + Math.sin(seconds * 2.2) * 2);
    this.members.forEach((m, i) => {
      const up = this.strength * this.members.length > i;
      // Chỉ người vừa đứng trong trận mới ngã. Mở game giữa chừng thì người đã gục không ngã lại.
      if (m.up && !up && this.action === "danh") m.fellAt = seconds;
      m.up = up;
      const down = seconds - m.fellAt;
      const falling = !up && this.action === "danh" && down < LIE + FADE;
      m.root.visible = up || falling;
      if (!m.root.visible) return;
      m.root.alpha = falling ? Math.min(1, (LIE + FADE - down) / FADE) : 1;
      const action = falling ? "guc" : this.action;
      const step = falling ? Math.min(FRAMES.guc - 1, Math.floor(down * FPS.guc)) : Math.floor((seconds + m.phase / 6) * FPS[action]) % FRAMES[action];
      const frame = this.model && frameOf(this.model, code, action, this.direction, step);
      const body = frame && this.model?.body[frame.name];
      const size = (body ? MODEL_SCALE : FLAT_SCALE) * (this.look.squad ? 1 : 1.3);
      m.body.texture = body ?? this.flat ?? m.body.texture;
      pin(m.body);
      m.body.scale.set(size * (body ? frame.flip : facing), size);
      m.body.tint = up && flinch > 0 ? mix(0xffffff, 0xff8a70, flinch) : 0xffffff;
      const overlay = body && this.model?.tint[`${frame.name}_mau`];
      m.tint.visible = Boolean(overlay && this.look.faction);
      if (overlay) {
        m.tint.texture = overlay;
        pin(m.tint);
        m.tint.scale.copyFrom(m.body.scale);
      }
      m.root.x = m.baseX * (this.members.length > 1 ? facing : 1) - (up ? flinch : 0) * 4 * facing;
      m.root.y = m.baseY;
      m.root.rotation = 0;
      if (body) return;
      // Hình phẳng chưa có hoạt cảnh thì nhún khi đi và chồm tới khi đánh.
      if (falling) {
        m.root.rotation = -Math.min(1, down / 0.35) * 1.4 * facing;
        return;
      }
      const sway = seconds * (this.action === "danh" ? 11 : 7) + m.phase;
      if (this.action === "di") {
        m.root.y -= Math.abs(Math.sin(sway)) * 5;
        m.root.rotation = Math.sin(sway) * 0.05;
      } else if (this.action === "danh") {
        m.root.x += Math.max(0, Math.sin(sway)) * 7 * facing;
      }
    });
  }

  /** Cả đội, không phải một trinh sát đi lẻ. */
  get squad(): boolean { return this.look.squad; }

  /** Chữ đi theo quân, bản đồ vẽ lên trên cây và ánh lửa. */
  get captions(): Container[] { return [this.text, this.loss, this.cry]; }

  /** Đang bước đi, để bản đồ thả bụi dưới chân. */
  get marching(): boolean { return this.action === "di"; }

  private get top(): number { return !this.look.squad ? -52 : WIDE.has(this.look.code) ? -88 : -76; }

  private drawBar(share: number): void {
    const width = 76;
    const color = share > 0.5 ? 0x4fa35a : share > 0.2 ? 0xe0a01f : 0xc9402c;
    this.bar.clear().roundRect(-width / 2 - 2, this.top - 2, width + 4, 11, 5).fill({ color: 0x26303d, alpha: 0.9 });
    if (share > 0) this.bar.roundRect(-width / 2, this.top, Math.max(4, width * share), 7, 3).fill(color);
    this.bar.visible = true;
  }

  private drawLoss({ lost, sinceStrike }: { lost: number; sinceStrike: number }): void {
    this.loss.visible = lost > 0 && sinceStrike < 1.3;
    if (this.loss.visible) {
      this.loss.text = `-${lost}`;
      this.loss.position.set(0, this.top - 6 - sinceStrike * 16);
      this.loss.alpha = Math.min(1, (1.3 - sinceStrike) * 2);
    }
  }
}

/** Đổi hình không tự đổi điểm đặt chân, nên phải đặt lại theo hình mới. */
function pin(sprite: Sprite): void {
  sprite.anchor.copyFrom(sprite.texture.defaultAnchor ?? { x: 0.5, y: 1 });
}

function label(text: string, size: number, stroke: number): Text {
  return new Text({
    text,
    style: { fontFamily: "Nunito", fontWeight: "800", fontSize: size, fill: 0xffffff, stroke: { color: stroke, width: 4, join: "round" } },
    resolution: 2,
  });
}

function mix(a: number, b: number, k: number): number {
  const channel = (shift: number) => Math.round(((a >> shift) & 255) + (((b >> shift) & 255) - ((a >> shift) & 255)) * k) << shift;
  return channel(16) | channel(8) | channel(0);
}
