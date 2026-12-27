import {
  Buffer, BufferImageSource, BufferUsage, Geometry, GlProgram, ImageSource, Rectangle, RenderTarget, RendererType, Shader, State, Texture, TextureSource, UniformGroup,
  type Container, type Renderer, type Sprite, type WebGLRenderer,
} from "pixi.js";
import { quality } from "../fx/quality.ts";
import { HIDDEN, SHADOW, TILT_COS, TILT_SIN, boxOf, shelve, type Box, type Clip, type Rig } from "./rig.ts";

/** Một mét của lính dài chừng này điểm trên bản đồ. */
export const RIG_UNIT = 35;
/** Số người vẽ cùng lúc nhiều nhất cho mỗi loại lính. */
const MOST = 192;
const FLOATS = 13;
/** Góc xoay làm tròn về chừng này nấc, để những người quay cùng hướng dùng chung một ô. */
const YAWS = 64;
/** Cỡ tấm vẽ theo mức hiệu ứng. Chỉ mức đầy đủ mới khử răng cưa bốn mẫu vì tốn bộ nhớ gấp bốn. */
const SHEET: Record<0 | 1 | 2, { size: number; smooth: boolean }> = { 0: { size: 1024, smooth: false }, 1: { size: 2048, smooth: false }, 2: { size: 2048, smooth: true } };
/** Mỗi mét dài dưới chừng này điểm ảnh thì vẽ bản ít mặt, mắt không nhận ra. Máy yếu thì gần hơn mới vẽ kỹ. */
const FINE: Record<0 | 1 | 2, number> = { 0: 90, 1: 55, 2: 40 };
/** Khe giữa hai ô, để lúc phóng không lem sang nhau. */
const GAP = 2;

const VERTEX = `#version 300 es
in vec3 aPosition; in vec3 aNormal; in vec2 aUv; in vec4 aJoints; in vec4 aWeights; in float aPart;
in vec4 aCell; in vec4 aPose; in vec2 aYaw; in vec3 aColor;
uniform highp sampler2D uPoses;
uniform float uShadow;
out vec2 vUv; out vec3 vNormal; out vec3 vColor; flat out int vPart;
mat3x4 bone(int row, int j) {
  return mat3x4(texelFetch(uPoses, ivec2(j, row), 0), texelFetch(uPoses, ivec2(j + 1, row), 0), texelFetch(uPoses, ivec2(j + 2, row), 0));
}
mat3x4 pose(int row) {
  ivec4 j = ivec4(aJoints + 0.5) * 3;
  mat3x4 m = bone(row, j.x) * aWeights.x;
  if (aWeights.y > 0.0) m += bone(row, j.y) * aWeights.y;
  if (aWeights.z > 0.0) m += bone(row, j.z) * aWeights.z;
  if (aWeights.w > 0.0) m += bone(row, j.w) * aWeights.w;
  return m;
}
vec3 turn(vec3 p) { return vec3(p.x * aYaw.x + p.z * aYaw.y, p.y, p.z * aYaw.x - p.x * aYaw.y); }
void main() {
  mat3x4 m = pose(int(aPose.x));
  if (aPose.z > 0.0) m = m * (1.0 - aPose.z) + pose(int(aPose.y)) * aPose.z;
  vec3 p = turn(vec4(aPosition, 1.0) * m);
  vUv = aUv; vPart = int(aPart + 0.5); vColor = aColor;
  vNormal = turn(aNormal * mat3(m[0].xyz, m[1].xyz, m[2].xyz));
  if (p.y < ${HIDDEN.toFixed(1)}) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; }
  float depth = p.z * ${TILT_COS.toFixed(5)} + p.y * ${TILT_SIN.toFixed(5)};
  vec2 at = vec2(p.x, p.z * ${TILT_SIN.toFixed(5)} - p.y * ${TILT_COS.toFixed(5)});
  if (uShadow > 0.5) {
    float high = max(p.y, 0.0);
    at = vec2(p.x + ${SHADOW[0].toFixed(3)} * high, (p.z + ${SHADOW[1].toFixed(3)} * high) * ${TILT_SIN.toFixed(5)});
    if (vPart == 2) at = vec2(9999.0);
  }
  gl_Position = vec4(aCell.xy + at * aCell.zw, uShadow > 0.5 ? 0.98 : clamp(-depth / 10.0, -0.95, 0.95), 1.0);
}`;

const FRAGMENT = `#version 300 es
in vec2 vUv; in vec3 vNormal; in vec3 vColor; flat in int vPart;
uniform sampler2D uBody; uniform sampler2D uGear;
uniform float uShadow;
out vec4 finalColor;
void main() {
  if (uShadow > 0.5) { finalColor = vec4(vec3(0.020, 0.045, 0.060) * 0.55, 0.55); return; }
  if (vPart == 2) { finalColor = vec4(texture(uGear, vUv).rgb, 1.0); return; }
  vec3 c = vPart == 1 ? texture(uGear, vUv).rgb : texture(uBody, vUv).rgb;
  // Vải và lông nhuộm xanh trong hình gốc đổi sang màu phe, giữ nguyên nếp sáng tối.
  float dyed = smoothstep(0.03, 0.16, (c.b - max(c.r, c.g * 1.02)) / max(c.b, 0.12));
  float shade = max(c.b, 0.02);
  c = mix(c, clamp(vColor * shade * 1.5 + max(0.0, shade - 0.62) * 0.5, 0.0, 1.0), dyed);
  vec3 n = normalize(vNormal);
  vec3 light = mix(vec3(0.50, 0.45, 0.40), vec3(0.72, 0.70, 0.70), n.y * 0.5 + 0.5)
    + vec3(1.02, 0.94, 0.82) * max(0.0, dot(n, vec3(0.500, 0.700, 0.510)))
    + vec3(0.34, 0.36, 0.44) * max(0.0, dot(n, vec3(-0.590, 0.500, 0.634)))
    + vec3(0.42, 0.44, 0.55) * max(0.0, dot(n, vec3(-0.300, 0.450, -0.841)));
  vec3 lit = pow(pow(c, vec3(2.2)) * light * 0.95, vec3(1.0 / 2.2));
  // Da và đồ da trong hình gốc ngả cam gắt, đứng cạnh đuốc thành đỏ. Dịu lại riêng màu nóng, vải theo phe giữ nguyên.
  float warm = smoothstep(0.12, 0.45, (lit.r - lit.b) / max(lit.r, 0.05)) * (1.0 - dyed);
  float grey = dot(lit, vec3(0.30, 0.59, 0.11));
  lit = mix(lit, mix(vec3(grey), lit, 0.70) * vec3(0.99, 1.03, 1.02), warm);
  finalColor = vec4(lit, 1.0);
}`;

/** Lính 3D đã nằm trên card đồ họa. */
interface Troop3D { rig: Rig; geometry: Geometry; /** Bản ít mặt. */ light: Geometry; body: Shader; shadow: Shader; instances: Float32Array; buffer: Buffer; count: number; /** Người to nhất trong khung hình này, tính bằng điểm ảnh mỗi mét. */ detail: number; sources: TextureSource[]; images: ImageBitmap[] }

export interface Pose { clip: Clip; frame: number; /** Dáng cũ đang nhạt dần sang dáng mới, và còn lại bao nhiêu phần. */ from?: { clip: Clip; frame: number; left: number } | null | undefined }
/** Một ô trên tấm vẽ, đặt vào Sprite nào cũng được trong khung hình này. */
export interface Drawn { texture: Texture; anchorX: number; anchorY: number }
interface Order { troop: Troop3D; box: Box; detail: number; rows: [number, number, number]; yaw: number; color: number; drawn: Drawn }

/**
 * Vẽ mọi người lính 3D lên một tấm hình chung ở đầu mỗi khung, rồi bản đồ dán từng ô như hình thường.
 * Nhờ vậy lính vẫn đứng trước sau cây cối đúng chỗ, và hai người cùng dáng cùng hướng chỉ phải vẽ một lần.
 */
export class RigStage {
  private readonly renderer: WebGLRenderer;
  private readonly orders = new Map<string, Order>();
  private readonly pool: Drawn[] = [];
  private readonly state = new State();
  private sheet: TextureSource;
  private target: RenderTarget;
  private level: 0 | 1 | 2;
  /** Độ nét lúc đông quân: tấm vẽ chật thì mọi ô nhỏ lại cùng nhau, rồi nới dần khi thưa. */
  private fit = 1;
  /** Phần thế giới đang thấy. Người ở ngoài không cần vẽ. */
  private view: Rectangle | null = null;
  private detail = 1;

  constructor(renderer: WebGLRenderer) {
    this.renderer = renderer;
    this.state.blend = false;
    this.state.depthTest = true;
    this.state.depthMask = true;
    this.state.culling = false;
    this.level = quality.level;
    [this.sheet, this.target] = this.open();
  }

  /** Card đồ họa đủ sức vẽ lính 3D không. Không thì dùng bộ hình chụp sẵn. */
  static for(renderer: Renderer): RigStage | null {
    if (renderer.type !== RendererType.WEBGL) return null;
    const { context, gl } = renderer as WebGLRenderer;
    if (context.webGLVersion !== 2 || (gl.getParameter(gl.MAX_VERTEX_TEXTURE_IMAGE_UNITS) as number) < 1) return null;
    return new RigStage(renderer as WebGLRenderer);
  }

  private open(): [TextureSource, RenderTarget] {
    const { size, smooth } = SHEET[this.level];
    const sheet = new TextureSource({ width: size, height: size, antialias: smooth, scaleMode: "linear", alphaMode: "premultiplied-alpha", autoGarbageCollect: false });
    return [sheet, new RenderTarget({ colorTextures: [sheet], depth: true })];
  }

  /** view: phần đang thấy, tính theo hệ tọa độ của nơi đặt lính. detail: một đơn vị ở đó dài mấy điểm ảnh. */
  look(view: Rectangle | null, detail: number): void {
    this.view = view;
    this.detail = detail;
  }

  sees(x: number, y: number, reach: number): boolean {
    const { view } = this;
    return !view || (x > view.x - reach && x < view.right + reach && y > view.y - reach && y < view.bottom + reach);
  }

  /** scale: người lính được phóng mấy lần so với cỡ thường. */
  ask(troop: Troop3D, { clip, frame, from }: Pose, yaw: number, color: number, scale: number): Drawn {
    const step = ((Math.round((yaw / (2 * Math.PI)) * YAWS) % YAWS) + YAWS) % YAWS;
    const track = troop.rig.clips[clip];
    const old = from && troop.rig.clips[from.clip];
    const rows: Order["rows"] = [track.start + frame, old ? old.start + from.frame : 0, old ? Math.round(from.left * 32) / 32 : 0];
    const detail = this.detail * scale * RIG_UNIT;
    const key = `${troop.geometry.uid}:${step}:${color}:${rows}:${Math.round(detail)}`;
    const same = this.orders.get(key);
    if (same) return same.drawn;
    const turned = (step / YAWS) * 2 * Math.PI;
    let box = boxOf(track, frame, turned);
    if (old && rows[2] > 0) {
      const other = boxOf(old, from.frame, turned);
      box = { left: Math.min(box.left, other.left), top: Math.min(box.top, other.top), right: Math.max(box.right, other.right), bottom: Math.max(box.bottom, other.bottom) };
    }
    const drawn = this.pool[this.orders.size] ??= { texture: new Texture({ source: this.sheet, frame: new Rectangle(0, 0, 1, 1), orig: new Rectangle(0, 0, 1, 1), dynamic: true }), anchorX: 0, anchorY: 0 };
    const [width, height] = [box.right - box.left, box.bottom - box.top];
    drawn.texture.orig.width = width * RIG_UNIT;
    drawn.texture.orig.height = height * RIG_UNIT;
    drawn.anchorX = -box.left / width;
    drawn.anchorY = -box.top / height;
    this.orders.set(key, { troop, box, detail, rows, yaw: turned, color, drawn });
    return drawn;
  }

  /** Vẽ hết những ô vừa xin. Gọi một lần mỗi khung hình, trước khi vẽ bản đồ. */
  flush(): void {
    if (this.level !== quality.level) this.relevel();
    const orders = [...this.orders.values()];
    this.orders.clear();
    if (!orders.length) return;
    const { width, height } = this.sheet;
    let [cells, spots]: [{ width: number; height: number }[], [number, number][] | null] = [[], null];
    this.fit = Math.min(1, this.fit * 1.02);
    while (!spots) {
      cells = orders.map(({ box, detail }) => ({ width: Math.ceil((box.right - box.left) * detail * this.fit) + GAP, height: Math.ceil((box.bottom - box.top) * detail * this.fit) + GAP }));
      spots = shelve(cells, width, height);
      if (!spots) this.fit *= 0.92;
    }
    const troops = new Set<Troop3D>();
    orders.forEach(({ troop, box, detail, rows, yaw, color, drawn }, i) => {
      const [x, y] = spots[i]!;
      const unit = detail * this.fit;
      const { frame } = drawn.texture;
      frame.x = x;
      frame.y = y;
      frame.width = (box.right - box.left) * unit;
      frame.height = (box.bottom - box.top) * unit;
      drawn.texture.update();
      if (troop.count >= MOST) return;
      troop.instances.set([
        ((x - box.left * unit) / width) * 2 - 1, ((y - box.top * unit) / height) * 2 - 1, (unit / width) * 2, (unit / height) * 2,
        rows[0], rows[1], rows[2], 0, Math.cos(yaw), Math.sin(yaw), ((color >> 16) & 255) / 255, ((color >> 8) & 255) / 255, (color & 255) / 255,
      ], troop.count++ * FLOATS);
      troop.detail = Math.max(troop.detail, unit);
      troops.add(troop);
    });
    const { renderTarget, encoder } = this.renderer;
    renderTarget.bind({ target: this.target, clear: true, clearColor: [0, 0, 0, 0] });
    for (const pass of ["shadow", "body"] as const) {
      for (const troop of troops) {
        if (pass === "shadow") troop.buffer.update();
        encoder.draw({ geometry: pass === "shadow" || troop.detail < FINE[this.level] ? troop.light : troop.geometry, shader: troop[pass], state: this.state, topology: "triangle-list", instanceCount: troop.count });
      }
    }
    renderTarget.finishRenderPass();
    for (const troop of troops) troop.count = troop.detail = 0;
  }

  /** Đổi mức hiệu ứng thì đổi cỡ tấm vẽ. */
  private relevel(): void {
    this.level = quality.level;
    const [oldSheet, oldTarget] = [this.sheet, this.target];
    [this.sheet, this.target] = this.open();
    this.fit = 1;
    for (const { texture } of this.pool) texture.source = this.sheet;
    oldTarget.destroy();
    oldSheet.destroy();
  }

  destroy(): void {
    this.orders.clear();
    for (const { texture } of this.pool) texture.destroy();
    this.target.destroy();
    this.sheet.destroy();
  }
}

/** Sân khấu của khung vẽ đang mở. null khi máy không vẽ được lính 3D. */
let stage: RigStage | null = null;
export const rigStage = (): RigStage | null => stage;
export function openRigStage(renderer: Renderer): void { stage = RigStage.for(renderer); }
export function closeRigStage(): void {
  stage?.destroy();
  stage = null;
}

/** Người dùng chung mô hình với người khác. */
const SAME: Partial<Record<string, string>> = { nguoi_ganh: "chay_doi_ganh" };

/** Loại quân này vẽ bằng 3D được trên máy này không. */
export const isRigged = (code: string): boolean => stage !== null && __RIGGED__.includes(SAME[code] ?? code);

const program = () => GlProgram.from({ vertex: VERTEX, fragment: FRAGMENT, name: "linh-3d", preferredFragmentPrecision: "highp" });

let reader: Worker | null = null;
let asked = 0;
const waiting = new Map<number, { resolve: (rig: Rig) => void; reject: (error: Error) => void }>();

function fetchRig(url: string): Promise<Rig> {
  if (!reader) {
    reader = new Worker(new URL("./rigWorker.ts", import.meta.url), { type: "module" });
    reader.onmessage = ({ data: { id, rig, error } }: MessageEvent<{ id: number; rig?: Rig; error?: string }>) => {
      const asker = waiting.get(id);
      waiting.delete(id);
      if (rig) asker?.resolve(rig);
      else asker?.reject(new Error(error));
    };
    reader.onerror = () => {
      for (const { reject } of waiting.values()) reject(new Error("Luồng đọc lính 3D bị lỗi"));
      waiting.clear();
      reader = null;
    };
  }
  const id = ++asked;
  return new Promise((resolve, reject) => {
    waiting.set(id, { resolve, reject });
    reader!.postMessage({ id, url: new URL(url, location.href).href });
  });
}

async function build(code: string): Promise<Troop3D> {
  const rig = await fetchRig(`/quan_3d/${code}.glb`);
  const images = await Promise.all([rig.images.body, rig.images.gear].map((blob) => createImageBitmap(blob)));
  const [body, gear] = images.map((resource) => new ImageSource({ resource, autoGenerateMipmaps: true, scaleMode: "linear" })) as [ImageSource, ImageSource];
  const poses = new BufferImageSource({ resource: rig.poses, width: rig.poseWidth, height: rig.poseHeight, format: "rgba32float", scaleMode: "nearest", alphaMode: "no-premultiply-alpha", autoGenerateMipmaps: false });
  const instances = new Float32Array(MOST * FLOATS);
  const vertices = (data: Float32Array) => new Buffer({ data, usage: BufferUsage.VERTEX | BufferUsage.COPY_DST });
  const buffer = vertices(instances);
  const each = (format: "float32x2" | "float32x3" | "float32x4", offset: number) => ({ buffer, format, stride: FLOATS * 4, offset: offset * 4, instance: true });
  const attributes = {
    aPosition: { buffer: vertices(rig.position), format: "float32x3" as const },
    aNormal: { buffer: vertices(rig.normal), format: "float32x3" as const },
    aUv: { buffer: vertices(rig.uv), format: "float32x2" as const },
    aJoints: { buffer: vertices(new Float32Array(rig.joints)), format: "float32x4" as const },
    aWeights: { buffer: vertices(rig.weights), format: "float32x4" as const },
    aPart: { buffer: vertices(rig.part), format: "float32" as const },
    aCell: each("float32x4", 0), aPose: each("float32x4", 4), aYaw: each("float32x2", 8), aColor: each("float32x3", 10),
  };
  const [geometry, light] = [rig.index, rig.light].map((indexBuffer) => new Geometry({ attributes: { ...attributes }, indexBuffer })) as [Geometry, Geometry];
  const shader = (shadow: number) => new Shader({ glProgram: program(), resources: { uBody: body, uGear: gear, uPoses: poses, pass: new UniformGroup({ uShadow: { value: shadow, type: "f32" } }) } });
  return { rig, geometry, light, body: shader(0), shadow: shader(1), instances, buffer, count: 0, detail: 0, sources: [body, gear, poses], images };
}

interface Entry { wearers: number; loading: Promise<Troop3D>; timer: number }
const entries = new Map<string, Entry>();

/** Mượn một loại lính 3D. wearer bị hủy thì trả lại, không ai mượn một lúc thì bỏ khỏi bộ nhớ. */
export function loadRig(name: string, wearer: Container): Promise<Troop3D> {
  const code = SAME[name] ?? name;
  let entry = entries.get(code);
  if (!entry) {
    const fresh: Entry = { wearers: 0, loading: build(code), timer: 0 };
    fresh.loading.catch(() => { if (entries.get(code) === fresh) entries.delete(code); });
    entries.set(code, fresh);
    entry = fresh;
  }
  const worn = entry;
  worn.wearers++;
  clearTimeout(worn.timer);
  wearer.once("destroyed", () => {
    if (--worn.wearers > 0) return;
    worn.timer = window.setTimeout(() => {
      if (worn.wearers > 0) return;
      if (entries.get(code) === worn) entries.delete(code);
      worn.loading.then(({ geometry, light, body, shadow, sources, images }) => {
        body.destroy();
        shadow.destroy();
        light.destroy();
        geometry.destroy(true);
        for (const source of sources) source.destroy();
        for (const image of images) image.close();
      }, () => undefined);
    }, quality.budget.keepMs);
  });
  return worn.loading;
}

/** Dán ô vừa vẽ vào sprite. */
export function wear(sprite: Sprite, { texture, anchorX, anchorY }: Drawn): void {
  sprite.texture = texture;
  sprite.anchor.set(anchorX, anchorY);
}

export type { Troop3D };
