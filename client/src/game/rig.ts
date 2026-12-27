/** Đọc tệp lính 3D (.glb) và tính sẵn thế xương của từng khung hình. Không đụng tới card đồ họa nên thử được bằng máy. */

export const CLIPS = ["dung", "di", "danh", "trung", "guc"] as const;
export type Clip = (typeof CLIPS)[number];
/** Số dáng mỗi giây trong tệp. */
export const RIG_FPS = 60;
/** Bản đồ nhìn chéo từ trên xuống chừng này. */
const TILT = (38 * Math.PI) / 180;
export const [TILT_SIN, TILT_COS] = [Math.sin(TILT), Math.cos(TILT)];
/** Mỗi mét chiều cao đổ bóng dài chừng này: sang trái và hơi về phía người xem, cùng phía với bóng nhà. */
export const SHADOW = [-0.8, 0.25] as const;
/** Đồ nghề đang giấu nằm sâu dưới đất, không vẽ và không tính vào khung. */
export const HIDDEN = -1;

/** Khung bao trên màn hình tính bằng mét, gốc ở chỗ đặt chân, trục y hướng xuống. */
export interface Box { left: number; top: number; right: number; bottom: number }
interface Track { start: number; length: number; boxes: Float32Array }
export interface Rig {
  position: Float32Array;
  normal: Float32Array;
  uv: Float32Array;
  joints: Uint8Array;
  weights: Float32Array;
  /** 0 thân, 1 đồ nghề, 2 lửa. */
  part: Float32Array;
  index: Uint32Array;
  /** Cùng các đỉnh đó nhưng ít mặt hơn nhiều, chỉ dùng cho bóng đổ. */
  light: Uint32Array;
  /** Mỗi hàng một khung hình, mỗi xương ba điểm là ba hàng của ma trận. */
  poses: Float32Array;
  poseWidth: number;
  poseHeight: number;
  clips: Record<Clip, Track>;
  /** Mỗi giây động tác đi bước được mấy mét. */
  pace: number;
  /** Đòn đánh chạm đích ở giây thứ mấy của động tác đánh. null thì tệp không ghi. */
  hit: number | null;
  /** Chỗ xa nhất vươn tới kể từ chân, tính bằng mét. */
  reach: number;
  images: { body: Blob; gear: Blob };
}

interface Accessor { bufferView: number; byteOffset?: number; componentType: number; normalized?: boolean; count: number; type: "SCALAR" | "VEC2" | "VEC3" | "VEC4" | "MAT4" }
interface Gltf {
  /** pace, hit: ghi sẵn cho con bay, con bò và trùm, vì đo bàn chân không ra. */
  asset: { extras?: { pace?: number; hit?: number } };
  accessors: Accessor[];
  bufferViews: { byteOffset?: number; byteLength: number; byteStride?: number }[];
  nodes: { name?: string; children?: number[]; mesh?: number; translation?: number[]; rotation?: number[]; scale?: number[] }[];
  skins: { joints: number[]; inverseBindMatrices: number }[];
  meshes: { primitives: { attributes: Record<string, number>; indices: number; material: number }[] }[];
  materials: { name: string; pbrMetallicRoughness?: { baseColorTexture?: { index: number } } }[];
  textures: { source?: number; extensions?: { EXT_texture_webp?: { source: number } } }[];
  images: { bufferView: number; mimeType: string }[];
  animations: { name: string; channels: { sampler: number; target: { node: number; path: "translation" | "rotation" | "scale" } }[]; samplers: { input: number; output: number; interpolation?: string }[] }[];
}

const WIDTH = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4, MAT4: 16 } as const;
const ARRAYS = { 5120: Int8Array, 5121: Uint8Array, 5123: Uint16Array, 5125: Uint32Array, 5126: Float32Array } as const;
/** Một khung bao dùng cho chừng này khung hình và chừng này hướng quay. */
const SPAN = 8;
const TURNS = 16;
/** Nới khung bao, tính bằng mét, vì chỉ đo một phần số đỉnh và số khung. */
const SLACK = 0.09;

export function readRig(file: ArrayBuffer): Rig {
  const head = new DataView(file);
  if (head.getUint32(0, true) !== 0x46546c67) throw new Error("Không phải tệp .glb");
  const jsonLength = head.getUint32(12, true);
  const gltf = JSON.parse(new TextDecoder().decode(new Uint8Array(file, 20, jsonLength))) as Gltf;
  const start = 28 + jsonLength;
  const read = (id: number) => {
    const { bufferView, byteOffset = 0, componentType, normalized, count, type } = gltf.accessors[id]!;
    const Kind = ARRAYS[componentType as keyof typeof ARRAYS];
    const view = gltf.bufferViews[bufferView]!;
    const from = start + (view.byteOffset ?? 0) + byteOffset;
    const width = WIDTH[type];
    const step = view.byteStride ? view.byteStride / Kind.BYTES_PER_ELEMENT : width;
    let values: InstanceType<typeof Kind> | Float32Array = new Kind(file.slice(from, from + ((count - 1) * step + width) * Kind.BYTES_PER_ELEMENT));
    if (step !== width) {
      const tight = new Kind(count * width);
      for (let i = 0; i < count; i++) tight.set(values.subarray(i * step, i * step + width), i * width);
      values = tight;
    }
    // Số nguyên chuẩn hóa đổi về số thực: chia cho giá trị lớn nhất của kiểu.
    if (!normalized) return values;
    const top = Kind === Int8Array ? 127 : Kind === Uint8Array ? 255 : 65535;
    return Float32Array.from(values, (n) => n / top);
  };

  const pieces = gltf.meshes.flatMap((mesh) => mesh.primitives);
  const count = pieces.reduce((sum, p) => sum + gltf.accessors[p.attributes.POSITION!]!.count, 0);
  const [position, normal, uv] = [new Float32Array(count * 3), new Float32Array(count * 3), new Float32Array(count * 2)];
  const [joints, weights, part] = [new Uint8Array(count * 4), new Float32Array(count * 4), new Float32Array(count)];
  const index = new Uint32Array(pieces.reduce((sum, p) => sum + gltf.accessors[p.indices]!.count, 0));
  const kindOf = (material: number) => { const { name } = gltf.materials[material]!; return name.startsWith("lua") ? 2 : name.startsWith("do") ? 1 : 0; };
  let [vertex, corner] = [0, 0];
  for (const { attributes, indices, material } of pieces) {
    position.set(read(attributes.POSITION!), vertex * 3);
    normal.set(read(attributes.NORMAL!), vertex * 3);
    uv.set(read(attributes.TEXCOORD_0!), vertex * 2);
    joints.set(read(attributes.JOINTS_0!), vertex * 4);
    weights.set(read(attributes.WEIGHTS_0!), vertex * 4);
    const size = gltf.accessors[attributes.POSITION!]!.count;
    part.fill(kindOf(material), vertex, vertex + size);
    const corners = read(indices);
    for (let i = 0; i < corners.length; i++) index[corner + i] = corners[i]! + vertex;
    vertex += size;
    corner += corners.length;
  }

  const picture = (kind: number): Blob => {
    const material = gltf.materials.find((m, i) => kindOf(i) === kind && m.pbrMetallicRoughness?.baseColorTexture)!;
    const { source, extensions } = gltf.textures[material.pbrMetallicRoughness!.baseColorTexture!.index]!;
    const { bufferView, mimeType } = gltf.images[extensions?.EXT_texture_webp?.source ?? source!]!;
    const view = gltf.bufferViews[bufferView]!;
    return new Blob([new Uint8Array(file, start + (view.byteOffset ?? 0), view.byteLength)], { type: mimeType });
  };

  const { poses, poseWidth, poseHeight, clips } = bakePoses(gltf, read);
  const rig: Rig = { position, normal, uv, joints, weights, part, index, light: thin({ position, uv, part, index }), poses, poseWidth, poseHeight, clips, pace: 1, hit: gltf.asset.extras?.hit ?? null, reach: 0, images: { body: picture(0), gear: picture(1) } };
  // Đòn đánh vung nhanh nên đo dày hơn.
  for (const clip of CLIPS) measure(rig, clips[clip], clip === "danh" ? SPAN / 4 : SPAN / 2);
  rig.pace = gltf.asset.extras?.pace || paceOf(rig);
  rig.reach = CLIPS.reduce((most, clip) => clips[clip].boxes.reduce((far, edge) => Math.max(far, Math.abs(edge)), most), 0);
  return rig;
}

/** Gộp các đỉnh gần nhau, cùng mảnh da áo về một đỉnh rồi bỏ những mặt đã bẹp. */
function thin({ position, uv, part, index }: Pick<Rig, "position" | "uv" | "part" | "index">): Uint32Array {
  const kept = new Map<string, number>();
  const stand = Array.from(part, (kind, v) => {
    // Cán giáo, dây kéo mảnh quá nên gộp là gãy.
    if (kind) return v;
    const key = `${[0, 1, 2].map((c) => Math.round(position[v * 3 + c]! / 0.085))},${[0, 1].map((c) => Math.round(uv[v * 2 + c]! * 7))}`;
    const first = kept.get(key);
    if (first === undefined) kept.set(key, v);
    return first ?? v;
  });
  const out: number[] = [];
  for (let i = 0; i < index.length; i += 3) {
    const [a, b, c] = [stand[index[i]!]!, stand[index[i + 1]!]!, stand[index[i + 2]!]!];
    if (a !== b && b !== c && a !== c) out.push(a, b, c);
  }
  return new Uint32Array(out);
}

function bakePoses(gltf: Gltf, read: (id: number) => ArrayLike<number>): Pick<Rig, "poses" | "poseWidth" | "poseHeight" | "clips"> {
  const { joints, inverseBindMatrices } = gltf.skins[0]!;
  const inverse = read(inverseBindMatrices);
  const parent = new Int32Array(gltf.nodes.length).fill(-1);
  gltf.nodes.forEach(({ children }, i) => children?.forEach((c) => { parent[c] = i; }));
  // Cha phải tính xong trước con.
  const order: number[] = [];
  const visit = (i: number) => { order.push(i); gltf.nodes[i]!.children?.forEach(visit); };
  parent.forEach((p, i) => { if (p < 0) visit(i); });

  const tracks = CLIPS.map((name) => {
    const animation = gltf.animations.find((a) => a.name === name);
    if (!animation) throw new Error(`Thiếu động tác ${name}`);
    const channels = animation.channels.map(({ sampler, target }) => {
      const { input, output } = animation.samplers[sampler]!;
      return { ...target, times: read(input), values: read(output), at: 0 };
    });
    const seconds = Math.max(...channels.map(({ times }) => times[times.length - 1]!));
    return { name, channels, length: Math.round(seconds * RIG_FPS) + 1 };
  });
  const poseWidth = joints.length * 3;
  const poseHeight = tracks.reduce((sum, t) => sum + t.length, 0);
  const poses = new Float32Array(poseWidth * poseHeight * 4);
  const rest = gltf.nodes.map(({ translation = [0, 0, 0], rotation = [0, 0, 0, 1], scale = [1, 1, 1] }) => ({ translation, rotation, scale }));
  const world = gltf.nodes.map(() => new Float32Array(12));
  const clips = {} as Rig["clips"];
  let row = 0;
  for (const { name, channels, length } of tracks) {
    clips[name] = { start: row, length, boxes: new Float32Array(0) };
    const now = rest.map(({ translation, rotation, scale }) => ({ translation: [...translation], rotation: [...rotation], scale: [...scale] }));
    for (let frame = 0; frame < length; frame++, row++) {
      const time = frame / RIG_FPS;
      for (const channel of channels) sample(channel, time, now[channel.node]![channel.path]);
      for (const i of order) {
        const { translation, rotation, scale } = now[i]!;
        compose(world[i]!, translation, rotation, scale);
        if (parent[i]! >= 0) multiply(world[i]!, world[parent[i]!]!, world[i]!);
      }
      joints.forEach((node, j) => skinMatrix(poses, (row * poseWidth + j * 3) * 4, world[node]!, inverse, j * 16));
    }
  }
  return { poses, poseWidth, poseHeight, clips };
}

function sample(channel: { times: ArrayLike<number>; values: ArrayLike<number>; at: number; path: string }, time: number, out: number[]): void {
  const { times, values } = channel;
  const last = times.length - 1;
  while (channel.at < last - 1 && times[channel.at + 1]! <= time) channel.at++;
  const from = channel.at;
  const to = Math.min(last, from + 1);
  const gap = times[to]! - times[from]!;
  const k = gap > 0 ? Math.max(0, Math.min(1, (time - times[from]!) / gap)) : 0;
  const size = out.length;
  let sign = 1;
  if (size === 4) {
    let dot = 0;
    for (let c = 0; c < 4; c++) dot += values[from * 4 + c]! * values[to * 4 + c]!;
    if (dot < 0) sign = -1;
  }
  for (let c = 0; c < size; c++) out[c] = values[from * size + c]! * (1 - k) + values[to * size + c]! * k * sign;
  if (size === 4) {
    const norm = Math.hypot(out[0]!, out[1]!, out[2]!, out[3]!) || 1;
    for (let c = 0; c < 4; c++) out[c]! /= norm;
  }
}

/** Ma trận 3 hàng 4 cột, xếp theo hàng. */
function compose(m: Float32Array, [tx, ty, tz]: number[], [x, y, z, w]: number[], [sx, sy, sz]: number[]): void {
  const [qx, qy, qz, qw] = [x!, y!, z!, w!];
  m[0] = (1 - 2 * (qy * qy + qz * qz)) * sx!; m[1] = 2 * (qx * qy - qz * qw) * sy!; m[2] = 2 * (qx * qz + qy * qw) * sz!; m[3] = tx!;
  m[4] = 2 * (qx * qy + qz * qw) * sx!; m[5] = (1 - 2 * (qx * qx + qz * qz)) * sy!; m[6] = 2 * (qy * qz - qx * qw) * sz!; m[7] = ty!;
  m[8] = 2 * (qx * qz - qy * qw) * sx!; m[9] = 2 * (qy * qz + qx * qw) * sy!; m[10] = (1 - 2 * (qx * qx + qy * qy)) * sz!; m[11] = tz!;
}

const spare = new Float32Array(12);
function multiply(out: Float32Array, a: Float32Array, b: Float32Array): void {
  for (let r = 0; r < 12; r += 4) {
    for (let c = 0; c < 4; c++) spare[r + c] = a[r]! * b[c]! + a[r + 1]! * b[c + 4]! + a[r + 2]! * b[c + 8]! + (c === 3 ? a[r + 3]! : 0);
  }
  out.set(spare);
}

/** Nhân với ma trận nghịch thế nghỉ, vốn xếp theo cột trong tệp. */
function skinMatrix(out: Float32Array, at: number, world: Float32Array, inverse: ArrayLike<number>, from: number): void {
  for (let r = 0; r < 3; r++) {
    for (let c = 0; c < 4; c++) {
      let sum = c === 3 ? world[r * 4 + 3]! : 0;
      for (let k = 0; k < 3; k++) sum += world[r * 4 + k]! * inverse[from + c * 4 + k]!;
      out[at + r * 4 + c] = sum;
    }
  }
}

/** Chỗ của một đỉnh trong một khung hình. */
export function skinned({ position, joints, weights, poses, poseWidth }: Pick<Rig, "position" | "joints" | "weights" | "poses" | "poseWidth">, vertex: number, row: number): [number, number, number] {
  const out: [number, number, number] = [0, 0, 0];
  const [x, y, z] = [position[vertex * 3]!, position[vertex * 3 + 1]!, position[vertex * 3 + 2]!];
  for (let k = 0; k < 4; k++) {
    const weight = weights[vertex * 4 + k]!;
    if (!weight) continue;
    const at = (row * poseWidth + joints[vertex * 4 + k]! * 3) * 4;
    for (let r = 0; r < 3; r++) out[r]! += weight * (poses[at + r * 4]! * x + poses[at + r * 4 + 1]! * y + poses[at + r * 4 + 2]! * z + poses[at + r * 4 + 3]!);
  }
  return out;
}

/** Đo khung bao, kể cả bóng đổ, cho từng đoạn ngắn và từng hướng quay. */
function measure(rig: Rig, track: Track, step: number): void {
  const spans = Math.ceil(track.length / SPAN);
  const boxes = track.boxes = new Float32Array(spans * TURNS * 4);
  for (let i = 0; i < boxes.length; i += 4) { boxes[i] = boxes[i + 1] = Infinity; boxes[i + 2] = boxes[i + 3] = -Infinity; }
  const turns = Array.from({ length: TURNS }, (_, t) => [Math.cos((t / TURNS) * 2 * Math.PI), Math.sin((t / TURNS) * 2 * Math.PI)] as const);
  const grow = (span: number, turn: number, x: number, y: number) => {
    if (span < 0 || span >= spans) return;
    const at = (span * TURNS + turn) * 4;
    if (x < boxes[at]!) boxes[at] = x;
    if (y < boxes[at + 1]!) boxes[at + 1] = y;
    if (x > boxes[at + 2]!) boxes[at + 2] = x;
    if (y > boxes[at + 3]!) boxes[at + 3] = y;
  };
  for (let frame = 0; frame < track.length + step - 1; frame += step) {
    const shown = Math.min(frame, track.length - 1);
    // Đồ nghề có mũi nhọn thò xa nên đo từng đỉnh, thân thì đo cách quãng.
    for (let vertex = 0; vertex < rig.part.length; vertex += rig.part[vertex] ? 1 : 7) {
      const [x, y, z] = skinned(rig, vertex, track.start + shown);
      if (y < HIDDEN) continue;
      for (let turn = 0; turn < TURNS; turn++) {
        const [c, s] = turns[turn]!;
        const [tx, tz] = [x * c + z * s, z * c - x * s];
        const span = Math.floor(frame / SPAN);
        // Khung ở đúng mép thì thuộc cả đoạn trước.
        for (const k of frame % SPAN ? [span] : [span - 1, span]) {
          grow(k, turn, tx, tz * TILT_SIN - y * TILT_COS);
          grow(k, turn, tx + SHADOW[0] * y, (tz + SHADOW[1] * y) * TILT_SIN);
        }
      }
    }
  }
  // Con càng to thì phần hụt giữa hai lần đo càng dài.
  const far = boxes.reduce((most, edge) => Math.max(most, Math.abs(edge)), 0) * 0.03;
  for (let i = 0; i < boxes.length; i++) boxes[i]! += i % 4 < 2 ? -far : far;
}

/** Bàn chân đang chạm đất trôi về sau nhanh bao nhiêu thì người bước tới nhanh bấy nhiêu. */
function paceOf(rig: Rig): number {
  const { start, length } = rig.clips.di;
  const speeds: number[] = [];
  for (let frame = 0; frame + 3 < length; frame += 3) {
    let [low, foot] = [Infinity, 0];
    for (let vertex = 0; vertex < rig.part.length; vertex += 5) {
      if (rig.part[vertex]) continue;
      const y = skinned(rig, vertex, start + frame)[1];
      if (y < low) [low, foot] = [y, vertex];
    }
    speeds.push(((skinned(rig, foot, start + frame)[2] - skinned(rig, foot, start + frame + 3)[2]) * RIG_FPS) / 3);
  }
  return Math.max(0.4, speeds.sort((a, b) => a - b)[speeds.length >> 1]!);
}

/** Khung bao của một khung hình khi quay chừng này, tính bằng radian. Lấy cả hai hướng đo ở hai bên. */
export function boxOf({ boxes, length }: Track, frame: number, yaw: number): Box {
  const span = Math.floor(Math.max(0, Math.min(length - 1, frame)) / SPAN);
  const turn = (((yaw / (2 * Math.PI)) * TURNS) % TURNS + TURNS) % TURNS;
  const [a, b] = [Math.floor(turn) % TURNS, Math.ceil(turn) % TURNS].map((t) => (span * TURNS + t) * 4) as [number, number];
  return {
    left: Math.min(boxes[a]!, boxes[b]!) - SLACK, top: Math.min(boxes[a + 1]!, boxes[b + 1]!) - SLACK,
    right: Math.max(boxes[a + 2]!, boxes[b + 2]!) + SLACK, bottom: Math.max(boxes[a + 3]!, boxes[b + 3]!) + SLACK,
  };
}

/** Quay một góc trên mặt đất về góc xoay của mô hình. heading: 0 là sang phải, một phần tư vòng là về phía người xem. */
export const yawOf = (heading: number): number => Math.PI / 2 - heading;

/** Quay dần từ góc này sang góc kia theo đường ngắn nhất. */
export function turnTo(from: number, to: number, most: number): number {
  const gap = ((((to - from + Math.PI) % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI)) - Math.PI;
  return Math.abs(gap) <= most ? to : from + Math.sign(gap) * most;
}

export interface Cell { width: number; height: number }
/** Xếp các ô thành từng kệ trong một tấm vuông. Trả về null khi không đủ chỗ. */
export function shelve(cells: readonly Cell[], width: number, height: number): [x: number, y: number][] | null {
  const spots: [number, number][] = new Array<[number, number]>(cells.length);
  const order = cells.map((_, i) => i).sort((a, b) => cells[b]!.height - cells[a]!.height);
  let [x, y, shelf] = [0, 0, 0];
  for (const i of order) {
    const cell = cells[i]!;
    if (x + cell.width > width) [x, y, shelf] = [0, y + shelf, 0];
    shelf ||= cell.height;
    if (cell.width > width || y + cell.height > height) return null;
    spots[i] = [x, y];
    x += cell.width;
  }
  return spots;
}
