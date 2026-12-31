import { AnimatedSprite, Application, Container, Graphics, RenderLayer, Sprite, Text, UniformGroup, Texture } from "pixi.js";
import { Viewport } from "pixi-viewport";
import {
  type Faction, type FerryTransfer,
  type Ring,
  PASS, PASS_NAME, type PassView, BEAST, CHUNK, FLAG, FOG_CELL, GENERAL, RING, RINGS, SIEGE, bossHurt, countTroops, facePoint, isSolo, leaderHp, marchAt, meterAt, ringAt, wallLeft, type BattleView, type BossView, type Disaster, type General, type Building, type FlagView, type OtherEntity, type OwnUnit, type Site, barrierAt, OUTPOST, Tile, tuning, cargoCount } from "@game/shared";
import { audio, roarOf, type Sound } from "../fx/audio.ts";
import { reducedMotion } from "../fx/motion.ts";
import { Numbers } from "../fx/numbers.ts";
import { magnified } from "../show.ts";
import { Particles } from "../fx/particles.ts";
import { FrameWatch, quality } from "../fx/quality.ts";
import { keepImage, keepSheet } from "../fx/sheets.ts";
import { GROUND_AT, EffectPlayer, keepEffects, type Effect } from "../fx/effects.ts";
import { BattleCues } from "../fx/events.ts";
import type { GameClient } from "../net.ts";
import { LOW } from "../screen.ts";
import { Barrier } from "./barrier.ts";
import { Actor, FACTION_COLOR, frameOf, loadModel, type ActorLook, type Model } from "./actor.ts";
import { battleAt, routed } from "./battleClock.ts";
import { dockFleet, homeDock, moorings } from "./dockFleet.ts";
import { onParts } from "./hit.ts";
import { ferryTransferFrame } from "./ferryTransfer.ts";
import { mainBranch } from "./branch.ts";
import { DragGuide } from "./dragGuide.ts";
import { canDrag, type DragTag, type Drop } from "./dragOrder.ts";
import { gathered } from "./gather.ts";
import { castOrder, land, launch } from "./battleFx.ts";
import { BOSS_HEIGHT, BossSprite, bossLook } from "./bossSprite.ts";
import { CampScene, type CampLook } from "./campScene.ts";
import { closeRigStage, isRigged, openRigStage, rigStage } from "./rigStage.ts";
import { RigGroup } from "./rigWear.ts";
import { createDecor, destroyAll, noDecor, swayDecor, type Decor } from "./decor.ts";
import { ArmyGlow, LightLayers, Livery, type NightArt, type Spots } from "./lights.ts";
import { Sky } from "./sky.ts";
import { REGION_ZOOM, RegionLayer } from "./regions.ts";
import { drawTerritory } from "./territory.ts";
import { createChunkGeometry, GROUND_DETAIL, GROUND_TEXTURES, GroundChunk, TILE_H, TILE_W, WAVE_TEXTURE } from "./ground.ts";

const MIN_ZOOM = 0.16;
const MAX_ZOOM = 1.8;
/** Thu nhỏ quá mức này thì bỏ cây cỏ, vì không còn nhìn ra mà vẫn tốn máy. */
const DECOR_ZOOM = 0.34;
const CAMP_CLEARING = 5.2;
/** Bè kê dưới cờ và sàn dưới trại dựng trên mặt nước, vẽ bằng art/flux/ve_be.py. Tranh cỡ gấp đôi. lift: mặt sàn nằm cao hơn tâm tranh chừng này. */
function raft(texture: Texture, lift: number): Sprite {
  const sprite = new Sprite(texture);
  sprite.anchor.set(0.5);
  sprite.scale.set(0.5);
  sprite.position.set(0, lift);
  return sprite;
}

/** Ký hiệu liên minh, kèm số đạo trong thành. Lúc đang dựng đã có thanh tiến độ riêng. */
function flagLabel({ ally, garrison }: FlagView): string {
  return garrison ? `${ally.tag} · ${garrison} đạo` : ally.tag;
}

const CAMP_SCALE = 0.95;
const OUTPOST_CLEARING = 2.6;
const OUTPOST_SCALE = 0.9;
/** Thu nhỏ quá mức này thì bỏ số cấp trên bãi và bầy thú cho đỡ rối. */
const SITE_LABEL_ZOOM = 0.62;
const SITE_ZOOM = 0.22;
/** Số cấp trên bản đồ không bao giờ nhỏ hơn mức này so với cỡ chữ gốc. */
const LABEL_SCALE = 1.25;
/** Trinh sát chỉ là một con chim đi lẻ, vẽ nhỏ để không che trại. */
const SCOUT_SCALE = 0.55;
/** Hai bên đứng cách tâm chừng này khi đánh. */
const FIGHT_GAP = 62;
/** Đạo mới rời trại trong chừng này mili giây thì còn hô Thúc Gió. */
/** Trùm to nên phải dọn cây rộng hơn trại. Quân đứng trong khoảng này là đang vây trùm. */
const BOSS_CLEARING = 10;

/** Đàn cá quẫy: số khung và tốc độ. */
const FISH = { frames: 12, fps: 9 };
/** Gió chỉ thổi khi nhìn đủ gần để thấy, đỡ tốn máy. */
const SWAY_ZOOM = 0.45;

import { BOSS_POINTS, STRIKE_EVERY, drawGateBar, gateDrop, gateHealth, siegeSpot } from "./siege.ts";
import { createBuildBar, type BuildBar } from "./buildBar.ts";
interface SiteView { root: Container; label: Text; /** Nền của số cấp. */ badge: Graphics; /** Thú có hoạt cảnh đứng thở, cá quẫy. */ play?: (seconds: number) => void; livery: Livery; size: number }

/** Trại chính, hoặc doanh trại dựng ngoài bản đồ. */
interface CampView { root: Container; sprite: Sprite; label: Text; livery: Livery; look: string; bar?: BuildBar }

interface FlagSprite { view: FlagView; root: Container; float: Sprite; label: Text; bar?: BuildBar }

interface Chunk { ground: GroundChunk; decor: Decor; dirty: boolean; decorDirty: boolean }

export interface MapEvents {
  /** Nhấn giữ đạo quân của mình rồi kéo tới chỗ khác và buông ra. open: mở thẻ của chỗ vừa buông, như khi bấm vào. */
  onDrag(unit: OwnUnit, drop: Drop, open: () => void): void;
  /** Đang kéo ngang qua chỗ này: bảng tên nên ghi gì. */
  onDragTag(unit: OwnUnit, drop: Drop): DragTag;
  onGround(x: number, y: number, screenX: number, screenY: number): void;
  /** Bấm vào đất lúc bản đồ đang thu nhỏ và tô màu từng vùng. */
  onRegion(x: number, y: number): void;
  onUnit(unitId: string): void;
  onSite(siteId: string): void;
  onFlag(flagId: string): void;
  /** Doanh trại của mình. */
  onOutpost(id: string): void;
  /** Trại hoặc đạo quân của người khác. */
  onOther(id: string): void;
  /** spot: chỗ nào trong hai chỗ của Song Tướng Bùn, trùm khác luôn là 0. */
  onBoss(id: string, spot: number): void;
  onPass(gate: Faction, ring: Ring): void;
  onCamp(): void;
  /** Tướng của mình vừa ra lệnh trong trận đang xem. */
  onOrder(chief: General): void;
  onMove(): void;
  /** Card đồ họa bị lấy mất hoặc vẽ lỗi liên tục, phải dựng lại bản đồ. */
  onLost(): void;
}

/** Chỗ đang nhìn, để dựng lại bản đồ mà không nhảy về trại. */
export interface MapPlace { x: number; y: number; scale: number }
/** Vẽ lỗi liền chừng này khung thì dựng lại. */
const MAX_FAULTS = 5;

/** Đoàn Chạy Đói và Đám Cướp Đói: cả nhóm nằm trong một hình. Chưa có gói hình thì vẽ vài người gánh gồng thay vào. */
function createBand(bandit = false): { root: Container; play: (seconds: number, vx: number, vy: number) => void } {
  return BAND[bandit ? "bandit" : "hungry"].every(({ code }) => isRigged(code)) ? createRiggedBand(bandit) : createFlatBand(bandit);
}

/** Người trong nhóm và chỗ đứng của từng người. */
const BAND = {
  hungry: [{ code: "chay_doi_ganh", x: 4, y: 12 }, { code: "chay_doi_me", x: -25, y: 2 }, { code: "chay_doi_ganh", x: -8, y: -16 }, { code: "chay_doi_me", x: 28, y: -6 }],
  bandit: [{ code: "cuop", x: 12, y: 12 }, { code: "cuop_duoc", x: -20, y: 4 }, { code: "cuop", x: -4, y: -14 }, { code: "cuop_duoc", x: 30, y: -6 }],
} as const;

type Band = ReturnType<typeof createBand>;

function createRiggedBand(bandit: boolean): Band {
  const root = new Container();
  let flat: Band | null = null;
  const group = new RigGroup(root, BAND[bandit ? "bandit" : "hungry"], 0xffffff, () => { flat = createFlatBand(bandit); root.addChild(flat.root); });
  let heading = Math.PI / 4;
  return { root, play: (seconds, vx, vy) => {
    if (flat) return flat.play(seconds, vx, vy);
    const [moving, at] = [vx !== 0 || vy !== 0, root.parent!];
    if (moving) heading = Math.atan2(vy, vx);
    group.show({ clip: moving ? "di" : "dung", heading, speed: Math.hypot(vx * TILE_W, vy * TILE_H) / at.scale.x }, seconds, at.x, at.y, at.scale.x);
  } };
}

function createFlatBand(bandit: boolean): Band {
  const root = new Container();
  const code = bandit ? "cuop_doi" : "chay_doi";
  const modelled = loadModel(code, root);
  if (!modelled) {
    root.addChild(drawBand(bandit));
    return { root, play: (seconds, vx, vy) => { root.y = vx || vy ? -Math.abs(Math.sin(seconds * 6)) * 3 : 0; } };
  }
  const sprite = root.addChild(new Sprite(Texture.EMPTY));
  let model: Model | null = null;
  modelled.then((loaded) => { model = loaded; }, () => undefined);
  let facing = 1;
  return { root, play: (seconds, vx, vy) => {
    const moving = vx !== 0 || vy !== 0;
    if (moving) facing = (Math.round((Math.atan2(vy * TILE_H, vx * TILE_W) / Math.PI) * 4) + 8) % 8;
    if (!model || root.destroyed) return;
    const { name, flip } = frameOf(model, code, moving ? "di" : "dung", facing, Math.floor(seconds * (moving ? 12 : 5)) % (moving ? 8 : 4));
    const texture = model.body[name];
    if (!texture) return;
    sprite.texture = texture;
    sprite.anchor.copyFrom(texture.defaultAnchor ?? { x: 0.5, y: 0.8 });
    sprite.scale.set(flip, 1);
  } };
}

function drawBand(bandit: boolean): Graphics {
  const g = new Graphics();
  for (const [x, y, coat, s] of [[-17, -4, 0x8a6a4a, 1], [16, -5, 0x6d7a5a, 1], [0, 0, 0xa07a52, 1.12], [-8, 8, 0x74624f, 0.72], [22, 7, 0x93795c, 0.72]] as const) {
    g.ellipse(x, y, 9 * s, 4 * s).fill({ color: 0x000000, alpha: 0.18 });
    g.poly([x - 7 * s, y, x - 5 * s, y - 17 * s, x + 5 * s, y - 17 * s, x + 7 * s, y]).fill(bandit ? 0x8c2f1f : coat).stroke({ color: 0x3a2f26, width: 1.5 });
    g.circle(x, y - 21 * s, 5 * s).fill(0xe3b98f).stroke({ color: 0x3a2f26, width: 1.5 });
    g.poly([x - 9 * s, y - 22 * s, x, y - 31 * s, x + 9 * s, y - 22 * s]).fill(0xd9bd7a).stroke({ color: 0x3a2f26, width: 1.5 });
  }
  g.moveTo(-15, -13).lineTo(15, -13).stroke({ color: 0x5d4128, width: 2.5 });
  for (const x of [-15, 15]) g.moveTo(x, -13).lineTo(x, -7).stroke({ color: 0x5d4128, width: 1.5 }).roundRect(x - 5, -8, 10, 7, 2).fill(0xb98a55).stroke({ color: 0x3a2f26, width: 1.2 });
  return g;
}

/** Hướng con thú canh ổ quay mặt. Không lật hình để bóng đổ luôn về một phía. */
const LAIR_SIDES = ["dn", "n", "d"] as const;
const LAIR_HEADINGS = { dn: Math.PI / 4, n: Math.PI / 2, d: 0 } as const;

/** Chiều cao phần dưới màn hình mà thẻ trinh sát, thẻ đạo quân và menu che. */
const CARDS = 250;
/** Giữ chừng này, hay trượt tay quá HOLD_SLIP điểm khi đang đè lên quân, thì nhấc được đạo quân lên. */
const HOLD_MS = 300;
const HOLD_SLIP = 8;
/** Ngón tay cách mép chừng này điểm thì bản đồ cuộn theo, nhanh nhất EDGE_SPEED điểm một giây. */
const EDGE = 60;
const EDGE_SPEED = 700;
/** Khoảng chừa trên đầu trùm cho tên và thanh máu. */
const BOSS_HEADROOM = 40;

export class MapView {
  private readonly app = new Application();
  private viewport!: Viewport;
  private readonly groundLayer = new Container();
  private readonly landLayer = new Graphics();
  private readonly barrier = new Barrier();
  private readonly pathLayer = new Graphics();
  private readonly objectLayer = new Container({ sortableChildren: true });
  private readonly lights = new LightLayers();
  /** Chữ và huy hiệu vẽ trên lớp ánh sáng, để lửa không làm nhòe. */
  private readonly captions = new RenderLayer();
  private readonly armyGlows = new Map<string, ArmyGlow>();
  private art: NightArt = { textures: {}, glows: {}, spots: {}, bits: {} };
  private swayTurn = 0;
  private readonly wallLayer = new Graphics();
  /** Chữ dưới từng thanh rào, để người chơi biết đó là gì. */
  private readonly wallNames = new Map<string, Text>();
  private readonly wallTexts = new Container();
  private regions: RegionLayer | null = null;
  private effects: EffectPlayer | null = null;
  private readonly cues = new BattleCues();
  /** Trận đã đưa góc nhìn tới một lần, để người chơi kéo đi thì không bị giật lại. */
  private readonly framed = new Set<string>();
  /** Các mặt rào đã thấy vỡ, để mỗi mặt chỉ báo một lần. */
  private readonly walls = new Map<string, boolean>();
  private active = false;
  private camp: CampScene | null = null;
  private campLook: CampLook | null = null;
  private campAim: [number, number, number] = [0, 0, 40];
  private lastQuiet = 0;
  private motes: Particles | null = null;
  private readonly numbers = new Numbers();
  /** Số đội đang đánh ở khung hình trước, để biết lúc nào nên gộp số máu. */
  private fighters = 0;
  private lastMote = 0;
  private sky: Sky | null = null;
  /** Hiệu ứng tính theo màn hình: sét. */
  private skyBursts: EffectPlayer | null = null;
  private storm: Disaster | null = null;
  private readonly watch = new FrameWatch();
  private lastFrame = 0;
  private faults = 0;
  private lost = false;
  /** Độ rung còn lại của khung nhìn, tính bằng điểm màn hình. */
  private tremor = 0;
  private relevel = () => {};
  private readonly marker = new Graphics();
  private readonly guide = new DragGuide();
  private tag: { key: string; at: number; value: DragTag } | null = null;
  /** Ngón tay đang đè lên một đạo của mình. held: đã giữ đủ lâu, đang kéo đạo đó đi. */
  private press: { pointer: number; unit: OwnUnit; x: number; y: number; from: { x: number; y: number }; timer: number; held: boolean } | null = null;
  private readonly gates = new Map<string, GateSite>();
  /** Đạo đang đứng ở ải: số lính lần trước, để biết vừa trúng đợt tên. */
  private readonly besiegers = new Map<string, { fit: number; strike: number; at: number }>();
  /** Nhịp ra đòn gần nhất của từng đạo đang công ải. */
  private readonly strikes = new Map<string, number>();
  /** Nhịp đánh trùm của từng đạo, và số lính bị thương đã nảy lên. */
  private readonly raids = new Map<string, { beat: number; hurt: number }>();
  /** Mức máu trùm đã báo và lúc báo, theo từng con trên bản đồ. */
  private readonly bossMarks = new Map<string, { mark: number; noted: number }>();
  private readonly uniforms = new UniformGroup({ uTime: { value: 0, type: "f32" }, uLod: { value: 0, type: "f32" } });
  private readonly geometry = createChunkGeometry();
  private readonly chunks = new Map<string, Chunk>();
  private readonly actors = new Map<string, Actor>();
  private readonly ferryTransfers = new Map<string, { transfer: FerryTransfer; start: number }>();
  private readonly camps = new Map<string, CampView>();
  private readonly wharves = new Map<string, { root: Container; label: Text; livery: Livery }>();
  /** Các đạo đang nghỉ trong doanh trại: không vẽ ra ngoài, bấm vào chỗ đó là mở doanh trại. */
  private readonly sheltered = new Set<string>();
  /** Khoảng đất trống quanh từng trại. Giữ cả trại đã khuất tầm nhìn, để cây không mọc rồi biến mất liên tục. */
  private readonly campSpots = new Map<string, { x: number; y: number; clear: number }>();
  private readonly bosses = new Map<string, BossSprite>();
  private readonly bands = new Map<string, Container>();
  private readonly bandPlay = new Map<string, (seconds: number, vx: number, vy: number) => void>();
  private readonly sites = new Map<string, SiteView>();
  private readonly flags = new Map<string, FlagSprite>();
  /** Hình cột cờ có khối, chỉ có khi gói hình đã nằm trong assets. */
  private drawnFlags: ReadonlyMap<string, FlagView> = new Map();
  private drawnLand: { flags: ReadonlyMap<string, FlagView>; width: number } | null = null;
  /** Chỗ có bãi hay bầy thú, để cây cỏ trang trí không mọc đè lên. */
  private readonly siteSpots = new Map<string, Site[]>();
  private grounds: Texture[] = [];
  private wave!: Texture;
  private textures: Record<string, Texture> = {};
  private selectedId: string | null = null;
  private lastViewAt = 0;
  private destroyed = false;
  private readonly client: GameClient;
  private readonly events: MapEvents;

  constructor(client: GameClient, events: MapEvents) {
    this.client = client;
    this.events = events;
  }

  async mount(host: HTMLElement, place: MapPlace | null = null): Promise<void> {
    await this.app.init({
      preference: "webgl", resizeTo: host, background: 0x1a2740, antialias: false, autoDensity: true,
      // Điện thoại mật độ 3x vẽ ở 2x là đủ nét và nhẹ hơn gấp đôi. Máy yếu vẽ thưa hơn nữa.
      resolution: Math.min(devicePixelRatio, quality.budget.resolution),
      // Hình khuất lâu thì trả chỗ trên card đồ họa, cần lại thì tự nạp.
      gcMaxUnusedTime: 20_000, gcFrequency: 10_000,
    });
    if (this.destroyed) return this.app.destroy(true);
    this.app.canvas.addEventListener("webglcontextlost", () => this.giveUp());
    openRigStage(this.app.renderer);
    const ground = (name: string) => keepImage(`/nen/${name}.webp`, true);
    const [map, glows, piles, pileGlows, pileSpots, lairs, lairGlows, poles, poleGlows, tents, tentGlows, spots, poleSpots, tentSpots, gates, gateGlows, gateSpots, towns, chasm, chasmFloor, bits, thrown, grounds, wave, food, health, flagRaft, campRaft, fort, fortCloth, wharfArt, wharfGlows, wharfSpots] = await Promise.all([
      keepSheet("/canh/ban_do@2x.json"),
      keepSheet("/canh/ban_do_den@2x.json"),
      keepSheet("/canh/vat_lieu@2x.json"),
      keepSheet("/canh/vat_lieu_den@2x.json"),
      fetch("/canh/vat_lieu_diem.json").then((res) => res.json() as Promise<Record<string, Spots>>),
      keepSheet("/canh/o_thu@2x.json"),
      keepSheet("/canh/o_thu_den@2x.json"),
      keepSheet("/canh/co_lm@2x.json"),
      keepSheet("/canh/co_lm_den@2x.json"),
      keepSheet("/canh/doanh_trai@2x.json"),
      keepSheet("/canh/doanh_trai_den@2x.json"),
      fetch("/canh/ban_do_diem.json").then((res) => res.json() as Promise<Record<string, Spots>>),
      fetch("/canh/co_lm_diem.json").then((res) => res.json() as Promise<Record<string, Spots>>),
      fetch("/canh/doanh_trai_diem.json").then((res) => res.json() as Promise<Record<string, Spots>>),
      keepSheet("/canh/ai@2x.json"),
      keepSheet("/canh/ai_den@2x.json"),
      fetch("/canh/ai_diem.json").then((res) => res.json() as Promise<Record<string, Spots>>),
      // Trại chính bản nét, đè lên bản cũ còn nằm trong gói ban_do.
      keepSheet("/canh/thanh@2x.json"),
      keepSheet("/canh/vuc@2x.json"),
      keepImage("/canh/vuc_mat.webp", true),
      keepSheet("/hieu_ung/hat@2x.json"),
      keepSheet("/hieu_ung/dan@2x.json"),
      Promise.all(GROUND_TEXTURES.map(ground)),
      ground(WAVE_TEXTURE),
      keepImage("/bieu_tuong/luong.webp"),
      keepImage("/bieu_tuong/benh.webp"),
      keepImage("/canh/be_co.webp"),
      keepImage("/canh/be_trai.webp"),
      keepImage("/canh/thanh_co.webp"),
      keepImage("/canh/thanh_co_mau.webp"),
      keepSheet("/canh/ben@2x.json"),
      keepSheet("/canh/ben_den@2x.json"),
      fetch("/canh/ben_diem.json").then((res) => res.json() as Promise<Record<string, Spots>>),
      document.fonts.load("800 13px 'Nunito'", "Đội quân"),
    ]);
    if (this.destroyed) return this.app.destroy(true);
    this.rafts = { flag: flagRaft, camp: campRaft };
    this.fort = { walls: fort, cloth: fortCloth };
    const specks = { ...bits.textures, ...thrown.textures };
    this.textures = { ...map.textures, ...piles.textures, ...lairs.textures, ...poles.textures, ...tents.textures, ...gates.textures, ...towns.textures, ...wharfArt.textures };
    this.art = { textures: this.textures, glows: { ...glows.textures, ...pileGlows.textures, ...lairGlows.textures, ...poleGlows.textures, ...tentGlows.textures, ...gateGlows.textures, ...wharfGlows.textures }, spots: { ...spots, ...pileSpots, ...poleSpots, ...tentSpots, ...gateSpots, ...wharfSpots }, bits: bits.textures };
    this.barrier.load(chasm.textures, chasmFloor);
    this.grounds = grounds;
    this.wave = wave;

    host.appendChild(this.app.canvas);
    this.viewport = new Viewport({ screenWidth: host.clientWidth, screenHeight: host.clientHeight, events: this.app.renderer.events });
    this.viewport.drag().pinch().wheel({ smooth: 4 }).decelerate({ friction: 0.93 }).clampZoom({ minScale: MIN_ZOOM, maxScale: MAX_ZOOM });
    this.regions = new RegionLayer({ food, health });
    this.viewport.addChild(this.groundLayer, this.regions.tint, this.landLayer, this.barrier.root, this.pathLayer, this.marker, this.lights.pools, this.objectLayer, this.lights.lit, this.captions, this.wallLayer, this.wallTexts, this.regions.names);
    this.effects = new EffectPlayer();
    this.motes = new Particles(specks);
    this.viewport.addChild(this.motes.layer, this.motes.glow);
    this.viewport.addChild(this.effects.layer, this.numbers.layer, this.guide);
    this.listenDrag();
    this.setActive(this.active);
    this.app.stage.addChild(this.viewport);
    this.viewport.setZoom(host.clientWidth < 700 || host.clientHeight <= LOW ? 0.75 : 1);
    if (place) this.viewport.setZoom(place.scale);

    const camp = this.client.getSnapshot().player!.camp;
    this.focus(place?.x ?? camp.x, place?.y ?? camp.y);
    this.skyBursts = new EffectPlayer();
    this.sky = new Sky(specks, this.skyBursts, () => audio.play("sam", 0.35));
    this.sky.set(this.storm);
    this.app.stage.addChild(this.sky.root, this.skyBursts.layer);
    this.relevel = quality.subscribe(() => this.applyLevel());
    this.applyLevel();
    // Giữ sẵn hình các hiệu ứng hay dùng, để lần đầu không bị trễ rồi bỏ mất.
    keepEffects(["no", "chem", "soc", "lenh", "nang_cap", "mung", "hoi_phuc", "khien", "trieu", "set"]);
    this.viewport.on("clicked", ({ world, screen }) => this.click(world.x, world.y, screen.x, screen.y));
    this.viewport.on("moved", () => this.events.onMove());
    this.app.renderer.on("resize", () => {
      this.viewport.resize(this.app.screen.width, this.app.screen.height);
      this.camp?.resize(this.app.screen.width, this.app.screen.height);
    });
    // Mở thêm mây thì vẽ lại đất liên minh, vì chỉ vẽ phần đã mở.
    this.client.onCells = (cells) => { this.drawnLand = null; this.markDirty(cells); };
    this.client.onSites = (sites) => this.addSpots(sites);
    this.addSpots([...this.client.sites.values()]);
    this.app.ticker.add(() => this.guard());
    this.camp = await CampScene.load(specks);
    if (this.destroyed) return this.camp.destroy();
    this.app.stage.addChildAt(this.camp.root, 1);
    this.camp.resize(this.app.screen.width, this.app.screen.height);
    this.camp.aim(...this.campAim);
    if (this.campLook) this.camp.show(this.campLook);
    this.setActive(this.active);
  }

  destroy(): void {
    this.destroyed = true;
    this.endDrag();
    this.relevel();
    this.effects?.clear();
    this.skyBursts?.clear();
    this.motes?.clear();
    this.camp?.destroy();
    this.client.onCells = () => {};
    this.client.onSites = () => {};
    closeRigStage();
    if (this.app.canvas?.parentNode) this.app.destroy(true, { children: true });
  }

  /** Bản đồ và trại dùng chung một khung vẽ, mỗi lúc chỉ hiện một cảnh. */
  setActive(active: boolean): void {
    this.active = active;
    if (this.viewport) this.viewport.visible = active;
    if (this.camp) this.camp.root.visible = !active;
    if (!active) {
      this.endDrag();
      this.effects?.clear();
      this.clearMovers();
      this.numbers.clear();
    }
    this.camp?.setAwake(!active);
  }

  /** Đang nhìn chỗ nào, để dựng lại đúng chỗ đó. */
  get place(): MapPlace | null {
    if (!this.viewport) return null;
    const { x, y } = this.viewport.center;
    return { x: x / TILE_W, y: y / TILE_H, scale: this.viewport.scale.x };
  }

  /** Thời tiết đang phủ lên trại mình, null là trời quang. */
  setStorm(kind: Disaster | null): void {
    this.storm = kind;
    this.sky?.set(kind);
  }

  /** Rung khung nhìn. strength: số điểm màn hình lúc mạnh nhất. */
  shake(strength: number): void {
    if (quality.budget.shake && !reducedMotion()) this.tremor = Math.min(14, Math.max(this.tremor, strength));
  }

  /** Mừng công ngay tại trại: pháo tàn lửa, tàn sáng và lá bay quanh nhà. */
  cheerCamp(building: Building, big: boolean): void { this.camp?.cheer(building, big); }

  /** Đội quân, đoàn người và bầy thú chỉ giữ hình khi bản đồ đang mở, để vào trại thì trả bộ nhớ. */
  private clearMovers(): void {
    for (const glow of this.armyGlows.values()) glow.destroy();
    this.armyGlows.clear();
    for (const map of [this.actors, this.bands] as Map<string, Container>[]) {
      for (const item of map.values()) item.destroy({ children: true });
      map.clear();
    }
    this.bandPlay.clear();
    this.ferryTransfers.clear();
    for (const { root, livery } of this.sites.values()) {
      livery.destroy();
      root.destroy({ children: true });
    }
    this.sites.clear();
    for (const { root } of this.bosses.values()) root.destroy({ children: true });
    this.bosses.clear();
  }

  private applyLevel(): void {
    const { resolution, fps } = quality.budget;
    this.app.ticker.maxFPS = fps;
    const wanted = Math.min(devicePixelRatio, resolution);
    if (this.app.renderer.resolution === wanted) return;
    this.app.renderer.resolution = wanted;
    this.app.resize();
  }

  private giveUp(): void {
    if (this.lost || this.destroyed) return;
    this.lost = true;
    this.app.ticker?.stop();
    this.events.onLost();
  }

  /** Lỗi ở một khung hình không được làm đứng cả bản đồ. Lỗi mãi thì dựng lại từ đầu. */
  private guard(): void {
    const now = performance.now();
    if (this.lastFrame && !document.hidden && this.watch.feed(now - this.lastFrame)) quality.lower();
    this.lastFrame = now;
    try {
      this.frame();
      this.faults = 0;
    } catch (error) {
      if (++this.faults === 1) console.error("Khung hình bị lỗi", error);
      if (this.faults >= MAX_FAULTS) this.giveUp();
    }
  }

  showCampScene(look: CampLook): void {
    this.campLook = look;
    this.camp?.show(look);
  }

  aimCamp(x: number, y: number, tile: number): void {
    this.campAim = [x, y, tile];
    this.camp?.aim(x, y, tile);
  }

  puffCamp(building: Building): void {
    this.camp?.puff(building);
  }

  playAtCamp(name: Effect): void {
    const { x, y } = this.client.getSnapshot().player!.camp;
    const size = 260 * Math.max(1, 0.5 / this.viewport.scale.x);
    this.effects?.play(name, (x + 0.5) * TILE_W, (y + 0.5) * TILE_H - size * GROUND_AT, { size });
  }

  /**
   * Pháo mừng thắng trận, bắn ngay trên chỗ vừa đánh. Nằm trong bản đồ nên trôi theo khi kéo,
   * trận ở ngoài khung nhìn thì không thấy. x, y: ô trong sổ trận. Đang ở trại thì thôi.
   */
  cheerBattle(x: number, y: number, rounds: number): void {
    if (!this.active || !this.viewport) return;
    const size = 260 * Math.max(1, 0.5 / this.viewport.scale.x);
    const [px, py] = [(x + 0.5) * TILE_W, (y + 0.5) * TILE_H - size * 0.4];
    // Chờ số sát thương tắt rồi mới bắn. Đợt sau lệch sang hai bên và nhỏ hơn.
    for (let i = 0; i < rounds; i++) this.effects?.play("mung", px + [0, -0.4, 0.4][i % 3]! * size, py, { size: i ? size * 0.7 : size, delay: 1_100 + i * 420 });
  }

  /** Trận đang thấy trên màn hình: lao vào nhau thì va chạm, rồi lần lượt từng bên chém trúng bên kia. */
  private battleEffects(key: string, since: number, now: number, strike: number, x: number, y: number, boost: number, sides: readonly [string, string], roar?: Sound): void {
    const { clash, slash } = this.cues.cue(key, since, now, strike);
    const [px, py] = [x * TILE_W, y * TILE_H];
    const { motes, effects } = this;
    if (!this.active || !motes || !effects || (!clash && !slash) || !this.viewport.getVisibleBounds().contains(px, py)) return;
    const at = performance.now() / 1000;
    if (clash) {
      audio.play("va_cham");
      audio.play("ho_xung_tran");
      // Lính hô trước, bên kia gầm đáp lại.
      if (roar) audio.play(roar, 0.6);
      effects.play("soc", px, py - 6 * boost, { size: 250 * boost });
      for (let i = motes.many(18); i > 0; i--) motes.emit("bui", px + (Math.random() - 0.5) * 120 * boost, py + 8 * boost, 95 * boost, at, 0xa8957a);
      this.shake(5);
    }
    if (!slash) return;
    const side = strike % 2 === 0 ? 0 : 1;
    const toward = side === 0 ? 1 : -1;
    const hit = [px + toward * FIGHT_GAP * 0.55 * boost, py - 20 * boost] as const;
    const from = [px - toward * FIGHT_GAP * 0.95 * boost, py - 30 * boost] as const;
    launch(motes, sides[side], from, hit, boost, at, (heavy) => {
      if (this.destroyed || !this.active) return;
      land(motes, effects, sides[side], hit, toward, boost, performance.now() / 1000);
      audio.play("chem");
      if (heavy) this.shake(4);
    });
  }

  /** Tướng cất tiếng: vòng hô loang ra theo màu phe, rồi tung đòn riêng của tướng. toward: hướng quân địch, 0 là không có. */
  private callOrder(actor: Actor, order: string, boost: number, toward = 0, reach = toward * 2 * FIGHT_GAP * boost): void {
    const { motes, effects } = this;
    if (!this.active || !motes || !effects) return;
    const seconds = performance.now() / 1000;
    const [x, y] = [actor.x, actor.y - 26 * boost];
    effects.play("lenh", x, y - 60 * boost, { size: 250 * boost });
    castOrder(motes, effects, order, [x, y], reach, boost, seconds);
    motes.emit("loe", x, y - 40 * boost, 130 * boost, seconds, actor.color);
    for (let i = motes.many(22); i > 0; i--) motes.emit("tan", x, y - 50 * boost, 120 * boost, seconds, i % 2 ? actor.color : 0xffe9a8);
    this.shake(5);
  }

  /** aside: bề rộng phần bên phải đang bị thẻ che, tính bằng điểm màn hình. Chỗ cần xem nằm giữa phần còn lại. */
  focus(x: number, y: number, aside = 0): void {
    if (this.viewport) this.viewport.moveCenter(x * TILE_W + aside / 2 / this.viewport.scale.x, y * TILE_H);
  }

  /** Như focus, nhưng đặt chỗ cần xem cao hơn giữa màn, khỏi bị thẻ đạo quân ở đáy che. */
  reveal(x: number, y: number): void {
    if (this.viewport) this.focus(x, y + Math.min(CARDS, this.viewport.screenHeight * 0.4) / 2 / this.viewport.scale.y / TILE_H);
  }

  /**
   * Đỉnh đầu của người đang nói trên màn hình, để đặt lời thoại. who: mã tướng của mình hoặc mã trùm.
   * null: đang không vẽ người đó, hoặc họ ở ngoài khung nhìn.
   */
  headOf(who: string): { x: number; y: number } | null {
    if (!this.viewport || !this.active) return null;
    const { units, bosses } = this.client.getSnapshot();
    const heads: { from: Container; y: number }[] = [];
    for (const { id, army } of units) {
      const actor = army?.leaders?.chief === who ? this.actors.get(id) : undefined;
      if (actor && !actor.hidden) heads.push({ from: actor, y: actor.overhead });
    }
    for (const boss of bosses.list) {
      if (boss.boss !== who) continue;
      for (const [id, { root }] of this.bosses) if (id.startsWith(`boss:${boss.id}:`)) heads.push({ from: root, y: -BOSS_HEIGHT - BOSS_HEADROOM });
    }
    const canvas = this.app.canvas.getBoundingClientRect();
    for (const { from, y } of heads) {
      const at = from.toGlobal({ x: 0, y });
      // Đầu vừa ló khỏi mép trên mà người còn trong màn thì vẫn hiện, bong bóng tự lùi xuống.
      if (at.x >= 0 && at.x <= canvas.width && at.y >= -40 && at.y <= canvas.height) return { x: at.x + canvas.x, y: at.y + canvas.y };
    }
    return null;
  }

  /** Phóng to hay thu nhỏ quanh giữa màn hình, cho nút trên bản đồ. */
  zoom(by: number): void {
    if (this.viewport) this.viewport.setZoom(Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, this.viewport.scale.x * by)), true);
  }

  /** Phần đang thấy trên màn hình, tính theo ô, cho bản đồ nhỏ. */
  get seen(): { x: number; y: number; width: number; height: number } | null {
    if (!this.viewport) return null;
    const { x, y, width, height } = this.viewport.getVisibleBounds();
    return { x: x / TILE_W, y: y / TILE_H, width: width / TILE_W, height: height / TILE_H };
  }

  select(unitId: string | null): void {
    this.selectedId = unitId;
  }

  /** land: vẽ thêm phần đất sẽ có nếu cắm cờ ở đây. */
  showTarget(target: { x: number; y: number } | null, land = false): void {
    this.marker.clear();
    if (!target) return;
    if (land) {
      this.marker.ellipse((target.x + 0.5) * TILE_W, (target.y + 0.5) * TILE_H, FLAG.radius * TILE_W, FLAG.radius * TILE_H)
        .fill({ color: 0xffffff, alpha: 0.1 }).stroke({ color: 0xffffff, width: 3, alpha: 0.7 });
    }
    this.marker.ellipse((target.x + 0.5) * TILE_W, (target.y + 0.5) * TILE_H, 22, 13)
      .fill({ color: 0xffffff, alpha: 0.2 }).stroke({ color: 0xffffff, width: 3 });
  }

  private click(wx: number, wy: number, sx: number, sy: number): void {
    this.find(wx, wy, sx, sy).open();
  }

  /** Thứ nằm dưới điểm (wx, wy) và việc mở thẻ của nó. dragged: đang kéo đạo này đi, nên bỏ qua đạo quân của mình. */
  private find(wx: number, wy: number, sx: number, sy: number, dragged = false): { drop: Drop; open: () => void } {
    const reach = 40 / Math.min(1, this.viewport.scale.x);
    let nearest: { distance: number; drop: Drop; open: () => void } | null = null;
    const offer = (x: number, y: number, lift: number, within: number, kind: Drop["kind"], id: string | undefined, open: () => void) => {
      const distance = Math.hypot(x * TILE_W - wx, (y * TILE_H - lift - wy) * 1.3);
      if (distance < within && distance < (nearest?.distance ?? Infinity)) nearest = { distance, open, drop: { kind, id, x: Math.floor(x), y: Math.floor(y) } };
    };
    const { units, player, flags } = this.client.getSnapshot();
    for (const flag of flags.values()) offer(flag.x + 0.5, flag.y + 0.5, 56, Math.max(72, reach), "flag", flag.id, () => this.events.onFlag(flag.id));
    const { wharf } = this.client.getSnapshot();
    if (wharf) offer(wharf.x + 0.5, wharf.y + 0.5, 30, Math.max(60, reach), "outpost", wharf.id, () => this.events.onOutpost(wharf.id));
    for (const { id, x, y } of this.client.getSnapshot().outposts) offer(x + 0.5, y + 0.5, 20, Math.max(50, reach), "outpost", id, () => this.events.onOutpost(id));
    for (const other of this.client.others.values()) {
      if (other.kind === "scout" || this.sheltered.has(other.id)) continue;
      const { x, y } = predict(other, this.client.now());
      const built = other.kind === "camp" || other.kind === "outpost" || other.kind === "wharf";
      offer(x, y, built ? 30 : 14, built ? 60 : reach, "other", other.id, () => this.events.onOther(other.id));
    }
    for (const unit of dragged ? [] : units) {
      if (this.sheltered.has(unit.id) || this.inFort(unit)) continue;
      const { x, y } = this.client.unitPosition(unit);
      offer(x, y, 14, reach, "unit", unit.id, () => this.events.onUnit(unit.id));
    }
    if (this.viewport.scale.x >= SITE_ZOOM) {
      for (const site of this.client.sites.values()) offer(site.x + 0.5, site.y + 0.5, 16, Math.max(44, reach), "site", site.id, () => this.events.onSite(site.id));
    }
    for (const boss of this.client.getSnapshot().bosses.list) {
      const size = this.bossBoost;
      for (const [i, [x, y]] of bossSpots(boss, this.client.now()).entries()) offer(x, y, (BOSS_HEIGHT / 2) * size, Math.max(105 * size, reach), "boss", boss.id, () => this.events.onBoss(boss.id, i));
    }
    offer(player!.camp.x + 0.5, player!.camp.y + 0.5, 30, 70, "camp", undefined, () => this.events.onCamp());
    if (nearest) return nearest;
    // Ải quá to để đo bằng một vòng tròn: trúng đâu trên hình hay tên đều chọn. Xét sau cùng để quân, trùm đứng đè lên vẫn bấm được.
    for (const pass of this.client.getSnapshot().passes) {
      const gate = this.gates.get(`${pass.gate}:${pass.ring}`);
      if (gate && onParts(gate.root, gate.parts, wx, wy)) return { drop: { kind: "pass", x: pass.x, y: pass.y }, open: () => this.events.onPass(pass.gate, pass.ring) };
    }
    const [x, y] = [Math.floor(wx / TILE_W), Math.floor(wy / TILE_H)];
    const region = this.viewport.scale.x < REGION_ZOOM && this.client.getSnapshot().spiral.on;
    return { drop: { kind: "ground", x, y }, open: () => (region ? this.events.onRegion(x, y) : this.events.onGround(x, y, sx, sy)) };
  }

  /** Đè lên một đạo của mình rồi kéo thì đạo đó đi theo tay. Kéo từ chỗ khác mới là kéo bản đồ. */
  private listenDrag(): void {
    const canvas = this.app.canvas;
    canvas.addEventListener("pointerdown", (e) => {
      // Ngón thứ hai là đang chụm để phóng to, thôi việc kéo quân.
      if (!e.isPrimary) return this.endDrag();
      if (e.button !== 0 || !this.active) return;
      this.endDrag();
      const unit = this.draggableAt(e.offsetX, e.offsetY);
      if (!unit) return;
      const press = { pointer: e.pointerId, unit, x: e.offsetX, y: e.offsetY, from: { x: e.offsetX, y: e.offsetY } };
      this.press = { ...press, timer: window.setTimeout(() => this.grab(), HOLD_MS), held: false };
    });
    canvas.addEventListener("pointermove", (e) => {
      const { press } = this;
      if (!press || e.pointerId !== press.pointer) return;
      [press.x, press.y] = [e.offsetX, e.offsetY];
      // Đè lên quân rồi kéo đi ngay, không đợi, thì vẫn là kéo quân chứ không kéo bản đồ.
      if (!press.held && Math.hypot(press.x - press.from.x, press.y - press.from.y) > HOLD_SLIP) this.grab();
    });
    canvas.addEventListener("pointerup", (e) => {
      const { press } = this;
      if (!press || e.pointerId !== press.pointer) return;
      this.endDrag();
      if (!press.held) return;
      const at = this.viewport.toWorld(e.offsetX, e.offsetY);
      // Giữ rồi buông tại chỗ thì như bấm vào.
      if (Math.hypot(e.offsetX - press.from.x, e.offsetY - press.from.y) <= HOLD_SLIP) return this.click(at.x, at.y, e.offsetX, e.offsetY);
      const { drop, open } = this.find(at.x, at.y, e.offsetX, e.offsetY, true);
      this.events.onDrag(press.unit, drop, open);
    });
    canvas.addEventListener("pointercancel", () => this.endDrag());
    // Điện thoại nhấn giữ lâu thì hiện bảng chọn của trình duyệt, chặn đi.
    canvas.addEventListener("contextmenu", (e) => e.preventDefault());
  }

  private draggableAt(sx: number, sy: number): OwnUnit | null {
    const at = this.viewport.toWorld(sx, sy);
    const reach = 40 / Math.min(1, this.viewport.scale.x);
    let best: { unit: OwnUnit; distance: number } | null = null;
    for (const unit of this.client.getSnapshot().units) {
      if (!unit.army || unit.army.garrison || this.sheltered.has(unit.id) || this.inFort(unit)) continue;
      const { x, y } = this.client.unitPosition(unit);
      const distance = Math.hypot(x * TILE_W - at.x, (y * TILE_H - 14 - at.y) * 1.3);
      // Bấm trúng đâu trên hình cũng được, kể cả đầu tướng hay lính đứng rìa, không riêng dưới chân.
      const drawn = this.actors.get(unit.id)?.getBounds();
      const onPicture = drawn !== undefined && sx >= drawn.x && sx <= drawn.x + drawn.width && sy >= drawn.y && sy <= drawn.y + drawn.height;
      if ((onPicture || distance < reach) && distance < (best?.distance ?? Infinity)) best = { unit, distance };
    }
    return best?.unit ?? null;
  }

  private grab(): void {
    if (!this.press || !this.active) return;
    this.press.held = true;
    // Đứng bản đồ lại để ngón tay kéo quân chứ không kéo đất.
    this.viewport.pause = true;
    this.app.canvas.setPointerCapture(this.press.pointer);
    navigator.vibrate?.(30);
    audio.play("cham_dat");
  }

  private endDrag(): void {
    const { press } = this;
    if (!press) return;
    this.press = null;
    this.tag = null;
    clearTimeout(press.timer);
    this.guide.hide();
    if (!press.held) return;
    // Đợi khung nhìn bỏ qua xong lần buông tay này rồi mới cho nó nghe lại, kẻo thành một lần bấm.
    setTimeout(() => {
      if (this.destroyed || this.press?.held) return;
      this.viewport.input.clear();
      this.viewport.plugins.get("drag", true)?.resume();
      this.viewport.pause = false;
    });
  }

  /** Đường nối từ đạo đang kéo tới ngón tay, và cuộn bản đồ khi ngón tay sát mép. */
  private drawDrag(dt: number): void {
    const { press } = this;
    if (!press?.held) return;
    const { units, player } = this.client.getSnapshot();
    const unit = units.find((u) => u.id === press.unit.id);
    // Đạo đang bận thì giữ được nhưng không kéo đường, buông ra sẽ được báo lý do. Về tới trại thì vẫn giữ.
    if (unit && !canDrag(unit)) return void this.guide.hide();
    const { width, height } = this.app.screen;
    const push = (at: number, size: number, near: number, far: number) => (at < near ? at / near - 1 : at > size - far ? 1 - (size - at) / far : 0);
    const [dx, dy] = [push(press.x, width, EDGE, EDGE), push(press.y, height, EDGE * 2, EDGE * 2)];
    const scale = this.viewport.scale.x;
    if (Math.hypot(press.x - press.from.x, press.y - press.from.y) > HOLD_SLIP && (dx || dy)) {
      const { x, y } = this.viewport.center;
      this.viewport.moveCenter(x + (dx * EDGE_SPEED * dt) / scale, y + (dy * EDGE_SPEED * dt) / scale);
      this.events.onMove();
    }
    const at = this.viewport.toWorld(press.x, press.y);
    const { drop } = this.find(at.x, at.y, press.x, press.y, true);
    const snapped = drop.kind !== "ground";
    const end = snapped ? { x: (drop.x + 0.5) * TILE_W, y: (drop.y + 0.5) * TILE_H } : at;
    const position = unit ? this.client.unitPosition(unit) : { x: player!.camp.x + 0.5, y: player!.camp.y + 2.5 };
    const [fromX, fromY] = [position.x * TILE_W, position.y * TILE_H];
    const key = `${drop.kind}:${drop.id ?? ""}`;
    const seconds = performance.now() / 1000;
    if (this.tag?.key !== key || seconds - this.tag.at > 0.5) this.tag = { key, at: seconds, value: this.events.onDragTag(press.unit, drop) };
    this.guide.draw({ x: fromX, y: fromY }, end, 1 / scale, seconds, this.tag.value);
  }

  private addSpots(sites: readonly Site[]): void {
    const cells = new Map<string, [number, number]>();
    for (const site of sites) {
      for (const [dx, dy] of [[-2, -2], [2, -2], [-2, 2], [2, 2]] as const) {
        const key = `${Math.floor((site.x + dx) / 4)},${Math.floor((site.y + dy) / 4)}`;
        const spot = this.siteSpots.get(key) ?? [];
        if (spot.some((s) => s.id === site.id)) continue;
        this.siteSpots.set(key, [...spot, site]);
        cells.set(`${Math.floor(site.x / 10)},${Math.floor(site.y / 10)}`, [Math.floor(site.x / 10), Math.floor(site.y / 10)]);
      }
    }
    if (cells.size) this.markDirty([...cells.values()]);
  }

  private markDirty(cells: readonly (readonly [number, number])[]): void {
    const per = CHUNK / 10;
    for (const [cx, cy] of cells) {
      // Mép mây và ranh giới đất tràn sang mảnh bên cạnh.
      for (const dx of [-1, 0, 1]) {
        for (const dy of [-1, 0, 1]) {
          const chunk = this.chunks.get(`${Math.floor((cx + dx) / per)},${Math.floor((cy + dy) / per)}`);
          if (chunk) chunk.dirty = chunk.decorDirty = true;
        }
      }
    }
  }

  private frame(): void {
    const seconds = performance.now() / 1000;
    const dt = Math.min(0.1, seconds - this.lastMote);
    this.lastMote = seconds;
    const { width, height } = this.app.screen;
    this.sky?.update(seconds, dt, width, height);
    this.skyBursts?.update();
    this.tremor = this.tremor < 0.3 ? 0 : this.tremor * Math.exp(-dt * 6.5);
    this.app.stage.position.set(Math.sin(seconds * 71) * this.tremor, Math.cos(seconds * 89) * this.tremor * 0.8);
    const scale = this.viewport.scale.x;
    if (!this.active) {
      this.camp?.frame(this.app.renderer.resolution);
      rigStage()?.flush();
      // Bản đồ đang khuất chỉ tính cầm chừng, đủ để máy chủ biết đang nhìn chỗ nào.
      if (seconds - this.lastQuiet >= 0.5) this.updateChunks(scale);
      if (seconds - this.lastQuiet >= 0.5) this.lastQuiet = seconds;
      return;
    }
    const pixels = scale * this.app.renderer.resolution;
    this.uniforms.uniforms.uTime = seconds;
    // Nền nửa cỡ thì mỗi tầng mờ lệch đi một bậc.
    this.uniforms.uniforms.uLod = Math.max(0, Math.log2((GROUND_DETAIL * (this.grounds[0]?.source.resolution ?? 1)) / pixels));
    this.updateChunks(scale);
    this.updateWind(seconds, scale);
    this.regions?.update(this.client.getSnapshot().spiral, scale, this.viewport.getVisibleBounds(), this.client.getSnapshot().player!.camp);
    this.updateLand(scale, seconds);
    rigStage()?.look(this.viewport.getVisibleBounds(), pixels);
    this.updateSites(scale, seconds);
    this.updateBosses(seconds);
    this.updateActors(seconds, scale);
    this.drawDrag(dt);
    rigStage()?.flush();
    this.drawWalls(scale);
    this.effects?.update();
    this.numbers.update(seconds);
    this.updateMotes(seconds, dt, scale);
  }

  /** Cây cỏ nghiêng theo gió. Mỗi khung hình chỉ làm một nửa số mảnh đất, mắt không nhận ra. */
  private updateWind(seconds: number, scale: number): void {
    if (scale < SWAY_ZOOM || !quality.budget.sway || reducedMotion()) return;
    this.swayTurn ^= 1;
    let i = 0;
    for (const { decor } of this.chunks.values()) if ((i++ & 1) === this.swayTurn) swayDecor(decor, seconds);
  }

  /** Bụi dưới chân quân, khói bếp các trại, lửa ở cờ cháy và lá bay qua khung nhìn. */
  private updateMotes(seconds: number, dt: number, scale: number): void {
    const { motes } = this;
    if (!motes) return;
    motes.update(seconds, dt);
    if (scale < DECOR_ZOOM || reducedMotion()) return;
    const view = this.viewport.getVisibleBounds();
    const often = (perSecond: number) => Math.random() < perSecond * dt;
    for (const actor of this.actors.values()) {
      if (actor.shouting && often(26)) motes.emit("boc", actor.x + (Math.random() - 0.5) * 110 * actor.scale.x, actor.y + 14, 90 * actor.scale.x, seconds, actor.color);
      if (actor.marching && often(7) && view.contains(actor.x, actor.y)) motes.emit("bui", actor.x + (Math.random() - 0.5) * 60, actor.y + 14, 60, seconds, 0xd9c39a);
    }
    for (const { root, sprite, livery } of this.camps.values()) if (view.contains(root.x, root.y)) livery.smoke(motes, root.x, root.y, sprite.scale.x, seconds, dt);
    for (const { root, livery, size } of this.sites.values()) if (root.visible && view.contains(root.x, root.y)) livery.smoke(motes, root.x, root.y, size * root.scale.x, seconds, dt);
    for (const { root, livery } of this.wharves.values()) if (view.contains(root.x, root.y)) livery.smoke(motes, root.x, root.y, 1, seconds, dt);
    for (const { root, livery } of this.gates.values()) if (view.contains(root.x, root.y)) livery.smoke(motes, root.x, root.y, 1, seconds, dt);
    // Sương đêm trôi ngang khung nhìn.
    if (often(0.9)) motes.emit("suong", view.x + (Math.random() * 1.2 - 0.3) * view.width, view.y + Math.random() * view.height, 130 / Math.max(scale, 0.5), seconds, 0xb8cdf0);
    if (often(5)) motes.emit("dom", view.x + Math.random() * view.width, view.y + Math.random() * view.height, 60 / Math.max(scale, 0.6), seconds, 0xc8ff7a);
    for (const { root, view: flag } of this.flags.values()) {
      if (flag.state !== "burning" || !view.contains(root.x, root.y)) continue;
      if (often(5)) motes.emit("khoi", root.x, root.y - 40, 110, seconds, 0x6b625c);
      if (often(12)) motes.emit("tia", root.x + (Math.random() - 0.5) * 30, root.y - 16, 100, seconds);
    }
    if (often(0.7)) motes.emit("la", view.x + Math.random() * view.width, view.y + Math.random() * view.height * 0.7, 110 / Math.max(scale, 0.5), seconds);
  }

  /** Chỉ dựng hình cho bãi và bầy thú trong khung nhìn. */
  private updateSites(scale: number, seconds: number): void {
    const bounds = this.viewport.getVisibleBounds();
    const inView = ({ x, y }: Site) =>
      x * TILE_W > bounds.x - 80 && x * TILE_W < bounds.x + bounds.width + 80 && y * TILE_H > bounds.y - 80 && y * TILE_H < bounds.y + bounds.height + 120;
    const fightingAt = new Set(this.client.getSnapshot().units.flatMap(({ army }) => (army?.task.kind === "fight" && army.task.battle ? [army.task.site] : [])));
    const boost = Math.max(1, 0.45 / scale);
    for (const [id, view] of this.sites) {
      const site = this.client.sites.get(id);
      if (site && scale >= SITE_ZOOM && inView(site)) continue;
      view.livery.destroy();
      view.root.destroy({ children: true });
      this.sites.delete(id);
    }
    if (scale < SITE_ZOOM) return;
    for (const site of this.client.sites.values()) {
      if (!inView(site)) continue;
      let view = this.sites.get(site.id);
      if (!view) {
        view = this.createSite(site);
        this.sites.set(site.id, view);
      }
      view.root.visible = !fightingAt.has(site.id);
      view.root.scale.set(boost);
      const mine = site.kind === "node" ? site.mine : undefined;
      view.root.alpha = mine?.opensAt ? 0.5 : site.busy ? 0.75 : 1;
      view.play?.(seconds);
      const burning = view.root.visible && site.kind !== "ruin";
      view.livery.visible = burning;
      if (burning) view.livery.update(view.root.x, view.root.y, view.size * boost, view.root.alpha * (site.kind === "beast" ? 0.45 : 1), seconds, site.kind === "dock" ? 150 * boost : 0);
      // Khung chứa đã phóng to sẵn, nên phần gắn trong đó không nhân thêm lần nữa.
      view.livery.root.scale.set(view.size);
      // Số cấp của bãi ngay cạnh không được vẽ đè lên đạo quân đang đánh.
      const crowded = [...fightingAt].some((id) => { const at = this.sites.get(id)?.root; return at !== undefined && Math.hypot(at.x - view.root.x, at.y - view.root.y) < TILE_H * 5 * boost; });
      // Quanh trùm cũng vậy: tên, thanh máu và quân đứng dưới chân trùm phải đọc được.
      const underBoss = [...this.bosses.values()].some(({ root }) => {
        const [dx, dy] = [Math.abs(root.x - view.root.x), view.root.y - root.y];
        return dx < TILE_H * 9 * this.bossBoost && dy > -TILE_H * 14 * this.bossBoost && dy < TILE_H * 9 * this.bossBoost;
      });
      view.label.visible = view.badge.visible = view.root.visible && !crowded && !underBoss && scale >= SITE_LABEL_ZOOM;
      const text = labelOf(site);
      const grow = Math.max(1, LABEL_SCALE / (boost * scale));
      if (view.label.text !== text || view.label.scale.x !== grow) {
        view.label.text = text;
        view.label.scale.set(grow);
        const width = Math.max(view.label.height, view.label.width + 6 * grow);
        view.badge.clear().roundRect(-width / 2, view.label.y, width, view.label.height, view.label.height / 2)
          .fill({ color: 0x17100b, alpha: 0.82 }).stroke({ color: 0xf3dca6, width: 1.5 * grow, alpha: 0.9 });
      }
    }
  }

  /** Đất liên minh và cột cờ. Chỉ vẽ lại khi cờ thay đổi hoặc phóng to thu nhỏ nhiều. */
  private updateLand(scale: number, seconds: number): void {
    const { flags } = this.client.getSnapshot();
    const width = 2 ** Math.round(Math.log2(3 / Math.max(scale, 0.2)));
    if (this.drawnLand?.flags !== flags || this.drawnLand.width !== width) {
      this.drawnLand = { flags, width };
      const before = this.drawnFlags;
      this.drawnFlags = flags;
      // Cây cỏ quanh cột cờ được dọn đi, cờ mất thì mọc lại.
      const moved = [...before.values()].filter((f) => !flags.has(f.id)).concat([...flags.values()].filter((f) => !before.has(f.id)));
      if (moved.length) this.markDirty(moved.map((f) => [Math.floor(f.x / FOG_CELL), Math.floor(f.y / FOG_CELL)]));
      this.landLayer.clear();
      drawRings(this.landLayer, width, this.client.getSnapshot().passes.length > 0);
      drawTerritory(this.landLayer, [...flags.values()].filter((f) => f.state === "live" || f.state === "burning"), width, (x, y) => this.client.tile(x, y) !== undefined);
      for (const [id, { root, view }] of this.flags) {
        if (flags.get(id) === view) continue;
        root.destroy({ children: true });
        this.flags.delete(id);
      }
      for (const view of flags.values()) if (!this.flags.has(view.id)) this.flags.set(view.id, this.createFlag(view));
    }
    const size = Math.max(1, 0.5 / scale);
    const now = this.client.now();
    const { pace } = this.client.getSnapshot();
    for (const { root, label, view, float, bar } of this.flags.values()) {
      if (bar && view.until !== null) bar.set(1 - ((view.until - now) / 1000 * pace) / FLAG.buildSeconds, (view.until - now) / 1000);
      float.visible = this.afloat(view.x, view.y);
      root.scale.set(size);
      const text = flagLabel(view);
      if (label.text !== text) label.text = text;
    }
  }

  private inFort({ march, army }: OwnUnit): boolean {
    if (march || army?.task.kind !== "guard") return false;
    const { ally, flags } = this.client.getSnapshot();
    return flags.get(army.task.flag)?.ally.id === ally?.id;
  }

  private rafts!: { flag: Texture; camp: Texture };
  private fort!: { walls: Texture; cloth: Texture };
  private afloat(x: number, y: number): boolean { return this.client.tile(x, y) === Tile.Water; }

  private createFlag(flag: FlagView): FlagSprite {
    const root = new Container();
    const { color } = flag.ally;
    // Thành cờ gốc to hơn một chút. Vải trên thành tô bằng màu liên minh.
    const scale = flag.first ? 0.31 : 0.27;
    const fort = new Container();
    for (const [texture, tint] of [[this.fort.walls, 0xffffff], [this.fort.cloth, color]] as const) {
      const sprite = new Sprite(texture);
      sprite.anchor.set(0.5, 0.68);
      sprite.scale.set(scale);
      sprite.tint = tint;
      fort.addChild(sprite);
    }
    // Bè nằm sẵn dưới thành, chỉ hiện khi chân thành là nước: mảnh bản đồ có thể tải sau, và nước còn dâng rút.
    const float = raft(this.rafts.flag, 8);
    root.addChild(float, fort);
    if (flag.state === "building") fort.alpha = 0.55;
    if (flag.state === "cut") fort.alpha = 0.6;
    if (flag.state === "burning") {
      const frames = Array.from({ length: 20 }, (_, i) => this.art.bits[`lua_${String(i).padStart(2, "0")}`]).filter((t) => t !== undefined);
      if (frames.length) for (const [x, y, height] of [[-40, 6, 44], [38, 10, 48], [0, -12, 70]] as const) {
        const fire = new AnimatedSprite({ textures: frames, animationSpeed: 0.3, autoPlay: true, position: { x, y } });
        fire.gotoAndPlay((x + 40) % frames.length);
        fire.anchor.set(0.5, 0.955);
        fire.scale.set(height / frames[0]!.orig.height);
        root.addChild(fire);
      }
    }
    const label = new Text({
      text: flagLabel(flag),
      style: { fontFamily: "Nunito", fontWeight: "800", fontSize: 13, fill: 0xffffff, stroke: { color, width: 5, join: "round" } },
      resolution: 2,
    });
    // Ký hiệu đặt trên đỉnh cột, vì tên đạo quân nằm phía dưới.
    label.anchor.set(0.5, 1);
    label.position.set(0, -this.fort.walls.height * 0.68 * scale - 2);
    root.addChild(label);
    root.position.set((flag.x + 0.5) * TILE_W, (flag.y + 0.5) * TILE_H);
    // Quân đứng ngay chân thành: cho thành nổi lên trước để không bị che mất.
    root.zIndex = root.y + 1;
    this.objectLayer.addChild(root);
    let bar: BuildBar | undefined;
    if (flag.state === "building" && flag.until !== null) {
      bar = createBuildBar();
      bar.root.position.set(0, label.y - label.height - 20);
      root.addChild(bar.root);
      this.captions.attach(bar.root);
    }
    return { view: flag, root, float, label, ...(bar && { bar }) };
  }

  private createSite(site: Site): SiteView {
    const root = new Container();
    const big = site.kind === "node" && site.mine !== undefined;
    const fish = site.kind === "node" && site.mine?.sea && site.resource === "luong";
    const name = site.kind === "node" ? (fish ? "bai_ca_00" : `mo_${site.resource}${big && !site.mine?.sea ? "_lon" : ""}`) : site.kind === "ruin" ? `thanh_${site.faction}_1` : site.kind === "dock" ? "ben_thuyen" : BEAST[site.beast].sprite;
    const sprite = new Sprite(this.textures[name]);
    const livery = new Livery(name, this.art, this.lights, site.kind === "dock" ? FACTION_COLOR[site.faction] : null, (site.x * 7 + site.y * 13) % 31);
    const bandits = site.kind === "beast" && site.bandit ? createBand(true) : null;
    if (bandits) {
      sprite.visible = false;
      root.addChild(bandits.root);
    }
    const size = { node: site.kind === "node" && site.mine?.sea ? 1.15 : big ? 0.95 : 1, ruin: 0.62, dock: 0.8, beast: 1 }[site.kind];
    sprite.scale.set(size);
    if (site.kind === "ruin") {
      // Phế tích: vẫn hình trại cũ, cháy đen và nghiêng.
      sprite.tint = 0x6e6a72;
      sprite.rotation = 0.12;
    }
    const label = new Text({
      text: labelOf(site),
      style: { fontFamily: "Nunito", fontWeight: "800", fontSize: 13, fill: 0xffffff, stroke: { color: big ? 0x8a5a10 : site.kind === "node" ? 0x2f6b4a : site.kind === "ruin" ? 0x4a4540 : site.kind === "dock" ? FACTION_COLOR[site.faction] : 0x8c2f1f, width: 5, join: "round" } },
      resolution: 2,
    });
    label.anchor.set(0.5, 0);
    label.position.set(0, big ? 26 : 14);
    const badge = new Graphics();
    root.addChild(sprite, livery.root, badge, label);
    this.captions.attach(badge, label);
    root.position.set((site.x + 0.5) * TILE_W, (site.y + 0.5) * TILE_H);
    root.zIndex = root.y;
    this.objectLayer.addChild(root);
    const view: SiteView = { root, label, badge, livery, size };
    if (site.kind === "dock") {
      const fleet = new Container();
      root.addChildAt(fleet, root.getChildIndex(badge));
      let previous: ReturnType<GameClient["getSnapshot"]>["camp"] | undefined;
      let lastBerth: { x: number; y: number } | undefined;
      let signature = "";
      let boats: { actor: Actor; x: number; y: number }[] = [];
      view.play = (seconds) => {
        const { camp, player, docks } = this.client.getSnapshot();
        const berth = player ? homeDock(docks, player.camp) : undefined;
        if (previous !== camp || berth !== lastBerth) {
          previous = camp;
          lastBerth = berth;
          const kinds = camp && player && site.faction === player.faction && berth?.x === site.x && berth?.y === site.y
            ? dockFleet(camp.troops).slice(0, 3) : [];
          const key = kinds.map(([branch, count]) => `${branch}:${count}`).join();
          if (key !== signature) {
            signature = key;
            for (const boat of boats) boat.actor.destroy({ children: true });
            boats = moorings(site.x, site.y, (x, y) => this.afloat(x, y)).slice(0, kinds.length).map((spot, i) => {
              const [code, count] = kinds[i]!;
              const actor = new Actor({ code, faction: site.faction, own: true, squad: false, label: "" }, this.textures);
              actor.scale.set(0.86);
              actor.caption = `${count} thuyền`;
              fleet.addChild(actor);
              return { actor, x: spot.x - site.x, y: spot.y - site.y };
            });
          }
        }
        const still = reducedMotion();
        for (const { actor, x, y } of boats) {
          const time = still ? 0 : seconds;
          // Thuyền nằm trong lớp của bến, nên phải báo chỗ bến thì mô hình 3D mới biết thuyền đang trên màn hình.
          Object.assign(actor.base, { x: root.x, y: root.y, scale: root.scale.x });
          actor.place(x / root.scale.x, y / root.scale.y + Math.sin(time * 1.6 + x) * 0.065, 0, 0, time);
        }
      };
    }
    if (fish) {
      view.play = (seconds) => {
        const texture = this.textures[`bai_ca_${String(Math.floor(seconds * FISH.fps + Math.abs(site.x)) % FISH.frames).padStart(2, "0")}`];
        if (!texture || sprite.texture === texture) return;
        sprite.texture = texture;
        sprite.anchor.copyFrom(texture.defaultAnchor!);
      };
    }
    if (bandits) view.play = (seconds) => bandits.play(seconds, 0, 0);
    else if (site.kind === "beast") {
      // Hình bãi là ổ trống, con thú cử động đứng ngay trước cửa ổ.
      const { beast } = site;
      const flat = () => void loadModel(beast, root)?.then(({ body }) => {
        if (root.destroyed) return;
        // Toạ độ có thể âm, nên lấy trị tuyệt đối trước khi chia dư.
        const shift = Math.abs(site.x * 7 + site.y * 13) % 4;
        const side = LAIR_SIDES[Math.abs(site.x + site.y) % LAIR_SIDES.length]!;
        const guard = new Sprite();
        guard.position.set(0, 6);
        root.addChildAt(guard, root.getChildIndex(label));
        view.play = (seconds) => {
          const texture = body[`${beast}_dung_${side}_0${(Math.floor(seconds * 5) + shift) % 4}`];
          if (!texture || guard.texture === texture) return;
          guard.texture = texture;
          guard.anchor.copyFrom(texture.defaultAnchor ?? { x: 0.5, y: 0.8 });
        };
        view.play(0);
      }, () => undefined);
      if (isRigged(beast)) {
        const den = new Container({ y: 6 });
        root.addChildAt(den, root.getChildIndex(label));
        const guard = new RigGroup(den, [{ code: beast, x: 0, y: 0 }], 0xffffff, flat);
        const heading = LAIR_HEADINGS[LAIR_SIDES[Math.abs(site.x + site.y) % LAIR_SIDES.length]!];
        // Cỡ của root chỉ có sau khi bãi đã đặt lên bản đồ, nên đọc lại mỗi khung.
        view.play = (seconds) => guard.show({ clip: "dung", heading }, seconds, root.x, root.y + 6 * root.scale.y, root.scale.x);
      } else flat();
    }
    return view;
  }

  private updateChunks(scale: number): void {
    const bounds = this.viewport.getVisibleBounds();
    const x0 = Math.floor(bounds.x / (CHUNK * TILE_W));
    const x1 = Math.floor((bounds.x + bounds.width) / (CHUNK * TILE_W));
    const y0 = Math.floor(bounds.y / (CHUNK * TILE_H));
    const y1 = Math.floor((bounds.y + bounds.height) / (CHUNK * TILE_H));
    const now = performance.now();
    if (now - this.lastViewAt > 120) {
      this.lastViewAt = now;
      this.client.setView((x0 - 1) * CHUNK, (y0 - 1) * CHUNK, (x1 + 1) * CHUNK, (y1 + 1) * CHUNK);
    }

    for (const [key, chunk] of this.chunks) {
      const [cx, cy] = key.split(",").map(Number) as [number, number];
      if (cx >= x0 - 1 && cx <= x1 + 1 && cy >= y0 - 1 && cy <= y1 + 1) continue;
      this.groundLayer.removeChild(chunk.ground.mesh);
      chunk.ground.destroy();
      this.clearDecor(chunk);
      this.chunks.delete(key);
    }

    const showDecor = scale >= DECOR_ZOOM;
    // Chia việc nặng ra nhiều khung hình để kéo bản đồ không bị khựng.
    let decorBudget = 2;
    for (let cy = y0; cy <= y1; cy++) {
      for (let cx = x0; cx <= x1; cx++) {
        const key = `${cx},${cy}`;
        let chunk = this.chunks.get(key);
        if (!chunk) {
          chunk = { ground: new GroundChunk(cx, cy, this.geometry, this.grounds, this.wave, this.uniforms), decor: noDecor(), dirty: true, decorDirty: true };
          this.groundLayer.addChild(chunk.ground.mesh);
          this.chunks.set(key, chunk);
        }
        if (chunk.dirty) {
          chunk.ground.refresh(this.tileAt);
          chunk.dirty = false;
        }
        if (!showDecor && chunk.decor.sprites.length) {
          this.clearDecor(chunk);
          chunk.decorDirty = true;
        }
        if (showDecor && chunk.decorDirty && decorBudget-- > 0) {
          this.clearDecor(chunk);
          chunk.decor = createDecor(cx, cy, this.tileAt, this.textures, this.art.glows, this.noDecorHere);
          if (chunk.decor.sprites.length) this.objectLayer.addChild(...chunk.decor.sprites);
          if (chunk.decor.lights.length) this.lights.lit.addChild(...chunk.decor.lights.map(({ sprite }) => sprite));
          chunk.decorDirty = false;
        }
      }
    }
  }

  private clearDecor(chunk: Chunk): void {
    destroyAll(this.objectLayer, chunk.decor.sprites);
    destroyAll(this.lights.lit, chunk.decor.lights.map(({ sprite }) => sprite));
    chunk.decor = noDecor();
  }

  private tileAt = (x: number, y: number) => this.client.tile(x, y);

  private nearCamp = (x: number, y: number): boolean => {
    for (const site of this.siteSpots.get(`${Math.floor(x / 4)},${Math.floor(y / 4)}`) ?? []) {
      if (Math.abs(site.x + 0.5 - x) < 2 && Math.abs(site.y + 0.5 - y) < 2) return true;
    }
    for (const flag of this.drawnFlags.values()) if (Math.abs(flag.x + 0.5 - x) < 4 && Math.abs(flag.y + 0.5 - y) < 4) return true;
    // Cây mọc phía trước cao che mất trại, nên khoảng trống lệch về phía dưới.
    for (const spot of this.campSpots.values()) if (Math.hypot(x - spot.x, y - spot.y - 1.2) < spot.clear) return true;
    return false;
  };

  /** Không rải cây đá quanh trại, và trong lòng Vực Độc. */
  private noDecorHere = (x: number, y: number): boolean => barrierAt(x, y) !== null || this.nearCamp(x, y);

  /** Trại mới thấy hay vừa dời: dọn cây chỗ mới, cho cây mọc lại chỗ cũ. */
  private clearAround(id: string, x: number, y: number, clear: number): void {
    const old = this.campSpots.get(id);
    if (old && old.x === x && old.y === y && old.clear === clear) return;
    if (old) this.markDirty([[Math.floor(old.x / FOG_CELL), Math.floor(old.y / FOG_CELL)]]);
    this.campSpots.set(id, { x, y, clear });
    this.markDirty([[Math.floor(x / FOG_CELL), Math.floor(y / FOG_CELL)]]);
  }

  /** Trùm là việc cả phe cùng tìm tới, nên thu nhỏ bản đồ vẫn phải thấy rõ. */
  private get bossBoost(): number { return Math.max(1, 0.55 / this.viewport.scale.x); }

  private updateBosses(seconds: number): void {
    const now = this.client.now();
    const present = new Set<string>();
    for (const boss of this.client.getSnapshot().bosses.list) {
      bossSpots(boss, now).forEach(([x, y], i) => {
        const id = `boss:${boss.id}:${i}`;
        present.add(id);
        let view = this.bosses.get(id);
        if (!view) {
          view = new BossSprite(boss.boss, i);
          this.bosses.set(id, view);
          this.objectLayer.addChild(view.root);
          this.captions.attach(view.caption);
        }
        // Dọn cây ở chỗ sắp đậu, không dọn dọc đường đang bay.
        const [cx, cy] = boss.spots[i]!;
        this.clearAround(id, cx, cy, BOSS_CLEARING);
        const look = bossLook(boss, i, now);
        const landed = view.update(x, y, look, seconds, this.bossBoost);
        this.popBossLoss(id, view, look.left, seconds);
        if (!landed || !this.active || reducedMotion()) return;
        this.slam(view.root.x, view.root.y + 28, this.bossBoost, seconds);
      });
    }
    for (const [id, { root }] of this.bosses) {
      if (present.has(id)) continue;
      root.destroy({ children: true });
      this.bosses.delete(id);
      this.bossMarks.delete(id);
      const spot = this.campSpots.get(id);
      this.campSpots.delete(id);
      if (spot) this.markDirty([[Math.floor(spot.x / FOG_CELL), Math.floor(spot.y / FOG_CELL)]]);
    }
  }

  /** Máu trùm vừa mất nảy lên giữa thân, cùng cách tính với thành ải. Vừa thấy trùm thì chỉ ghi mốc. */
  private popBossLoss(id: string, view: BossSprite, left: number, seconds: number): void {
    const last = this.bossMarks.get(id);
    if (!last) {
      this.bossMarks.set(id, { mark: left, noted: seconds });
      return;
    }
    // Gom ít nhất một giây mới nảy số, kẻo số bay liên tục.
    if (seconds - last.noted < 1) return;
    const drop = gateDrop(last.mark, left, BOSS_POINTS);
    last.mark = drop.mark;
    if (!drop.label) return;
    last.noted = seconds;
    const boost = this.bossBoost;
    if (this.active) {
      // Số vàng to nảy giữa thân trùm, kèm một cú nổ.
      this.numbers.note(view.root.x, view.root.y - (BOSS_HEIGHT / 2) * boost, drop.label, 1.6 * boost, seconds);
      this.effects?.play("no", view.root.x + (Math.random() - 0.5) * 90 * boost, view.root.y - (BOSS_HEIGHT / 3) * boost, { size: 260 * boost });
    }
  }

  /** Trùm giáng đòn: sóng bụi loang, đá văng, đất rung nếu đang nhìn thấy. */
  private slam(x: number, y: number, boost: number, seconds: number): void {
    const { motes } = this;
    if (!motes || !this.viewport.getVisibleBounds().contains(x, y)) return;
    this.effects?.play("soc", x, y, { size: 430 * boost });
    this.effects?.play("no", x, y + 4, { size: 190 * boost });
    motes.emit("loe", x, y, 170 * boost, seconds, 0xffa04a);
    for (let k = motes.many(16); k > 0; k--) motes.emit("manh", x + (Math.random() - 0.5) * 150 * boost, y, 95 * boost, seconds, 0xd9cbb6);
    for (let k = motes.many(16); k > 0; k--) motes.emit("bui", x + (Math.random() - 0.5) * 230 * boost, y + Math.random() * 24, 120 * boost, seconds, 0xb39a78);
    for (let k = motes.many(12); k > 0; k--) motes.emit("tan", x, y, 130 * boost, seconds, 0xffb45a);
    this.shake(9 * Math.min(1, this.viewport.scale.x + 0.3));
  }

  /** Chỗ của trùm mà một đạo đứng ở đây đang đánh, null khi không có. */
  private bossNear(x: number, y: number, now: number): readonly [number, number] | null {
    for (const boss of this.client.getSnapshot().bosses.list) {
      if (now < boss.openAt || boss.lootUntil !== null || boss.move || boss.tide?.phase === "dung") continue;
      const spot = boss.spots.find(([bx, by], i) => (boss.spots.length === 1 || boss.hp[i]! > 0) && Math.hypot(bx - x, by - y) < BOSS_CLEARING);
      if (spot) return spot;
    }
    return null;
  }

  /** hp: máu của tướng lúc vào trận nếu là tướng đi một mình, để số nảy lên cùng đơn vị với phần trăm máu ghi trên đầu. */
  private popLoss(id: string, actor: Actor, lost: number, start: number, seconds: number, hp = 0): void {
    const amount = hp ? (lost / Math.max(1, start)) * hp : lost;
    if (lost > 0 && this.active) this.numbers.hit(id, actor.x, actor.y + (actor.top + 56) * actor.scale.y, amount, lost >= start * 0.05, actor.scale.y, this.fighters, seconds, actor.back);
  }

  private showFerryTransfers(seconds: number, boost: number, units: readonly OwnUnit[], faction: Faction, present: Set<string>) {
    const fresh = this.client.takeFerryTransfers();
    const hidden = new Set<string>();
    if (reducedMotion()) {
      this.ferryTransfers.clear();
      return hidden;
    }
    for (const { transfer } of fresh) this.ferryTransfers.set(transfer.unitId, { transfer, start: seconds });
    for (const [id, { transfer, start }] of this.ferryTransfers) {
      const unit = transfer.kind === "land" ? units.find((u) => u.id === id) : undefined;
      const fraction = (seconds - start) / 1.05;
      // Lệnh tiếp theo thắng hoạt cảnh nếu người chơi điều lính đi ngay khi cập bờ.
      if (fraction >= 1 || (transfer.kind === "land" && (!unit || unit.march || unit.army?.task.kind !== "hold"))) {
        this.ferryTransfers.delete(id);
        continue;
      }
      const key = `ferry-transfer:${id}`;
      present.add(key);
      if (unit) hidden.add(id);
      const actor = this.actor(key, { code: transfer.branch, faction, squad: true, label: "", own: false, leader: transfer.chief });
      const frame = ferryTransferFrame(transfer, fraction);
      actor.alpha = frame.alpha;
      actor.scale.set(boost * frame.scale);
      actor.place(frame.x, frame.y, transfer.to.x - transfer.from.x, transfer.to.y - transfer.from.y, seconds);
    }
    return hidden;
  }

  private updateActors(seconds: number, scale: number): void {
    const { units, player } = this.client.getSnapshot();
    const now = this.client.now();
    // Thu nhỏ bản đồ thì phóng to đội quân lên một phần, để vẫn thấy và bấm trúng.
    const boost = Math.max(1, 0.5 / scale);
    const present = new Set<string>();
    const boarding = player ? this.showFerryTransfers(seconds, boost, units, player.faction, present) : new Set<string>();

    const { ally, camp, outposts, wharf, pace, passes } = this.client.getSnapshot();
    this.showPasses(passes, seconds);
    // Tên quân đứng trong ải nằm đúng chỗ tên ải nên đè lên nhau. Số đạo đang đóng đã ghi trong thẻ ải.
    const atGate = ({ x, y }: { x: number; y: number }) => passes.some((p) => Math.hypot(p.x + 0.5 - x, p.y + 0.5 - y) < 2);
    this.barrier.show(passes);
    this.barrier.breathe(seconds);
    this.showCamp("own", player!.camp.x + 0.5, player!.camp.y + 0.5, player!.faction, titled(ally?.tag, player!.name), present, seconds);
    this.sheltered.clear();
    /** Số đạo đang nghỉ ở mỗi doanh trại, theo ô. */
    const inside = new Map<string, number>();
    const shelter = (id: string, x: number, y: number) => { const key = `${Math.floor(x)},${Math.floor(y)}`; inside.set(key, (inside.get(key) ?? 0) + 1); this.sheltered.add(id); };
    for (const { id, x, y, army, march } of units) if (!march && army?.task.kind === "rest") shelter(id, x, y);
    const foreign = [...this.client.others.values()].filter((o) => o.kind === "outpost");
    const tiles = new Set(foreign.map((o) => `${Math.floor(o.x)},${Math.floor(o.y)}`));
    if (tiles.size) for (const o of this.client.others.values()) if (o.kind === "army" && !o.duel && !o.vx && !o.vy && tiles.has(`${Math.floor(o.x)},${Math.floor(o.y)}`)) shelter(o.id, o.x, o.y);
    const pitch = (id: string, x: number, y: number, readyAt: number, faction: OtherEntity["faction"], owner: string) => {
      const count = inside.get(`${Math.floor(x)},${Math.floor(y)}`);
      this.showCamp(id, x, y, faction, `${owner}${readyAt > now ? ", đang dựng" : count ? `, ${count} đạo nghỉ` : ""}`, present, seconds, readyAt > now ? "doanh_trai_dung" : "doanh_trai");
      const site = this.camps.get(id)!;
      if (readyAt > now) {
        if (!site.bar) {
          site.bar = createBuildBar();
          site.bar.root.position.set(0, site.label.y + site.label.height + 1);
          site.root.addChild(site.bar.root);
          this.captions.attach(site.bar.root);
        }
        const left = (readyAt - now) / 1000;
        site.bar.set(1 - (left * pace) / (OUTPOST.minutes * 60), left);
      }
    };
    if (wharf) this.showWharf(wharf.id, wharf.x + 0.5, wharf.y + 0.5, player!.faction, wharf.readyAt > now ? "Bến Chở Quân, đang dựng" : "Bến Chở Quân", present, seconds);
    for (const { id, x, y, readyAt } of outposts) pitch(id, x + 0.5, y + 0.5, readyAt, player!.faction, "Doanh trại");
    for (const o of foreign) pitch(o.id, o.x, o.y, o.readyAt ?? 0, o.faction, `Doanh trại của ${titled(o.tag, o.name)}`);
    /** Ô có bãi tài nguyên. */
    const nodes = new Set([...this.client.sites.values()].filter((s) => s.kind === "node").map((s) => `${Math.floor(s.x)},${Math.floor(s.y)}`));
    /** Quân đang đánh với mình đã được vẽ trong trận, nên không vẽ thêm lần nữa. */
    const own = new Set(units.map((u) => u.id));
    const battles = new Set<string>();
    let fighters = 0;
    /** Ải đang bị công, và số đạo đã xếp chỗ trước mỗi cổng. */
    const sieged = passes.filter((p) => p.assault);
    const lined = new Map<PassView, number>();
    const besieged = (x: number, y: number) => sieged.find((p) => Math.hypot(p.x + 0.5 - x, p.y + 0.5 - y) < 2);
    const line = (pass: PassView) => { const i = lined.get(pass) ?? 0; lined.set(pass, i + 1); return siegeSpot(i); };
    for (const unit of units) {
      // Quân trong thành cờ nằm sau tường, không vẽ ra ngoài.
      if (boarding.has(unit.id) || this.sheltered.has(unit.id) || this.inFort(unit)) continue;
      present.add(unit.id);
      const { army } = unit;
      const alone = army !== null && isSolo(army);
      const actor = this.actor(unit.id, { code: army?.ferry ? "thuyen_cho" : army ? mainBranch(army.troops, army.wounded, army.leaders?.chief) : "trinh_sat", faction: player!.faction, squad: army !== null && !alone && !army.ferry, label: "Trinh sát", own: true, leader: army?.leaders?.chief, deputy: army?.leaders?.deputy });
      actor.lead(army?.leaders?.chief, army?.leaders?.deputy);
      const at = this.client.unitPosition(unit);
      actor.selected = unit.id === this.selectedId;
      actor.scale.set(army ? boost : boost * SCOUT_SCALE);
      const task = army?.task;
      const enemy = task?.kind === "fight" ? { code: task.bandit ? "cuop" : task.beast, faction: null, name: task.bandit ? "Cướp đói" : BEAST[task.beast].name } : task?.kind === "duel" ? { code: task.foe.look, faction: task.foe.faction, name: task.foe.tag ? `[${task.foe.tag}]` : task.foe.name } : null;
      if (army && enemy && (task?.kind === "fight" || task?.kind === "duel") && task.battle && task.since !== null && task.until !== null) {
        const moment = battleAt(task.battle, task.since, task.until, now);
        const { counts, flow, end, lost, sinceStrike, strike } = moment;
        const [ours, theirs] = task.battle.start;
        const hpNow = alone ? leaderHp(camp!, army.leaders!.chief, now, pace) : 0;
        // Người bị thương và máu tướng từ trước trận vẫn tính là đã mất, để vào trận thanh máu không tự đầy lại.
        const full = alone ? (ours * 100) / Math.max(1, hpNow) : ours + countTroops(army.wounded);
        fighters++;
        this.popLoss(unit.id, actor, actor.fight(at.x, at.y, -FIGHT_GAP * boost, seconds, { flow: flow[0], start: ours, end: end[0], lost: lost[0], sinceStrike, strike, full, rout: true }), ours, seconds, alone ? hpNow : 0);
        // Tướng đi một mình thì thanh máu là máu của chính tướng.
        actor.caption = `${fled(task.battle, moment, 0)}${alone ? `${magnified((counts[0] / Math.max(1, ours)) * hpNow)} máu` : `${magnified(counts[0])} máu`}`;
        const shouts = shoutsAt(task.battle, task.since, task.until, now, [army.leaders?.chief, task.kind === "duel" ? task.foe.leader : undefined]);
        if (actor.shout(shouts[0], seconds)) this.callOrder(actor, shouts[0]!, boost, 1);
        actor.setVitals(null, meterAt(army.vigor, now, pace) / 100);
        actor.setRage(rageNow(task.battle, 0, army.leaders?.chief, task.since, task.until, now));
        const id = `foe:${unit.id}`;
        present.add(id);
        const foe = this.actor(id, { code: enemy.code, faction: enemy.faction, squad: !(task.kind === "duel" && task.foe.solo), label: "", own: false, leader: task.kind === "duel" ? task.foe.leader : undefined });
        foe.scale.set(boost);
        const enemyVitals = [...this.client.others.values()].find((o) => o.duel?.foeId === unit.id)?.vitals;
        foe.setVitals(null, enemyVitals ? meterAt(enemyVitals.vigor, now, pace) / 100 : null);
        fighters++;
        this.popLoss(id, foe, foe.fight(at.x, at.y, FIGHT_GAP * boost, seconds, { flow: flow[1], start: theirs, end: end[1], lost: lost[1], sinceStrike, strike, rout: true }), theirs, seconds, task.kind === "duel" && task.foe.solo ? 100 : 0);
        foe.setRage(rageNow(task.battle, 1, task.kind === "duel" ? task.foe.leader : undefined, task.since, task.until, now));
        foe.caption = `${fled(task.battle, moment, 1)}${task.kind === "duel" && task.foe.solo ? `${enemy.name} ${magnified((counts[1] / Math.max(1, theirs)) * 100)} máu` : `${enemy.name} ${magnified(counts[1])} máu`}`;
        if (foe.shout(shouts[1], seconds)) this.callOrder(foe, shouts[1]!, boost, -1);
        const battle = `${unit.id}:${task.since}`;
        const chief = army.leaders?.chief;
        battles.add(battle);
        // at tính theo ô, góc nhìn tính theo điểm ảnh của bản đồ.
        const screenY = () => this.viewport.toScreen(at.x * TILE_W, at.y * TILE_H).y;
        // Trận sát mép dưới bị thẻ đạo quân che, nên đẩy lên giữa màn một lần lúc vào trận.
        if (this.active && !this.framed.has(battle)) {
          this.framed.add(battle);
          const height = this.viewport.screenHeight;
          if (screenY() > height - Math.min(CARDS, height * 0.4) && screenY() <= height) this.viewport.moveCenter(this.viewport.center.x, at.y * TILE_H);
        }
        if (this.active && chief && this.cues.called(battle, orderAt(task.battle, task.since, task.until), now)) this.events.onOrder(chief);
        this.battleEffects(battle, task.since, now, strike, at.x, at.y, boost, [actor.code, enemy.code], task.kind === "fight" ? roarOf(task) : undefined);
        continue;
      }
      const boss = task?.kind === "boss" && !unit.march ? this.bossNear(at.x, at.y, now) : null;
      const gathering = task?.kind === "gather" && task.until !== null && !unit.march;
      actor.work(gathering, seconds);
      const gate = army && task?.kind === "pass" && task.since !== null && !unit.march ? besieged(at.x, at.y) : undefined;
      if (boss) {
        strikeBoss(actor, at, boss, seconds);
        const hurt = task?.kind === "boss" && task.since !== null && army ? Math.floor(countTroops(army.troops) * bossHurt(now - task.since, pace)) : 0;
        this.raidBoss(unit.id, actor, boss, boost, seconds, army?.leaders?.chief, hurt);
      } else if (gate) {
        fighters++;
        this.showSiege(unit.id, actor, gate, army!, gate.assault!.side === "defend" ? null : line(gate), at, boost, seconds);
        continue;
      } else actor.place(at.x, at.y, at.vx, at.vy, seconds);
      if (army?.ferry) {
        const hull = army.ferry.hp / army.ferry.max;
        actor.setStrength(1);
        actor.setFill(null);
        actor.setVitals(hull, null);
        actor.caption = `Thuyền chở${army.cargo ? ` ${cargoCount(army)} lính` : ""}`;
      } else if (army) {
        const fit = countTroops(army.troops);
        const hp = alone ? leaderHp(camp!, army.leaders!.chief, now, pace) : 0;
        actor.setStrength(alone ? hp / 100 : fit / Math.max(1, fit + countTroops(army.wounded)));
        actor.setFill(gathering ? gathered(army, now) : null);
        actor.setVitals(alone ? hp / 100 : fit / Math.max(1, fit + countTroops(army.wounded)), meterAt(army.vigor, now, pace) / 100);
        actor.caption = !unit.march && atGate(at) ? "" : `${alone ? `${GENERAL[army.leaders!.chief].name} ${Math.round(hp)}%` : `${fit} lính`}${gathering ? " đang thu thập" : ""}`;
      }
    }
    for (const other of this.client.others.values()) {
      if (other.kind === "camp") {
        this.showCamp(other.id, other.x, other.y, other.faction, `${titled(other.tag, other.name)}${other.marked ? " (Bội Ước)" : ""}`, present, seconds);
        continue;
      }
      if (other.kind === "band") {
        this.showBand(other, now, seconds, boost, present);
        continue;
      }
      if (other.kind === "wharf") {
        this.showWharf(other.id, other.x, other.y, other.faction, `Bến của ${titled(other.tag, other.name)} ${Math.round((other.hull ?? 1) * 100)}%`, present, seconds);
        continue;
      }
      if (other.kind === "outpost" || this.sheltered.has(other.id)) continue;
      if (other.duel && own.has(other.duel.foeId)) continue;
      present.add(other.id);
      const at = predict(other, now);
      const actor = this.actor(other.id, { code: other.kind === "cart" ? "doan_hang" : other.kind === "ferry" ? "thuyen_cho" : other.look ?? "trinh_sat", faction: other.faction, squad: other.kind === "army" && !other.solo, label: titled(other.tag, other.name), own: false, leader: other.leader });
      actor.scale.set(other.kind === "scout" ? boost * SCOUT_SCALE : boost);
      actor.setVitals(other.duel ? null : other.hull ?? other.vitals?.health ?? null, other.vitals ? meterAt(other.vitals.vigor, now, pace) / 100 : null);
      if (other.duel) {
        // Trận của hai người khác: người đứng xem cũng thấy thanh máu và quân thưa dần của cả hai bên.
        const { foeId, battle, since, until } = other.duel;
        const { counts, flow, end, lost, sinceStrike, strike } = battleAt(battle, since, until, now);
        const [near, far] = [other.id, foeId].sort();
        const spot = this.client.others.get(near!) ?? this.client.others.get(far!) ?? other;
        fighters++;
        this.popLoss(other.id, actor, actor.fight(spot.x, spot.y, (other.id === near ? -1 : 1) * FIGHT_GAP * boost, seconds, { flow: flow[0], start: battle.start[0], end: end[0], lost: lost[0], sinceStrike, strike, rout: true }), battle.start[0], seconds, other.solo ? 100 : 0);
        actor.setRage(rageNow(battle, 0, other.leader, since, until, now));
        actor.caption = `${other.tag ? `[${other.tag}]` : other.name} ${other.solo ? `${magnified((counts[0] / Math.max(1, battle.start[0])) * 100)} máu` : `${magnified(counts[0])} máu`}`;
        const order = shoutsAt(battle, since, until, now)[0];
        if (actor.shout(order, seconds)) this.callOrder(actor, order!, boost, other.id === near ? 1 : -1);
        // Hai đạo của cùng một trận dùng chung một mã, nên chỉ phát một lần.
        const key = `${near}:${since}`;
        const foeCode = this.client.others.get(foeId)?.look ?? actor.code;
        if (!battles.has(key)) this.battleEffects(key, since, now, strike, spot.x, spot.y, boost, near === other.id ? [actor.code, foeCode] : [foeCode, actor.code]);
        battles.add(key);
        continue;
      }
      const still = other.kind === "army" && other.vx === 0 && other.vy === 0;
      const boss = still ? this.bossNear(at.x, at.y, now) : null;
      // Máy chủ không cho biết người khác đang làm gì: đạo đứng yên ngay trên một bãi thì coi như đang làm ở đó.
      actor.work(still && !boss && nodes.has(`${Math.floor(at.x)},${Math.floor(at.y)}`), seconds);
      const gate = still && other.kind === "army" ? besieged(at.x, at.y) : undefined;
      if (boss) {
        strikeBoss(actor, at, boss, seconds);
        this.raidBoss(other.id, actor, boss, boost, seconds, other.leader);
      } else if (gate) {
        const { dx, dy } = line(gate);
        const { health, hurt } = other.siege ?? { health: 1, hurt: 0 };
        const last = this.besiegers.get(other.id) ?? { fit: hurt, strike: 0, at: -Infinity };
        // fit ở đây giữ số lính bị thương lần trước của đạo người khác.
        const lost = Math.max(0, hurt - last.fit);
        const next = { fit: hurt, strike: last.strike + (lost ? 1 : 0), at: lost ? seconds : last.at };
        this.besiegers.set(other.id, next);
        actor.fight(at.x, at.y + dy / TILE_H, dx, seconds, { flow: health, start: 1, end: 0, lost, sinceStrike: seconds - next.at, strike: next.strike });
        this.popLoss(other.id, actor, lost, hurt / Math.max(0.001, 1 - health), seconds);
        this.strikeGate(other.id, actor, gate, boost, seconds);
      } else actor.place(at.x, at.y, other.vx, other.vy, seconds);
      actor.caption = still && atGate(at) ? "" : other.cart ? "to" in other.cart ? `${other.name} → ${other.cart.to}` : `${other.cart.aid === "luong" ? "Lương" : "Thuốc"} của ${other.name}` : titled(other.tag, other.name);
    }
    this.cues.keep(battles);
    this.numbers.keep(present);
    for (const map of [this.besiegers, this.strikes, this.raids]) for (const id of map.keys()) if (!present.has(id)) map.delete(id);
    this.fighters = fighters;
    for (const map of [this.actors, this.bands] as Map<string, Container>[]) {
      for (const [id, item] of map) {
        if (present.has(id)) continue;
        this.armyGlows.get(id)?.destroy();
        this.armyGlows.delete(id);
        item.destroy({ children: true });
        map.delete(id);
        this.bandPlay.delete(id);
      }
    }
    for (const [id, { root, livery }] of this.wharves) {
      if (present.has(id)) continue;
      livery.destroy();
      root.destroy({ children: true });
      this.wharves.delete(id);
    }
    for (const [id, { root, livery, look }] of this.camps) {
      if (present.has(id)) continue;
      livery.destroy();
      root.destroy({ children: true });
      this.camps.delete(id);
      // Doanh trại nhổ đi thì cây mọc lại. Trại chính chỉ khuất tầm nhìn nên giữ nguyên khoảng trống.
      const spot = look.startsWith("doanh_trai") ? this.campSpots.get(id) : undefined;
      if (!spot) continue;
      this.campSpots.delete(id);
      this.markDirty([[Math.floor(spot.x / FOG_CELL), Math.floor(spot.y / FOG_CELL)]]);
    }
    for (const [id, glow] of this.armyGlows) {
      const bearer = this.actors.get(id) ?? this.bands.get(id)!;
      glow.update(bearer.x, bearer.y, bearer.scale.x, bearer instanceof Actor && !bearer.squad ? 26 : 44, seconds);
    }
    this.drawPaths(units, scale);
  }

  /**
   * Đạo của mình ở ải đang bị công: thanh máu là phần lính còn khỏe, trúng đợt tên thì tên đổ từ trên thành xuống và số lính bị thương nảy lên.
   * spot: chỗ đứng đánh trước cổng, null là đang thủ trong ải.
   */
  private showSiege(id: string, actor: Actor, pass: PassView, army: NonNullable<OwnUnit["army"]>, spot: { dx: number; dy: number } | null, at: { x: number; y: number }, boost: number, seconds: number): void {
    const { camp, pace } = this.client.getSnapshot();
    const alone = isSolo(army);
    const fit = alone ? Math.round(leaderHp(camp!, army.leaders!.chief, this.client.now(), pace)) : countTroops(army.troops);
    const total = alone ? 100 : Math.max(1, fit + countTroops(army.wounded));
    const last = this.besiegers.get(id) ?? { fit, strike: 0, at: -Infinity };
    const lost = Math.max(0, last.fit - fit);
    const next = { fit, strike: last.strike + (lost ? 1 : 0), at: lost ? seconds : last.at };
    this.besiegers.set(id, next);
    actor.fight(at.x, at.y + (spot?.dy ?? 0) / TILE_H, spot?.dx ?? -0.01, seconds, { flow: fit, start: total, end: 0, lost, sinceStrike: seconds - next.at, strike: next.strike });
    actor.setVitals(null, meterAt(army.vigor, this.client.now(), pace) / 100);
    actor.caption = "";
    if (spot) this.strikeGate(id, actor, pass, boost, seconds);
    if (!lost) return;
    this.popLoss(id, actor, lost, total, seconds);
    const { motes, effects } = this;
    if (!this.active || !motes || !effects || !this.viewport.getVisibleBounds().contains(actor.x, actor.y)) return;
    const hit = [actor.x, actor.y - 24 * boost] as const;
    launch(motes, "cung_bup", [(pass.x + 0.5) * TILE_W, (pass.y + 0.5) * TILE_H - 130], hit, boost, performance.now() / 1000, () => {
      if (this.destroyed || !this.active) return;
      land(motes, effects, "cung_bup", hit, spot && spot.dx > 0 ? 1 : -1, boost, performance.now() / 1000);
    });
  }

  /** Một đạo đang đánh trùm: cứ mỗi nhịp ra một đòn nổ trên thân trùm, ba nhịp thì ăn một đòn trả. hurt: lính bị thương tính tới lúc này, chỉ quân mình mới biết. */
  private raidBoss(id: string, actor: Actor, [bx, by]: readonly [number, number], boost: number, seconds: number, chief: General | undefined, hurt = 0): void {
    const beat = Math.floor(seconds / STRIKE_EVERY + (id.charCodeAt(id.length - 1) % 7) / 7);
    // Cứ chín nhịp tướng hô lệnh một lần, chữ giữ trong hai nhịp.
    const order = chief && beat % 9 < 2 ? GENERAL[chief].order : null;
    if (actor.shout(order, seconds)) this.callOrder(actor, order!, boost, 0, bx * TILE_W - actor.x);
    const last = this.raids.get(id);
    // Vừa thấy đạo này thì chỉ ghi mốc, không nảy bù số cũ.
    if (!last) {
      this.raids.set(id, { beat, hurt });
      return;
    }
    if (last.beat === beat) return;
    last.beat = beat;
    const { motes, effects } = this;
    if (!this.active || !motes || !effects || !this.viewport.getVisibleBounds().contains(actor.x, actor.y)) return;
    const gx = bx * TILE_W;
    const toward = actor.x < gx ? 1 : -1;
    const hit = [gx - toward * 40 + (Math.random() - 0.5) * 80, by * TILE_H - (BOSS_HEIGHT / 2) * this.bossBoost + (Math.random() - 0.5) * 80] as const;
    launch(motes, actor.code, [actor.x, actor.y - 30 * boost], hit, boost, performance.now() / 1000, () => {
      if (this.destroyed || !this.active) return;
      land(motes, effects, actor.code, hit, toward, 1.4 * boost, performance.now() / 1000);
      audio.play("chem");
    });
    if (beat % 3) return;
    effects.play("no", actor.x, actor.y - 10 * boost, { size: 190 * boost });
    motes.emit("loe", actor.x, actor.y - 20 * boost, 110 * boost, seconds, 0xff5a4a);
    if (hurt > last.hurt) this.numbers.hit(id, actor.x, actor.y + (actor.top + 56) * actor.scale.y, hurt - last.hurt, false, 1.4 * actor.scale.y, this.fighters, seconds, actor.back);
    last.hurt = hurt;
  }

  /** Một đòn của đạo đang công vào cổng, theo nhịp riêng của từng đạo. */
  private strikeGate(id: string, actor: Actor, pass: PassView, boost: number, seconds: number): void {
    const beat = Math.floor(seconds / STRIKE_EVERY + (id.charCodeAt(id.length - 1) % 7) / 7);
    const last = this.strikes.get(id);
    this.strikes.set(id, beat);
    const { motes, effects } = this;
    if (last === undefined || last === beat || !this.active || !motes || !effects || !this.viewport.getVisibleBounds().contains(actor.x, actor.y)) return;
    const gx = (pass.x + 0.5) * TILE_W;
    const toward = actor.x < gx ? 1 : -1;
    const hit = [gx - toward * 30 + (Math.random() - 0.5) * 30, (pass.y + 0.5) * TILE_H - 20 + (Math.random() - 0.5) * 30] as const;
    launch(motes, actor.code, [actor.x, actor.y - 30 * boost], hit, boost, performance.now() / 1000, () => {
      if (this.destroyed || !this.active) return;
      land(motes, effects, actor.code, hit, toward, boost, performance.now() / 1000);
      audio.play("chem");
      const gate = this.gates.get(`${pass.gate}:${pass.ring}`);
      // Lớp vẽ chạy theo đồng hồ khung hình, không phải đồng hồ máy.
      if (gate) gate.hitAt = gate.seen;
    });
  }

  private showBand(other: OtherEntity, now: number, seconds: number, boost: number, present: Set<string>): void {
    const id = `band:${other.id}`;
    present.add(id);
    let root = this.bands.get(id);
    if (!root) {
      root = new Container();
      const label = new Text({
        text: other.band?.sick ? "Đoàn Chạy Đói, có bệnh" : "Đoàn Chạy Đói",
        style: { fontFamily: "Be Vietnam Pro", fontWeight: "700", fontSize: 13, fill: 0xffffff, stroke: { color: other.band?.sick ? 0x7a2f8c : 0x8a5a10, width: 5, join: "round" } },
        resolution: 2,
      });
      label.anchor.set(0.5, 0);
      label.position.set(0, 14);
      const band = createBand();
      this.bandPlay.set(id, band.play);
      root.addChild(band.root, label);
      this.bands.set(id, root);
      this.objectLayer.addChild(root);
      this.captions.attach(label);
      this.armyGlows.set(id, new ArmyGlow(this.art, this.lights, null));
    }
    const { x, y } = predict(other, now);
    root.position.set(x * TILE_W, y * TILE_H);
    root.scale.set(boost);
    // Người đi đường nổi trước bãi và bầy thú đứng sát bên, để bấm trúng.
    root.zIndex = root.y + TILE_H * 3;
    this.bandPlay.get(id)?.(seconds, other.vx, other.vy);
  }

  private actor(id: string, look: ActorLook): Actor {
    let actor = this.actors.get(id);
    if (!actor) {
      actor = new Actor(look, this.textures);
      this.actors.set(id, actor);
      this.objectLayer.addChild(actor);
      this.captions.attach(...actor.captions);
      // Thú không có vũng sáng.
      if (look.faction) this.armyGlows.set(id, new ArmyGlow(this.art, this.lights, FACTION_COLOR[look.faction]));
    }
    return actor;
  }

  /** Cổng ải: hình vẽ theo vành, treo cờ hội đang giữ. Phe mình qua được rồi thì cổng mở toang. */
  private showPasses(passes: readonly PassView[], seconds: number): void {
    for (const pass of passes) {
      const id = `${pass.gate}:${pass.ring}`;
      const fight = pass.assault;
      const held = pass.holder ? ` [${pass.holder.tag}]` : "";
      // Máu thành ải: đang công thì theo trận, không thì phần chưa hồi xong.
      const hp = fight ? fight.left : pass.wall;
      const health = hp < 1 || fight ? `Thành: ${gateHealth(hp)}` : "";
      // Chưa đủ người thì thành không mất máu, ghi rõ để khỏi tưởng lỗi.
      const short = fight && fight.crew < fight.need ? `\nThiếu người công: ${fight.crew}/${fight.need}` : "";
      const text = `${PASS_NAME[pass.ring]}${held}${fight ? `: [${fight.by.tag}] đang công` : pass.passed ? ", đã mở" : ""}${health ? `\n${health}` : ""}${short}`;
      const look = `ai_${pass.ring}${pass.passed && !fight ? "_mo" : ""}`;
      const key = `${look}:${pass.holder?.faction ?? ""}:${fight ? 1 : 0}:${pass.passed ? 1 : 0}`;
      let gate = this.gates.get(id);
      if (gate?.key !== key) {
        gate?.livery.destroy();
        gate?.root.destroy({ children: true });
        const root = new Container();
        const sprite = new Sprite(this.textures[look]);
        // Chưa hội nào giữ thì không treo cờ.
        const art = pass.holder ? this.art : { ...this.art, spots: { [look]: { ...this.art.spots[look], co: [] } } };
        const livery = new Livery(look, art, this.lights, null, (pass.x + pass.y) % 31);
        if (pass.holder) livery.dye(FACTION_COLOR[pass.holder.faction]);
        const label = new Text({
          text, style: { fontFamily: "Nunito", fontWeight: "800", fontSize: 14, fill: 0xffffff, stroke: { color: fight ? 0x8c2f1f : pass.passed ? 0x2f6b4a : 0x4a4540, width: 5, join: "round" } }, resolution: 2,
        });
        label.anchor.set(0.5, 0);
        // Thanh máu và tên nằm ngay dưới chân pháo đài.
        const under = sprite.height * (1 - sprite.anchor.y);
        label.position.set(0, under + 15);
        const bar = new Graphics();
        root.addChild(sprite, livery.root, bar, label);
        this.captions.attach(label);
        root.position.set((pass.x + 0.5) * TILE_W, (pass.y + 0.5) * TILE_H);
        // Quân đứng ở ải vẽ đè lên pháo đài chứ không bị tường che.
        root.zIndex = root.y - 80;
        this.objectLayer.addChild(root);
        this.clearAround(`pass:${id}`, pass.x + 0.5, pass.y + 0.5, 9);
        gate = { root, livery, sprite, label, bar, under, parts: [sprite, label], key, trail: hp, mark: hp, drawn: "", seen: seconds, hitAt: -Infinity, noted: seconds };
        this.gates.set(id, gate);
      }
      if (gate.label.text !== text) gate.label.text = text;
      const dt = Math.min(0.1, Math.max(0, seconds - gate.seen));
      gate.seen = seconds;
      gate.trail = Math.max(hp, gate.trail - (0.02 + (gate.trail - hp) * 2.2) * dt);
      const drawn = health ? `${Math.round(hp * 192)}:${Math.round(gate.trail * 192)}` : "";
      if (drawn !== gate.drawn) {
        gate.drawn = drawn;
        if (drawn) drawGateBar(gate.bar, gate.under, hp, gate.trail);
        else gate.bar.clear();
      }
      // Trúng đòn thì pháo đài rung và ửng đỏ một thoáng.
      const jolt = Math.max(0, 1 - (seconds - gate.hitAt) / 0.25);
      gate.sprite.x = gate.livery.root.x = reducedMotion() ? 0 : Math.sin(seconds * 90) * 3 * jolt;
      gate.sprite.tint = jolt > 0 ? 0xffc9b8 : 0xffffff;
      // Gom ít nhất một giây mới nảy số, kẻo số bay liên tục.
      if (fight && seconds - gate.noted >= 1) {
        const drop = gateDrop(gate.mark, hp);
        gate.mark = drop.mark;
        if (drop.label) {
          gate.noted = seconds;
          if (this.active) this.numbers.note(gate.root.x, gate.root.y - 120, drop.label, 1, seconds);
        }
      }
      gate.livery.update(gate.root.x, gate.root.y, 1, 1, seconds);
    }
    for (const [id, gate] of this.gates) {
      if (passes.some((p) => `${p.gate}:${p.ring}` === id)) continue;
      gate.livery.destroy();
      gate.root.destroy({ children: true });
      this.gates.delete(id);
    }
  }

  /** Bến Chở Quân: hình đứng yên có lửa đuốc như các mỏ, tên ở dưới. */
  private showWharf(id: string, x: number, y: number, faction: OtherEntity["faction"], name: string, present: Set<string>, seconds: number): void {
    present.add(id);
    let wharf = this.wharves.get(id);
    if (!wharf) {
      this.clearAround(id, x, y, OUTPOST_CLEARING);
      const root = new Container();
      const label = new Text({ text: name, style: { fontFamily: "Nunito", fontWeight: "800", fontSize: 13, fill: 0xffffff, stroke: { color: FACTION_COLOR[faction], width: 5, join: "round" } }, resolution: 2 });
      label.anchor.set(0.5, 0);
      label.position.set(0, 34);
      const livery = new Livery("ben_cho_quan", this.art, this.lights, null, Math.floor(x * 7 + y * 13) % 31);
      root.addChild(new Sprite(this.textures.ben_cho_quan), livery.root, label);
      this.objectLayer.addChild(root);
      this.captions.attach(label);
      wharf = { root, label, livery };
      this.wharves.set(id, wharf);
    }
    wharf.root.position.set(x * TILE_W, y * TILE_H);
    // Bến nằm dưới thuyền và quân đứng cạnh, không che họ.
    wharf.root.zIndex = wharf.root.y - 2 * TILE_H;
    if (wharf.label.text !== name) wharf.label.text = name;
    wharf.livery.update(wharf.root.x, wharf.root.y, 1, 1, seconds);
  }

  private showCamp(id: string, x: number, y: number, faction: OtherEntity["faction"], name: string, present: Set<string>, seconds: number, outpost?: "doanh_trai" | "doanh_trai_dung"): void {
    present.add(id);
    // Vào vùng giữa là có thể bị vây, nên trại ở đó mang hình thành có lũy và chòi canh.
    const fort = ringAt(x, y) !== null;
    // Nước đổi chỗ thì vẽ lại, để bè hiện hoặc mất theo.
    const look = outpost ? `${outpost}_${faction}` : `thanh_${faction}_${fort ? 2 : 1}`;
    const key = outpost && this.afloat(Math.floor(x), Math.floor(y)) ? `${look}_noi` : look;
    const size = outpost ? OUTPOST_SCALE : CAMP_SCALE;
    this.clearAround(id, x, y, outpost ? OUTPOST_CLEARING : fort ? CAMP_CLEARING * 1.25 : CAMP_CLEARING);
    let camp = this.camps.get(id);
    if (camp && camp.look !== key) {
      camp.livery.destroy();
      camp.root.destroy({ children: true });
      camp = undefined;
    }
    if (!camp) {
      const root = new Container();
      const sprite = new Sprite(this.textures[look]);
      sprite.scale.set(size);
      const label = new Text({
        text: name,
        style: { fontFamily: "Nunito", fontWeight: "800", fontSize: outpost ? 13 : 15, fill: 0xffffff, stroke: { color: FACTION_COLOR[faction], width: 5, join: "round" } },
        resolution: 2,
      });
      // Tên đè lên mái của chính trại này, không vươn lên trên đầu bầy thú hay bãi nằm phía bắc. Quân đứng phía dưới nên không che.
      label.anchor.set(0.5, 0);
      label.position.set(0, ((sprite.texture.trim?.y ?? 0) - sprite.texture.orig.height * sprite.anchor.y) * size + 2);
      const livery = new Livery(look, this.art, this.lights, FACTION_COLOR[faction], (x * 7 + y * 13) % 31);
      if (outpost && this.afloat(Math.floor(x), Math.floor(y))) root.addChild(raft(this.rafts.camp, 6));
      root.addChild(sprite, livery.root, label);
      this.objectLayer.addChild(root);
      this.captions.attach(label);
      camp = { root, sprite, label, livery, look: key };
      this.camps.set(id, camp);
    }
    // Trại có thể dời chỗ, tên có thể thêm ký hiệu liên minh.
    camp.root.position.set(x * TILE_W, y * TILE_H);
    camp.root.zIndex = camp.root.y;
    if (camp.label.text !== name) camp.label.text = name;
    camp.livery.update(camp.root.x, camp.root.y, size, 1, seconds, outpost === "doanh_trai" ? 210 : outpost ? 0 : fort ? 520 : 380);
  }

  /** Phần rào còn lại ở ba mặt trại đang bị vây. */
  private drawWalls(scale: number): void {
    this.wallLayer.clear();
    const drawn = new Set<string>();
    const now = this.client.now();
    const k = Math.max(1, 0.5 / scale);
    const { sieges } = this.client.getSnapshot();
    if (!sieges.length) this.walls.clear();
    for (const { x: atX, y: atY, ...rest } of sieges) {
      // Trại còn mây che thì không vẽ rào.
      if (atX === undefined || atY === undefined) continue;
      const siege = { ...rest, x: atX, y: atY };
      siege.faces.forEach((face, i) => {
        const key = `${siege.id}:${siege.stage}:${i}`;
        const broken = face.left <= 0;
        if (broken && this.walls.get(key) === false && this.active) {
          const [x, y] = facePoint(siege, i);
          audio.play("va_cham");
          this.effects?.play("chem", (x + 0.5) * TILE_W, (y + 0.5) * TILE_H, { size: 240 * k });
        }
        this.walls.set(key, broken);
      });
      if (siege.faces.filter((f) => f.left <= 0).length >= SIEGE.facesToBreak) continue;
      siege.faces.forEach((face, i) => {
        const [x, y] = facePoint(siege, i);
        // Nằm dưới dòng ghi số lính của đạo đứng ở mặt đó.
        const [px, py] = [(x + 0.5) * TILE_W, (y + 0.5) * TILE_H + 56 * k];
        const share = face.left <= 0 ? 0 : wallLeft(face, now);
        this.wallLayer.roundRect(px - 34 * k, py, 68 * k, 10 * k, 4 * k).fill({ color: 0x26303d, alpha: 0.9 });
        if (share > 0) this.wallLayer.roundRect(px - 32 * k, py + 2 * k, Math.max(3, 64 * k * share), 6 * k, 3 * k).fill(face.until ? 0xd9682c : 0xb98a4a);
        const key = `${siege.id}:${i}`;
        drawn.add(key);
        let name = this.wallNames.get(key);
        if (!name) {
          name = new Text({ text: "", style: { fontFamily: "Nunito", fontWeight: "800", fontSize: 12, fill: 0xffffff, stroke: { color: 0x26303d, width: 4, join: "round" } }, resolution: 2 });
          name.anchor.set(0.5, 0);
          this.wallNames.set(key, name);
          this.wallTexts.addChild(name);
        }
        const text = face.left <= 0 ? "Rào đã vỡ" : `${face.until ? "Đang phá rào" : "Rào trại"} ${Math.ceil(share * 100)}%`;
        if (name.text !== text) name.text = text;
        name.position.set(px, py + 11 * k);
        name.scale.set(k);
      });
    }
    for (const [key, name] of this.wallNames) {
      if (drawn.has(key)) continue;
      name.destroy();
      this.wallNames.delete(key);
    }
  }

  private drawPaths(units: readonly OwnUnit[], scale: number): void {
    this.pathLayer.clear();
    const width = 4 / Math.max(scale, 0.35);
    for (const unit of units) {
      if (!unit.march) continue;
      const at = this.client.unitPosition(unit);
      const segment = "segment" in at ? (at.segment as number) : 0;
      const rest = unit.march.path.slice(segment + 1);
      if (rest.length === 0) continue;
      this.pathLayer.moveTo(at.x * TILE_W, at.y * TILE_H);
      for (const [x, y] of rest) this.pathLayer.lineTo(x * TILE_W, y * TILE_H);
      this.pathLayer.stroke({ color: 0xffffff, width, alpha: 0.75, cap: "round", join: "round" });
      const [ex, ey] = rest.at(-1)!;
      this.pathLayer.ellipse(ex * TILE_W, ey * TILE_H, width * 3, width * 1.9).fill({ color: 0xffffff, alpha: 0.9 });
    }
  }
}

/** Trùm đang ở đâu lúc này, kể cả khi đang bay hoặc bò. */
function bossSpots({ spots, move }: BossView, now: number): (readonly [number, number])[] {
  if (!move || now >= move.arriveAt) return spots;
  const { x, y } = marchAt(move, now);
  return [[x, y]];
}

interface GateSite {
  root: Container; livery: Livery; sprite: Sprite; label: Text; bar: Graphics; under: number; parts: Container[];
  /** Đổi thì phải dựng lại hình. */
  key: string;
  /** Vệt máu trắng tụt theo sau, mức máu đã nảy số, và hình thanh đang vẽ. */
  trail: number; mark: number; drawn: string;
  seen: number; hitAt: number; noted: number;
}

/** Đạo quân quay về phía trùm và đánh. Quân không chết trong trận này, nên đội hình luôn đủ. */
function strikeBoss(actor: Actor, at: { x: number; y: number }, [bx]: readonly [number, number], seconds: number): void {
  actor.fight(at.x, at.y, at.x > bx ? 0.01 : -0.01, seconds, { flow: 1, start: 1, end: 1, lost: 0, sinceStrike: Infinity, strike: 0 });
}

/** Bãi ghi cấp, mỏ lớn ghi thêm số đội đang lấy. */
function labelOf(site: Site): string {
  if (site.kind === "ruin") return "Phế tích";
  if (site.kind === "dock") return site.name;
  if (site.kind === "beast" && site.bandit) return `Cướp đói ${site.level}`;
  if (site.kind === "beast" && site.alpha) return `Đầu đàn ${site.level}`;
  const mine = site.kind === "node" ? site.mine : undefined;
  return !mine ? String(site.level) : mine.opensAt ? `Cấp ${site.level}, sắp mọc` : `Cấp ${site.level} (${mine.teams}/${mine.slots})`;
}

/** Ranh giới các vành ở vùng giữa. Vành ngoài cùng vẽ đậm vì bước qua là hết an toàn. */
function drawRings(g: Graphics, width: number, chasms: boolean): void {
  for (const ring of RINGS) {
    const { outer } = RING[ring];
    // Vành nào Vực Độc nằm ngay ranh giới thì sông đã là vạch chia, không vẽ thêm nét đứt đè cạnh.
    if (chasms && Math.abs(PASS.radius[ring] - outer) < 10) continue;
    const edge = ring === "bien_vien";
    // Nét đứt dài chừng ba ô, vòng nào cũng cùng độ dài nét.
    const dashes = Math.round((2 * Math.PI * outer) / 5);
    for (const [grow, color, alpha] of [[2.2, 0x2a1710, 0.22], [1, edge ? 0xd9553c : 0xe8bd68, 0.62]] as const) {
      for (let i = 0; i < dashes; i++) {
        for (const [k, first] of [[0, true], [0.3, false], [0.6, false]] as const) {
          const angle = ((i + k) / dashes) * 2 * Math.PI;
          const [x, y] = [Math.cos(angle) * outer * TILE_W, Math.sin(angle) * outer * TILE_H];
          if (first) g.moveTo(x, y);
          else g.lineTo(x, y);
        }
      }
      g.stroke({ color, width: width * grow * (edge ? 1.25 : 0.9), alpha, cap: "round", join: "round" });
    }
  }
}

/** Vỡ trận thì số lính vẫn còn nhiều, nên ghi rõ cạnh con số. side 0 là mình. */
const fled = ({ start }: BattleView, { counts, end }: { counts: [number, number]; end: [number, number] }, side: 0 | 1) => {
  const of = (i: 0 | 1) => ({ count: counts[i], start: start[i], end: end[i] });
  return routed(of(side), of(side ? 0 : 1)) ? "Vỡ trận! " : "";
};

/** Thanh nộ của một bên lúc này, chạy mượt giữa hai nhịp. null khi bên đó không có chủ tướng. side 0 là mình. */
function rageNow(battle: BattleView, side: 0 | 1, chief: General | undefined, since: number, until: number, now: number): { fill: number } | null {
  if (!chief || !battle.rage?.length) return null;
  const at = Math.max(0, Math.min(1, (now - since) / Math.max(1, until - since))) * battle.rage.length;
  const beat = Math.min(battle.rage.length - 1, Math.floor(at));
  const from = beat ? battle.rage[beat - 1]![side] : 0;
  return { fill: from + (battle.rage[beat]![side] - from) * (at - beat) };
}

/** Tên lệnh tướng hai bên đang hô lúc này, null khi không có. */
function shoutsAt(battle: BattleView, since: number, until: number, now: number, chiefs: readonly [(General | undefined)?, (General | undefined)?] = []): [string | null, string | null] {
  const beat = ((now - since) / Math.max(1, until - since)) * battle.history.length + 1;
  const of = (side: 0 | 1) => {
    const order = battle.orders?.find((o) => o.side === side && beat >= o.beat && beat < o.beat + 1.2);
    return order ? GENERAL[order.general].order : null;
  };
  return [of(0), of(1)];
}

/** Lúc chủ tướng của mình cất tiếng ra lệnh. null: trận xong trước khi kịp ra lệnh. */
function orderAt(battle: BattleView, since: number, until: number): number | null {
  const beat = battle.orders?.find((o) => o.side === 0)?.beat;
  return beat === undefined ? null : since + ((beat - 1) / Math.max(1, battle.history.length)) * (until - since);
}

const titled = (tag: string | null | undefined, name: string) => (tag ? `[${tag}] ${name}` : name);

/** Đoán chỗ đứng trong vài giây máy chủ cho phép, hết hạn thì đứng yên chờ tin mới. */
function predict({ x, y, vx, vy, at, until }: OtherEntity, now: number): { x: number; y: number } {
  const seconds = Math.max(0, Math.min(now, until) - at) / 1000;
  return { x: x + vx * seconds, y: y + vy * seconds };
}
