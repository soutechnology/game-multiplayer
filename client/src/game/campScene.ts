import { Container, Graphics, Rectangle, Sprite, Texture } from "pixi.js";
import type { Building, Faction } from "@game/shared";
import { Particles } from "../fx/particles.ts";
import { reducedMotion } from "../fx/motion.ts";
import { EffectPlayer } from "../fx/effects.ts";
import { FLAG_WIDTH } from "./lights.ts";
import { quality } from "../fx/quality.ts";
import { keepImage, keepSheet } from "../fx/sheets.ts";
import { FACTION_COLOR, frameOf, loadModel, type Model } from "./actor.ts";
import { isRigged, loadRig, rigStage } from "./rigStage.ts";
import { RigBody } from "./rigWear.ts";
import { CAMP_FLAT, CampGround } from "./campGround.ts";
import { door, walk, workPosts, type Post } from "./campPaths.ts";
import { CampWall, type WallTier } from "./campWall.ts";

/** Trong cảnh, một ô rộng 100 điểm. Phóng to thu nhỏ bằng cách co cả cảnh. */
const UNIT = 100;
/** Cây được chụp ở 58,5 điểm mỗi ô. */
const TREE_PX = 58.5;
/** Rừng trồng ra tới chừng này ô ngoài mép trại. */
const WOODS = 9;
const WALKERS = 9;
/** Cờ phất gói sẵn từng khung, điểm neo ở giữa mép trên. */
const BANNER_FRAMES = 12;
/** Lửa soi được người đứng gần trong chừng này ô, và hắt bóng họ ra phía ngược lại. */
const FIRE_REACH = 2.6;
const MOONLIT = [0.86, 0.92, 1.05] as const;
const WORKER = "nguoi_lam";
/** Chỗ thợ hay tới đốn, đập. */
const YARDS: ReadonlySet<Building> = new Set(["xuong_go", "mo_da", "mo_quang"]);
const PERSON = 0.0195 * UNIT;

type Spot = readonly [x: number, y: number, size: number];
interface Shot { px: number; w: number; h: number; x: number; y: number; mau: boolean; den?: Spot; lua?: Spot[]; khoi?: Spot[]; sang?: Spot[]; co?: Spot[] }

export interface CampHouse {
  id: Building; x: number; y: number; size: number;
  /** Hình nhỏ, vừa hay lớn. */
  look: 1 | 2 | 3;
  /** Phần đã dựng xong, từ 0 đến 1. Trống khi nhà đang đứng bình thường. */
  raising: number | null;
  working: boolean; broken: boolean;
  /** Đang cầm trên tay để đặt chỗ. */
  held: "fits" | "blocked" | null;
}
export interface CampLook { plot: number; faction: Faction; houses: readonly CampHouse[]; grid: boolean; wall: WallTier; /** Mã các loại lính đi lại trong trại. */ people: readonly string[] }

interface House { scaffold?: Sprite[]; root: Container; body: Sprite; ghost: Sprite; tint: Sprite; flames: { sprite: Sprite; phase: number }[]; glows: { sprite: Sprite; phase: number; size: number }[]; light: Sprite | null; banners: { cloth: Sprite; tint: Sprite; phase: number }[]; shot: Shot; key: string; view: CampHouse }
interface Walker { root: Container; body: Sprite; tint: Sprite; shade: Sprite; code: string; model: Model | null; path: [number, number][]; step: number; rest: number; dir: number; speed: number; phase: number; /** Chỗ làm đang giữ, tới nơi thì vung búa. */ post: (Post & { house: Building }) | null; rig: RigBody | null; heading: number }

const hash = (x: number, y: number, salt: number): number => {
  let h = Math.imul(x + 911, 374761393) ^ Math.imul(y + 577, 668265263) ^ Math.imul(salt, 1442695041);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 2 ** 32;
};

/** Cảnh trại: nền đất, rừng bao quanh, nhà có lửa và khói, người đi lại. Nút bấm và chữ là lớp HTML nằm trên. */
export class CampScene {
  readonly root = new Container({ visible: false, eventMode: "none" });
  private readonly world = new Container();
  private readonly marks = new Graphics();
  private readonly things = new Container({ sortableChildren: true });
  private readonly motes: Particles;
  private readonly ground: CampGround;
  private readonly houses = new Map<Building, House>();
  private readonly wall = new CampWall(this.things);
  private readonly pending = new Set<string>();
  private scaffold: Texture | null = null;
  private readonly art = new Map<string, Texture>();
  private readonly woods: { sprite: Sprite; phase: number }[] = [];
  /** Các ngọn lửa đang cháy, tính theo điểm trong cảnh. */
  private fires: [number, number][] = [];
  private walkers: Walker[] = [];
  private camera = { x: 0, y: 0, tile: 40 };
  private look: CampLook | null = null;
  private laid = "";
  private sown = "";
  private cast = "";
  private last = 0;
  private nextLeaf = 0;
  private nextFly = 0;
  private nextMist = 0;
  private awake = true;
  private readonly bursts = new EffectPlayer();

  private readonly shots: Record<string, Shot>;
  private readonly trees: Record<string, Texture>;
  private readonly bits: Record<string, Texture>;

  private constructor(ground: CampGround, shots: Record<string, Shot>, trees: Record<string, Texture>, bits: Record<string, Texture>) {
    this.ground = ground;
    this.shots = shots;
    this.trees = trees;
    this.bits = bits;
    this.motes = new Particles(bits);
    this.world.addChild(this.marks, this.things, this.motes.layer, this.motes.glow, this.bursts.layer);
    this.root.addChild(ground.mesh, this.world);
  }

  /** specks: các hạt nhỏ và mảnh văng, dùng chung với bản đồ. */
  static async load(specks: Record<string, Texture>): Promise<CampScene> {
    const [grass, forest, dirt, shots, trees, scaffold] = await Promise.all([
      keepImage("/nen/nen_co.webp", true), keepImage("/nen/nen_rung.webp", true), keepImage("/nen/nen_trai.webp", true),
      fetch("/cong_trinh/cong_trinh.json").then((r) => r.json() as Promise<Record<string, Shot>>),
      keepSheet("/canh/trai@2x.json"),
      keepImage("/cong_trinh/gian_giao.webp"),
    ]);
    const scene = new CampScene(new CampGround(grass, forest, dirt), shots, trees.textures, specks);
    scene.scaffold = scaffold;
    return scene;
  }

  /** Đang xem bản đồ thì người trong trại nghỉ, trả lại hình đang mượn. */
  setAwake(awake: boolean): void {
    if (awake === this.awake) return;
    this.awake = awake;
    this.cast = "";
    this.bursts.clear();
    for (const { root } of this.walkers) root.destroy({ children: true });
    this.walkers = [];
    if (awake && this.look) this.show(this.look);
  }

  /** Nhà vừa xong hay vừa lên cấp: bụi tung, tàn lửa bốc quanh nhà, lá bay. big: thêm pháo tàn lửa. */
  cheer(id: Building, big: boolean): void {
    const house = this.houses.get(id);
    if (!house || !this.awake) return;
    this.puff(id);
    if (reducedMotion()) return;
    const now = performance.now() / 1000;
    const wide = house.view.size * UNIT;
    const { x, y } = house.root;
    this.bursts.play("soc", x, y + wide * 0.05, { size: wide * 2.1 });
    this.bursts.play("nang_cap", x, y - wide * 0.25, { size: wide * 1.9, delay: 130 });
    if (big) this.bursts.play("mung", x, y - wide * 0.7, { size: wide * 2.6, delay: 420 });
    this.motes.emit("loe", x, y - wide * 0.2, wide * 1.1, now, 0xffc46a);
    for (let i = this.motes.many(40); i > 0; i--) this.motes.emit("boc", x + (Math.random() - 0.5) * wide * 1.1, y + (Math.random() - 0.35) * wide * 0.5, UNIT * 1.5, now, i % 3 ? 0xffc15a : 0xfff0c0);
    for (let i = this.motes.many(18); i > 0; i--) this.motes.emit("tan", x, y - wide * 0.3, UNIT * 1.5, now, 0xffb14a);
    for (let i = this.motes.many(10); i > 0; i--) this.motes.emit("la", x + (Math.random() - 0.8) * wide, y - wide * (0.4 + Math.random() * 0.7), UNIT, now);
  }

  resize(width: number, height: number): void { this.ground.resize(width, height); }

  /** Góc trên bên trái của trại trên màn hình, và số điểm của một ô. */
  aim(x: number, y: number, tile: number): void { this.camera = { x, y, tile }; }

  show(look: CampLook): void {
    this.look = look;
    this.wall.show(look.plot, look.wall, !look.houses.some((h) => h.id === "tuong"));
    const placed = look.houses.filter((h) => !h.held && h.id !== "tuong");
    const laid = `${look.plot}|${placed.map((h) => `${h.id},${h.x},${h.y}`).join("|")}`;
    if (laid !== this.laid) {
      this.laid = laid;
      const hub = placed.find((h) => h.id === "nha_chinh") ?? placed[0];
      const paths = hub ? placed.filter((h) => h !== hub).flatMap((h) => {
        const way = walk(look.plot, placed, door(hub, look.plot), door(h, look.plot));
        return way.slice(1).map(([x, y], i) => [...way[i]!, x, y] as [number, number, number, number]);
      }) : [];
      this.ground.paint(look.plot, placed, paths);
      this.sow(look.plot, placed, paths);
      for (const w of this.walkers) { w.path = []; w.post = null; w.rest = 0; }
    }
    this.drawMarks(look);
    this.settle(look);
    const cast = `${look.faction}|${look.people.join()}`;
    if (this.awake && cast !== this.cast) {
      this.cast = cast;
      this.gatherPeople(look);
    }
  }

  /** detail: một điểm màn hình bằng mấy điểm ảnh thật. */
  frame(detail: number): void {
    const now = performance.now() / 1000;
    const dt = Math.min(0.1, now - this.last);
    this.last = now;
    const { x, y, tile } = this.camera;
    this.ground.look(x, y, tile, now);
    this.world.position.set(x, y);
    this.world.scale.set(tile / UNIT);
    const still = reducedMotion();
    for (const house of this.houses.values()) this.liven(house, now, dt, still);
    rigStage()?.look(null, (tile / UNIT) * detail);
    for (const w of this.walkers) this.stroll(w, now, still ? 0 : dt);
    if (!still && this.look && now > this.nextLeaf) {
      this.nextLeaf = now + 0.7 + Math.random() * 1.6;
      const size = this.look.plot * UNIT;
      this.motes.emit("la", (Math.random() * 1.3 - 0.4) * size, (Math.random() * 1.1 - 0.3) * size * CAMP_FLAT, UNIT, now);
    }
    if (!still && this.look && now > this.nextFly) {
      this.nextFly = now + 0.12 + Math.random() * 0.2;
      const size = this.look.plot * UNIT;
      this.motes.emit("dom", (Math.random() * 1.4 - 0.2) * size, (Math.random() * 1.4 - 0.2) * size * CAMP_FLAT, UNIT * 0.8, now, 0xc8ff7a);
    }
    if (!still && quality.budget.sway) for (const { sprite, phase } of this.woods) sprite.skew.x = Math.sin(now * 0.9 + phase) * 0.022 + Math.sin(now * 2.1 + phase * 1.7) * 0.008;
    if (!still && this.look && now > this.nextMist) {
      this.nextMist = now + 1.3 + Math.random() * 1.5;
      const size = this.look.plot * UNIT;
      this.motes.emit("suong", (Math.random() * 1.6 - 0.5) * size, (Math.random() * 1.3 - 0.15) * size * CAMP_FLAT, UNIT * 1.2, now, 0xb8cdf0);
    }
    this.motes.update(now, dt);
    this.bursts.update();
  }

  /** Bụi tung lên quanh chân nhà khi đặt xuống hoặc nâng cấp xong. */
  puff(id: Building): void {
    const house = this.houses.get(id);
    if (!house) return;
    const now = performance.now() / 1000;
    for (let i = 0; i < 22; i++) {
      const a = (i / 22) * Math.PI * 2;
      const r = house.view.size * 0.42 * UNIT;
      this.motes.emit("bui", house.root.x + Math.cos(a) * r, house.root.y + Math.sin(a) * r * CAMP_FLAT, UNIT * 1.6, now, 0x9c8f7c);
    }
  }

  destroy(): void {
    this.motes.clear();
    this.bursts.clear();
    this.ground.destroy();
    this.root.destroy({ children: true });
  }

  private drawMarks({ plot, grid, houses }: CampLook): void {
    const g = this.marks.clear();
    if (grid) {
      for (let i = 0; i <= plot; i++) {
        g.moveTo(i * UNIT, 0).lineTo(i * UNIT, plot * UNIT * CAMP_FLAT);
        g.moveTo(0, i * UNIT * CAMP_FLAT).lineTo(plot * UNIT, i * UNIT * CAMP_FLAT);
      }
      g.stroke({ color: 0xfff6dc, width: 2, alpha: 0.3 });
    }
    for (const h of houses) {
      if (!h.held) continue;
      const box = [h.x * UNIT + 4, h.y * UNIT * CAMP_FLAT + 4, h.size * UNIT - 8, h.size * UNIT * CAMP_FLAT - 8] as const;
      const color = h.held === "fits" ? 0x7fe08a : 0xff6a4d;
      g.roundRect(...box, 18).fill({ color, alpha: 0.34 }).stroke({ color, width: 6, alpha: 0.95 });
    }
  }

  private settle(look: CampLook): void {
    const keep = new Set<Building>();
    for (const view of look.houses) {
      const art = view.id;
      const single = `${art}_1`;
      const key = this.shots[`${art}_${view.look}`] ? `${art}_${view.look}` : single;
      const shot = this.shots[key];
      if (!shot) continue;
      const textures = this.fetchArt(key, shot);
      const old = this.houses.get(view.id);
      if (!textures) {
        if (old) { old.view = view; keep.add(view.id); this.stand(old); }
        continue;
      }
      let house = old;
      if (!house || house.key !== key) {
        house?.root.destroy({ children: true });
        house = this.build(view, key, shot, textures, look.faction);
        this.houses.set(view.id, house);
      }
      keep.add(view.id);
      house.view = view;
      house.tint.tint = FACTION_COLOR[look.faction];
      this.stand(house);
    }
    for (const [id, house] of this.houses) {
      if (keep.has(id)) continue;
      house.root.destroy({ children: true });
      this.houses.delete(id);
    }
    this.fires = [...this.houses.values()].filter(({ view }) => view.raising === null && !view.broken && !view.held)
      .flatMap(({ shot, root }) => (shot.lua ?? []).map(([x, y]): [number, number] => [root.x + ((x - shot.x) * UNIT) / shot.px, root.y + ((y - shot.y) * UNIT) / shot.px + 0.35 * UNIT]));
  }

  /** Hình từng nhà tải khi cần, tải xong thì bày lại cảnh. */
  private fetchArt(key: string, { mau, den }: Shot): [Texture, Texture | null, Texture | null] | null {
    const [body, tint, light] = [this.art.get(key), this.art.get(`${key}_mau`), this.art.get(`${key}_den`)];
    if (body && (!mau || tint) && (!den || light)) return [body, tint ?? null, light ?? null];
    if (!this.pending.has(key)) {
      this.pending.add(key);
      Promise.all([key, ...(mau ? [`${key}_mau`] : []), ...(den ? [`${key}_den`] : [])].map(async (name) => {
        this.art.set(name, await keepImage(`/cong_trinh/${name}.webp`));
      })).then(() => { if (!this.root.destroyed && this.look) this.show(this.look); }, (error) => console.warn("Không tải được hình nhà", key, error));
    }
    return null;
  }

  private build(view: CampHouse, key: string, shot: Shot, [texture, overlay, lit]: [Texture, Texture | null, Texture | null], faction: Faction): House {
    const root = new Container();
    const [body, ghost, tint] = [new Sprite(texture), new Sprite(texture), new Sprite(overlay ?? Texture.EMPTY)];
    ghost.alpha = 0.3;
    ghost.visible = false;
    tint.tint = FACTION_COLOR[faction];
    const inner: Container = new Container({ children: [ghost, body, tint] });
    const banners = (shot.co ?? []).map(([x, y, width], i) => {
      const [cloth, dye] = [new Sprite(), new Sprite()];
      dye.tint = FACTION_COLOR[faction];
      const pole = new Container({ x, y, scale: width / FLAG_WIDTH, children: [cloth, dye] });
      inner.addChild(pole);
      return { cloth, tint: dye, phase: i * 4 + view.x };
    });
    // Ánh lửa hắt lên nhà và mặt đất, chụp riêng nên có thể bập bùng.
    const light = lit && shot.den ? new Sprite({ texture: lit, x: shot.den[0], y: shot.den[1], scale: shot.den[2], blendMode: "add" }) : null;
    if (light) inner.addChild(light);
    const glows = [...(shot.sang ?? []), ...(shot.lua ?? [])].map(([x, y, size], i) => {
      const sprite = new Sprite({ texture: this.bits.quang!, anchor: 0.5, x, y: y - size * 0.2, tint: 0xff9a3c, blendMode: "add" });
      inner.addChild(sprite);
      return { sprite, phase: i * 2.1 + view.x, size: size * (shot.sang && i < shot.sang.length ? 1.3 : 2.6) };
    });
    const flames = (shot.lua ?? []).map(([x, y, size], i) => {
      const sprite = new Sprite({ texture: this.bits.lua_00!, x, y });
      sprite.anchor.copyFrom(this.bits.lua_00!.defaultAnchor ?? { x: 0.5, y: 1 });
      sprite.scale.set((size * 1.5) / this.bits.lua_00!.orig.height);
      inner.addChild(sprite);
      return { sprite, phase: i * 5 + view.y };
    });
    inner.pivot.set(shot.x, shot.y);
    inner.scale.set(UNIT / shot.px);
    root.addChild(inner);
    this.things.addChild(root);
    return { root, body, ghost, tint, flames, glows, light, banners, shot, key, view };
  }

  private stand(house: House): void {
    const { root, view, body, ghost, tint, shot } = house;
    root.position.set((view.x + view.size / 2) * UNIT, (view.y + view.size / 2) * UNIT * CAMP_FLAT);
    root.zIndex = view.held ? 1e6 : root.y + view.size * 0.2 * UNIT * CAMP_FLAT;
    root.alpha = view.held ? 0.6 : 1;
    const full = this.art.get(house.key)!;
    // Nhà đang dựng mọc dần từ chân lên, phần chưa dựng chỉ thấy mờ.
    ghost.visible = view.raising !== null;
    if (view.raising !== null) {
      const shown = Math.max(2, Math.round(shot.h * view.raising));
      if (body.texture !== full) body.texture.destroy();
      body.texture = new Texture({ source: full.source, frame: new Rectangle(0, shot.h - shown, shot.w, shown) });
      body.y = shot.h - shown;
    } else if (body.texture !== full) {
      body.texture.destroy();
      body.texture = full;
      body.y = 0;
    }
    tint.visible = view.raising === null;
    body.tint = view.held === "blocked" ? 0xffb0a0 : view.broken ? 0x9a8f88 : 0xffffff;
    const burning = view.raising === null && !view.broken;
    for (const { sprite } of [...house.flames, ...house.glows]) sprite.visible = burning;
    if (house.light) house.light.visible = burning;
    for (const { cloth } of house.banners) cloth.parent!.visible = view.raising === null;
    // Đang dựng hay đang nâng cấp thì có giàn giáo quanh nhà: cả giàn đứng sau nhà, mấy trụ phía trước đè lên trên.
    const busy = view.working && !view.held && Boolean(this.scaffold);
    if (busy && !house.scaffold) house.scaffold = this.frameUp(root, view.size);
    for (const part of house.scaffold ?? []) part.visible = busy;
  }

  private frameUp(root: Container, size: number): Sprite[] {
    const texture = this.scaffold!;
    const { width: w, height: h } = texture;
    const scale = (size * UNIT * 1.12) / w;
    // Góc trên trái, bề ngang, bề cao của từng mảng, tính theo phần của hình.
    const parts = [[0, 0, 1, 1], [0, 0.26, 0.3, 0.5], [0.52, 0.38, 0.48, 0.62], [0.38, 0.8, 0.2, 0.2]] as const;
    return parts.map(([x, y, width, height], i) => {
      const sprite = new Sprite(i ? new Texture({ source: texture.source, frame: new Rectangle(x * w, y * h, width * w, height * h) }) : texture);
      sprite.scale.set(scale);
      sprite.position.set((x - 0.5) * w * scale, (y - 0.64) * h * scale);
      if (i) root.addChild(sprite);
      else root.addChildAt(sprite, 0);
      return sprite;
    });
  }

  private liven(house: House, now: number, dt: number, still: boolean): void {
    const { flames, glows, light, banners, shot, root, view } = house;
    if (light) light.alpha = still ? 0.95 : 0.9 + Math.sin(now * 7.3 + view.x) * 0.05 + Math.sin(now * 17.1 + view.y * 2) * 0.035 + Math.sin(now * 2.7 + view.x * 3) * 0.05;
    for (const { cloth, tint, phase } of banners) {
      const at = `co_bay_${String(still ? 0 : Math.floor(now * 11 + phase) % BANNER_FRAMES).padStart(2, "0")}`;
      const [body, dye] = [this.trees[at], this.trees[`${at}_mau`]];
      if (!body || !dye) continue;
      cloth.texture = body;
      tint.texture = dye;
      cloth.anchor.copyFrom(body.defaultAnchor!);
      tint.anchor.copyFrom(dye.defaultAnchor!);
    }
    for (const { sprite, phase } of flames) sprite.texture = this.bits[`lua_${String(still ? 4 : Math.floor(now * 18 + phase) % 20).padStart(2, "0")}`]!;
    for (const { sprite, phase, size } of glows) {
      const k = still ? 1 : 1 + Math.sin(now * 9 + phase) * 0.05 + Math.sin(now * 23 + phase * 3) * 0.04;
      sprite.scale.set((size * k) / sprite.texture.orig.width);
      sprite.alpha = 0.3 * k;
    }
    if (still || view.held) return;
    const k = UNIT / shot.px;
    const from = ([x, y]: Spot): [number, number] => [root.x + (x - shot.x) * k, root.y + (y - shot.y) * k];
    if (view.raising === null && !view.broken) {
      for (const spot of shot.khoi ?? []) if (Math.random() < dt * 1.5) this.motes.emit("khoi", ...from(spot), UNIT * (0.7 + spot[2] / 160), now, 0x8c98ad);
      for (const spot of shot.lua ?? []) if (Math.random() < dt * 1.3) this.motes.emit("tia", ...from(spot), UNIT, now, 0xffb04d);
    }
    if (view.working && Math.random() < dt * 3) {
      this.motes.emit("bui", root.x + (Math.random() - 0.5) * view.size * 0.8 * UNIT, root.y + Math.random() * view.size * 0.3 * UNIT, UNIT, now, 0x9c8f7c);
    }
  }

  /** Trồng rừng quanh trại, rải cụm cỏ và đá trong trại ở chỗ không vướng nhà và đường. */
  private sow(plot: number, houses: readonly CampHouse[], paths: readonly (readonly [number, number, number, number])[]): void {
    const sown = this.laid;
    if (sown === this.sown) return;
    this.sown = sown;
    for (const { sprite } of this.woods) sprite.destroy();
    this.woods.length = 0;
    const plant = (name: string, x: number, y: number, size: number, flip: boolean) => {
      const texture = this.trees[name];
      if (!texture) return;
      const sprite = new Sprite(texture);
      sprite.anchor.copyFrom(texture.defaultAnchor ?? { x: 0.5, y: 0.9 });
      sprite.scale.set(((flip ? -1 : 1) * size * UNIT) / TREE_PX, (size * UNIT) / TREE_PX);
      sprite.position.set(x * UNIT, y * UNIT * CAMP_FLAT);
      sprite.zIndex = sprite.y;
      const k = 0.9 + hash(Math.round(x * 9), Math.round(y * 9), 5) * 0.1;
      sprite.tint = (Math.round(255 * k) << 16) | (Math.round(255 * Math.min(1, k + 0.03)) << 8) | Math.round(255 * k);
      this.woods.push({ sprite, phase: x * 0.7 + y * 0.4 });
    };
    const kinds = ["cay_tron_1", "cay_tron_2", "cay_bup_1", "cay_bup_2", "cay_thap_1", "cay_tron_3", "cay_bup_3", "cay_thap_2"];
    for (let y = -WOODS; y < plot + WOODS; y++) {
      for (let x = -WOODS; x < plot + WOODS; x++) {
        const [cx, cy] = [x + hash(x, y, 1), y + hash(x, y, 2)];
        const r = 3.5;
        const out = Math.hypot(Math.max(0, r - cx, cx - plot + r), Math.max(0, r - cy, cy - plot + r)) - r;
        const roll = hash(x, y, 3);
        const flip = hash(x, y, 4) > 0.5;
        const size = 0.85 + hash(x, y, 6) * 0.4;
        const south = cy > plot - 1;
        // Chừa dải đất dưới chân tường.
        if (cx > -1.5 && cx < plot + 1.5 && cy > -1 && cy < plot + 4.3 && !(cx > 0.1 && cx < plot - 0.1 && cy > 0.2 && cy < plot - 0.2)) continue;
        if (out > (south ? 2.4 : 1.1)) {
          if (roll < 0.34) plant(kinds[Math.floor(hash(x, y, 7) * (out > 2 ? 5 : 8))]!, cx, cy, size, flip);
          else if (roll < 0.52) plant(hash(x, y, 7) > 0.5 ? "bui_1" : "bui_2", cx, cy, size, flip);
          else if (roll < 0.56) plant("da_1", cx, cy, size, flip);
        } else if (out > -0.2) {
          if (roll < 0.3) plant(hash(x, y, 7) > 0.5 ? "bui_1" : "bui_2", cx, cy, size * 0.85, flip);
          else if (roll < 0.42) plant(hash(x, y, 7) > 0.6 ? "goc_cay" : "da_3", cx, cy, size * 0.8, flip);
          else if (roll < 0.7) plant(hash(x, y, 7) > 0.5 ? "co_1" : "co_3", cx, cy, size, flip);
        } else {
          const near = houses.some((h) => cx > h.x - 0.3 && cx < h.x + h.size + 0.3 && cy > h.y - 0.3 && cy < h.y + h.size + 0.5)
            || paths.some(([ax, ay, bx, by]) => Math.hypot(cx - (ax + bx) / 2, cy - (ay + by) / 2) < 0.9);
          if (near) continue;
          if (roll < 0.2) plant(hash(x, y, 7) > 0.45 ? "co_1" : "co_3", cx, cy, size * 0.85, flip);
          else if (roll < 0.235) plant("da_3", cx, cy, size * 0.8, flip);
          else if (roll < 0.255) plant("bui_2", cx, cy, size * 0.7, flip);
        }
      }
    }
    this.things.addChild(...this.woods.map(({ sprite }) => sprite));
  }

  private gatherPeople({ people, faction }: CampLook): void {
    for (const { root } of this.walkers) root.destroy({ children: true });
    this.walkers = Array.from({ length: people.length ? WALKERS : 0 }, (_, i): Walker => {
      const code = people[i % people.length]!;
      const [body, tint, shade] = [new Sprite(Texture.EMPTY), new Sprite(Texture.EMPTY), new Sprite({ texture: Texture.EMPTY, tint: 0x05070f })];
      tint.tint = FACTION_COLOR[faction];
      const root = new Container({ children: [shade, body, tint], visible: false });
      root.scale.set(PERSON);
      this.things.addChild(root);
      const walker: Walker = { root, body, tint, shade, code, model: null, path: [], step: 0, rest: i * 0.8, dir: 2, speed: 0.7 + (i % 3) * 0.12, phase: i * 0.37, post: null, rig: null, heading: Math.PI / 2 };
      const flat = () => { if (!root.destroyed) loadModel(code, root)?.then((model) => { walker.model = model; }, () => undefined); };
      if (isRigged(code)) loadRig(code, root).then((troop) => { walker.rig = new RigBody(troop, FACTION_COLOR[faction], walker.phase); }, flat);
      else flat();
      return walker;
    });
  }

  /** Người đi từ cửa nhà này sang cửa nhà khác, tới nơi thì đứng nghỉ một lát. */
  private stroll(w: Walker, now: number, dt: number): void {
    if ((!w.model && !w.rig) || !this.look) return;
    const houses = this.look.houses.filter((h) => !h.held && h.id !== "tuong");
    // Nhà dựng xong thì thợ bỏ chỗ đi làm việc khác.
    if (w.post && !houses.some((h) => h.id === w.post!.house && (h.working || YARDS.has(h.id)))) [w.post, w.rest] = [null, 0];
    if (!w.path.length || w.step >= w.path.length - 1) {
      // Đang dựng nhà thì làm tới khi xong, không bỏ đi giữa chừng.
      const busy = w.post && houses.some((h) => h.id === w.post!.house && h.working);
      if (!busy) w.rest -= dt;
      if (w.rest <= 0 || !w.root.visible) this.wander(w, houses, this.look.plot);
    }
    const next = w.path[w.step + 1];
    if (next) {
      const [dx, dy] = [next[0] * UNIT - w.root.x, next[1] * UNIT * CAMP_FLAT - w.root.y];
      const left = Math.hypot(dx, dy / CAMP_FLAT);
      const go = w.speed * UNIT * dt;
      if (left <= go) {
        w.root.position.set(next[0] * UNIT, next[1] * UNIT * CAMP_FLAT);
        w.step++;
      } else {
        w.root.x += (dx / left) * go;
        w.root.y += (dy / left) * go;
      }
      if (left > 1) this.turn(w, Math.atan2(dy / CAMP_FLAT, dx));
    } else if (w.post) this.turn(w, w.post.heading);
    const toil = !next && w.post !== null;
    w.root.zIndex = w.root.y;
    if (w.rig) {
      w.rig.show(w.body, { clip: next ? "di" : toil ? "danh" : "dung", heading: w.heading, speed: (w.speed * UNIT) / PERSON }, now, w.root.x, w.root.y, PERSON);
      w.body.tint = this.warmth(w.root)[0];
      return;
    }
    if (!w.model) return;
    const [action, fps, frames] = next ? ["di", 11, 8] : toil ? ["danh", 9, 8] : ["dung", 5, 4];
    const { name, flip } = frameOf(w.model, w.code, action, w.dir, Math.floor((now + w.phase) * fps) % frames);
    const body = w.model.body[name];
    if (!body) return;
    w.body.texture = body;
    w.body.anchor.copyFrom(body.defaultAnchor ?? { x: 0.5, y: 1 });
    w.body.scale.x = flip;
    this.lightWalker(w, body, flip);
    const overlay = w.model.tint[`${name}_mau`];
    w.tint.visible = Boolean(overlay);
    if (!overlay) return;
    w.tint.texture = overlay;
    w.tint.anchor.copyFrom(overlay.defaultAnchor ?? { x: 0.5, y: 1 });
    w.tint.scale.x = flip;
  }

  /** heading tính trên mặt đất, còn dir là một trong 8 hướng nhìn trên màn hình. */
  private turn(w: Walker, heading: number): void {
    w.heading = heading;
    w.dir = (Math.round((Math.atan2(Math.sin(heading) * CAMP_FLAT, Math.cos(heading)) / Math.PI) * 4) + 8) % 8;
  }

  /** Chọn nơi đi tiếp. Thợ ưu tiên nhà đang dựng, rồi tới bãi, mỗi người giữ một chỗ. Hết chỗ thì đi dạo như mọi người. */
  private wander(w: Walker, houses: readonly CampHouse[], plot: number): void {
    w.post = null;
    const pick = <T>(list: readonly T[]): T | undefined => list[Math.floor(Math.random() * list.length)];
    const here = w.path.at(-1);
    const start = pick(houses);
    if (!start) return;
    const from: [number, number] = here ? [Math.floor(here[0]), Math.floor(here[1])] : door(start, plot);
    let post: Walker["post"] = null;
    if (w.code === WORKER) {
      const taken = this.walkers.flatMap((other) => (other.post ? [other.post] : []));
      const open = (h: CampHouse) => workPosts(h, plot)
        .filter((p) => !houses.some((o) => p.x > o.x && p.x < o.x + o.size && p.y > o.y && p.y < o.y + o.size))
        .filter((p) => !taken.some((t) => Math.hypot(t.x - p.x, t.y - p.y) < 0.8))
        .map((p) => ({ ...p, house: h.id }));
      let free = houses.filter((h) => h.working).flatMap(open);
      // Bãi chỉ cần một người làm.
      if (!free.length) free = houses.filter((h) => YARDS.has(h.id) && !taken.some((t) => t.house === h.id)).flatMap(open);
      post = pick(free) ?? null;
    }
    const goal: [number, number] = post ? [Math.floor(post.x), Math.floor(post.y)] : door(pick(houses)!, plot);
    const [driftX, driftY] = [(Math.random() - 0.5) * 0.7, (Math.random() - 0.5) * 0.5];
    const path = walk(plot, houses, from, goal).map(([x, y]): [number, number] => [x + driftX, y + driftY]);
    w.step = 0;
    w.rest = (post ? 6 : 2) + Math.random() * 5;
    if (post && path.length) {
      path.push([post.x, post.y]);
      w.post = post;
    }
    w.path = path;
    if (path.length && !w.root.visible) {
      w.root.position.set(path[0]![0] * UNIT, path[0]![1] * UNIT * CAMP_FLAT);
      w.root.visible = true;
    }
  }

  /** Đứng gần lửa thì người ấm sáng lên. Trả về màu nhuộm, độ gần lửa từ 0 đến 1, và hướng ngược ngọn lửa. */
  private warmth(root: Container): [tint: number, warm: number, away: number] {
    let near = Infinity;
    let away = 0;
    for (const [x, y] of this.fires) {
      const [dx, dy] = [root.x - x, (root.y - y) / CAMP_FLAT];
      const distance = Math.hypot(dx, dy) / UNIT;
      if (distance < near) [near, away] = [distance, Math.atan2(dy * CAMP_FLAT, dx)];
    }
    const warm = Math.max(0, 1 - near / FIRE_REACH);
    const [r, g, b] = [MOONLIT[0] + warm * 0.3, MOONLIT[1] + warm * 0.02, MOONLIT[2] - warm * 0.35].map((v) => Math.round(255 * Math.min(1, v))) as [number, number, number];
    return [(r << 16) | (g << 8) | b, warm, away];
  }

  /** Người gần lửa đổ bóng ra phía ngược ngọn lửa. */
  private lightWalker({ root, body, shade }: Walker, texture: Texture, flip: number): void {
    const [tint, warm, away] = this.warmth(root);
    body.tint = tint;
    shade.visible = warm > 0.05;
    if (!shade.visible) return;
    shade.texture = texture;
    shade.anchor.copyFrom(body.anchor);
    shade.alpha = 0.5 * warm;
    shade.scale.set(flip * 0.9, 0.55 + (1 - warm) * 0.5);
    shade.rotation = away + Math.PI / 2;
  }
}
