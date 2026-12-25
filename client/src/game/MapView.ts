import { Application, Assets, Container, Graphics, Sprite, Text, UniformGroup, type Spritesheet, type Texture } from "pixi.js";
import { Viewport } from "pixi-viewport";
import { CHUNK, type OtherEntity, type OwnUnit } from "@game/shared";
import type { GameClient } from "../net.ts";
import { Actor, FACTION_COLOR } from "./actor.ts";
import { createDecor, destroyAll } from "./decor.ts";
import { createChunkGeometry, GROUND_TEXTURES, GroundChunk, TILE_H, TILE_W } from "./ground.ts";

const MIN_ZOOM = 0.16;
const MAX_ZOOM = 1.8;
/** Thu nhỏ quá mức này thì bỏ cây cỏ, vì không còn nhìn ra mà vẫn tốn máy. */
const DECOR_ZOOM = 0.34;
const CAMP_CLEARING = 3.6;

interface Chunk { ground: GroundChunk; decor: Sprite[]; dirty: boolean; decorDirty: boolean }

export interface MapEvents {
  onGround(x: number, y: number, screenX: number, screenY: number): void;
  onUnit(unitId: string): void;
  onMove(): void;
}

export class MapView {
  private readonly app = new Application();
  private viewport!: Viewport;
  private readonly groundLayer = new Container();
  private readonly pathLayer = new Graphics();
  private readonly objectLayer = new Container({ sortableChildren: true });
  private readonly marker = new Graphics();
  private readonly uniforms = new UniformGroup({ uTime: { value: 0, type: "f32" }, uLod: { value: 0, type: "f32" } });
  private readonly geometry = createChunkGeometry();
  private readonly chunks = new Map<string, Chunk>();
  private readonly actors = new Map<string, Actor>();
  private readonly camps = new Map<string, Container>();
  private grounds: Texture[] = [];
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

  async mount(host: HTMLElement): Promise<void> {
    await this.app.init({
      preference: "webgl", resizeTo: host, background: 0x9aa0a8, antialias: false, autoDensity: true,
      // Điện thoại mật độ 3x vẽ ở 2x là đủ nét và nhẹ hơn gấp đôi.
      resolution: Math.min(devicePixelRatio, 2),
    });
    const [map, units, grounds] = await Promise.all([
      Assets.load<Spritesheet>("/assets/atlas/ban_do@2x.json"),
      Assets.load<Spritesheet>("/assets/atlas/quan@2x.json"),
      Promise.all(GROUND_TEXTURES.map((name) => Assets.load<Texture>({
        src: `/assets/nen/${name}.png`, data: { autoGenerateMipmaps: true, addressMode: "repeat", scaleMode: "linear" },
      }))),
      document.fonts.load("600 13px 'Be Vietnam Pro'", "Đội quân"),
    ]);
    if (this.destroyed) return this.app.destroy(true);
    this.textures = { ...map.textures, ...units.textures };
    this.grounds = grounds;

    host.appendChild(this.app.canvas);
    this.viewport = new Viewport({ screenWidth: host.clientWidth, screenHeight: host.clientHeight, events: this.app.renderer.events });
    this.viewport.drag().pinch().wheel({ smooth: 4 }).decelerate({ friction: 0.93 }).clampZoom({ minScale: MIN_ZOOM, maxScale: MAX_ZOOM });
    this.viewport.addChild(this.groundLayer, this.pathLayer, this.marker, this.objectLayer);
    this.app.stage.addChild(this.viewport);
    this.viewport.setZoom(host.clientWidth < 700 ? 0.75 : 1);

    const camp = this.client.getSnapshot().player!.camp;
    this.focus(camp.x, camp.y);
    this.viewport.on("clicked", ({ world, screen }) => this.click(world.x, world.y, screen.x, screen.y));
    this.viewport.on("moved", () => this.events.onMove());
    this.app.renderer.on("resize", () => this.viewport.resize(this.app.screen.width, this.app.screen.height));
    this.client.onCells = (cells) => this.markDirty(cells);
    this.app.ticker.add(() => this.frame());
  }

  destroy(): void {
    this.destroyed = true;
    this.client.onCells = () => {};
    if (this.app.canvas?.parentNode) this.app.destroy(true, { children: true });
  }

  focus(x: number, y: number): void {
    this.viewport?.moveCenter(x * TILE_W, y * TILE_H);
  }

  select(unitId: string | null): void {
    this.selectedId = unitId;
  }

  showTarget(target: { x: number; y: number } | null): void {
    this.marker.clear();
    if (!target) return;
    this.marker.ellipse((target.x + 0.5) * TILE_W, (target.y + 0.5) * TILE_H, 22, 13)
      .fill({ color: 0xffffff, alpha: 0.2 }).stroke({ color: 0xffffff, width: 3 });
  }

  private click(wx: number, wy: number, sx: number, sy: number): void {
    const reach = 40 / Math.min(1, this.viewport.scale.x);
    let nearest: { id: string; distance: number } | null = null;
    for (const unit of this.client.getSnapshot().units) {
      const { x, y } = this.client.unitPosition(unit);
      const distance = Math.hypot(x * TILE_W - wx, (y * TILE_H - 14 - wy) * 1.3);
      if (distance < reach && distance < (nearest?.distance ?? Infinity)) nearest = { id: unit.id, distance };
    }
    if (nearest) this.events.onUnit(nearest.id);
    else this.events.onGround(Math.floor(wx / TILE_W), Math.floor(wy / TILE_H), sx, sy);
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
    const scale = this.viewport.scale.x;
    const pixels = scale * this.app.renderer.resolution;
    this.uniforms.uniforms.uTime = seconds;
    this.uniforms.uniforms.uLod = Math.max(0, -Math.log2(pixels));
    this.updateChunks(scale);
    this.updateActors(seconds, scale);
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
      destroyAll(this.objectLayer, chunk.decor);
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
          chunk = { ground: new GroundChunk(cx, cy, this.geometry, this.grounds, this.uniforms), decor: [], dirty: true, decorDirty: true };
          this.groundLayer.addChild(chunk.ground.mesh);
          this.chunks.set(key, chunk);
        }
        if (chunk.dirty) {
          chunk.ground.refresh(this.tileAt);
          chunk.dirty = false;
        }
        if (!showDecor && chunk.decor.length) {
          destroyAll(this.objectLayer, chunk.decor);
          chunk.decor = [];
          chunk.decorDirty = true;
        }
        if (showDecor && chunk.decorDirty && decorBudget-- > 0) {
          destroyAll(this.objectLayer, chunk.decor);
          chunk.decor = createDecor(cx, cy, this.tileAt, this.textures, this.nearCamp);
          if (chunk.decor.length) this.objectLayer.addChild(...chunk.decor);
          chunk.decorDirty = false;
        }
      }
    }
  }

  private tileAt = (x: number, y: number) => this.client.tile(x, y);

  private nearCamp = (x: number, y: number): boolean => {
    const camp = this.client.getSnapshot().player!.camp;
    return Math.hypot(x - camp.x, y - camp.y) < CAMP_CLEARING;
  };

  private updateActors(seconds: number, scale: number): void {
    const { units, player } = this.client.getSnapshot();
    const now = this.client.now();
    // Thu nhỏ bản đồ thì phóng to đội quân lên một phần, để vẫn thấy và bấm trúng.
    const boost = Math.max(1, 0.5 / scale);
    const present = new Set<string>();

    this.showCamp("own", player!.camp.x + 0.5, player!.camp.y + 0.5, player!.faction, player!.name, present);
    for (const unit of units) {
      present.add(unit.id);
      const actor = this.actor(unit.id, () => new Actor(unit.kind, player!.faction, unit.kind === "army" ? "Đội quân" : "Trinh sát", true, this.textures));
      const at = this.client.unitPosition(unit);
      actor.place(at.x, at.y, at.vx, at.vy, seconds);
      actor.selected = unit.id === this.selectedId;
      actor.scale.set(boost);
    }
    for (const other of this.client.others.values()) {
      if (other.kind === "camp") {
        this.showCamp(other.id, other.x, other.y, other.faction, other.name, present);
        continue;
      }
      const { kind } = other;
      present.add(other.id);
      const at = predict(other, now);
      const actor = this.actor(other.id, () => new Actor(kind, other.faction, other.name, false, this.textures));
      actor.place(at.x, at.y, other.vx, other.vy, seconds);
      actor.scale.set(boost);
    }
    for (const map of [this.actors, this.camps] as Map<string, Container>[]) {
      for (const [id, item] of map) {
        if (present.has(id)) continue;
        item.destroy({ children: true });
        map.delete(id);
      }
    }
    this.drawPaths(units, scale);
  }

  private actor(id: string, create: () => Actor): Actor {
    let actor = this.actors.get(id);
    if (!actor) {
      actor = create();
      this.actors.set(id, actor);
      this.objectLayer.addChild(actor);
    }
    return actor;
  }

  private showCamp(id: string, x: number, y: number, faction: OtherEntity["faction"], name: string, present: Set<string>): void {
    present.add(id);
    if (this.camps.has(id)) return;
    const camp = new Container();
    const sprite = new Sprite(this.textures[`thanh_${faction}_1`]);
    sprite.scale.set(1.15);
    const label = new Text({
      text: name,
      style: { fontFamily: "Be Vietnam Pro", fontWeight: "700", fontSize: 15, fill: 0xffffff, stroke: { color: FACTION_COLOR[faction], width: 5, join: "round" } },
      resolution: 2,
    });
    // Đặt tên phía trên trại, vì quân luôn đứng ở phía dưới.
    label.anchor.set(0.5, 1);
    label.position.set(0, -sprite.height * sprite.anchor.y - 4);
    camp.addChild(sprite, label);
    camp.position.set(x * TILE_W, y * TILE_H);
    camp.zIndex = camp.y;
    this.camps.set(id, camp);
    this.objectLayer.addChild(camp);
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

/** Đoán chỗ đứng trong vài giây máy chủ cho phép, hết hạn thì đứng yên chờ tin mới. */
function predict({ x, y, vx, vy, at, until }: OtherEntity, now: number): { x: number; y: number } {
  const seconds = Math.max(0, Math.min(now, until) - at) / 1000;
  return { x: x + vx * seconds, y: y + vy * seconds };
}
