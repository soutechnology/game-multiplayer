import { BufferImageSource, Mesh, MeshGeometry, Shader, UniformGroup, type Texture } from "pixi.js";
import { CHUNK, Tile } from "@game/shared";

/** Bản đồ nhìn nghiêng: một ô rộng 32 px, cao 20 px. */
export const TILE_W = 32;
export const TILE_H = 20;

const BORDER = 2;
const DATA = CHUNK + BORDER * 2;
const CLOUD_BLUR = 3;
const UNKNOWN = 255;

/** Thứ tự khớp với mã ô trong Tile, trừ núi dùng nền đá tô sẫm trong shader. */
export const GROUND_TEXTURES = [
  "nen_dem_nuoc", "nen_dem_ben", "nen_dem_co", "nen_dem_rung", "nen_dem_da", "nen_dem_cat", "nen_dem_bien_vien", "nen_dem_ron_nuoc", "nen_dem_day_can",
] as const;
/** Mặt sóng: hai kênh đầu là độ nghiêng, kênh ba là độ cao. */
export const WAVE_TEXTURE = "song_dem";
/** Nền đất 1024 điểm phủ 512 điểm bản đồ, nên mỗi điểm bản đồ có hai điểm hình. */
export const GROUND_DETAIL = 2;

const vertex = `#version 300 es
in vec2 aPosition;
in vec2 aUV;
out vec2 vTile;
uniform mat3 uProjectionMatrix;
uniform mat3 uWorldTransformMatrix;
uniform mat3 uTransformMatrix;
void main() {
  gl_Position = vec4((uProjectionMatrix * uWorldTransformMatrix * uTransformMatrix * vec3(aPosition, 1.0)).xy, 0.0, 1.0);
  vTile = aUV * ${CHUNK}.0;
}`;

const fragment = `#version 300 es
precision highp float;
in vec2 vTile;
out vec4 finalColor;
uniform sampler2D uData;
${GROUND_TEXTURES.map((_, i) => `uniform sampler2D uGround${i};`).join("\n")}
uniform sampler2D uWave;
uniform float uTime;
uniform float uLod;
uniform vec2 uOrigin;

// Băm bằng số nguyên: băm số thực cho tọa độ nguyên lộ vệt kẻ ô trên mảng mây rộng.
vec2 hash2(vec2 p) {
  uvec2 v = uvec2(ivec2(p)) * uvec2(1597334677u, 3812015801u);
  uint n = (v.x ^ v.y) * 1597334677u;
  n ^= n >> 15;
  n *= 2246822519u;
  n ^= n >> 13;
  return vec2(n & 65535u, n >> 16) / 65535.0;
}
float hash(vec2 p) { return hash2(p).x; }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
}
// Từng cụm mây tròn chồng lên nhau, cụm phía dưới che cụm phía trên. Trả về độ sáng và độ dày.
vec2 puffs(vec2 p) {
  vec2 base = floor(p);
  vec2 result = vec2(0.0);
  for (int j = -1; j <= 1; j++) {
    for (int i = -1; i <= 1; i++) {
      vec2 cell = base + vec2(i, j);
      vec2 r = hash2(cell);
      vec2 center = cell + 0.2 + r * 0.6;
      float radius = 0.62 + 0.33 * fract(r.x * 7.0 + r.y * 3.0);
      vec2 d = (p - center) / radius;
      float inside = 1.0 - dot(d, d);
      if (inside <= 0.0) continue;
      float light = 0.5 - d.x * 0.2 - d.y * 0.36;
      // Duyệt từ hàng trên xuống nên cụm sau luôn đứng trước cụm đã vẽ.
      result = mix(result, vec2(light, sqrt(inside)), smoothstep(0.0, 0.5, inside));
    }
  }
  return result;
}
vec3 ground(int type, vec2 uv) {
  if (type == 0) return textureLod(uGround0, uv, uLod).rgb;
  if (type == 1) return textureLod(uGround1, uv, uLod).rgb;
  if (type == 2) return textureLod(uGround2, uv, uLod).rgb;
  if (type == 3) return textureLod(uGround3, uv, uLod).rgb;
  if (type == 5) return textureLod(uGround5, uv, uLod).rgb;
  if (type == 6) return textureLod(uGround6, uv, uLod).rgb;
  if (type == 7) return textureLod(uGround7, uv, uLod).rgb;
  if (type == 8) return textureLod(uGround8, uv, uLod).rgb;
  // Núi chặn đường: đá sẫm hẳn, để không ai nhìn nhầm thành bãi đá đi được.
  if (type == ${Tile.Mountain}) return textureLod(uGround4, uv, uLod).rgb * vec3(0.50, 0.44, 0.46);
  if (type == 10) {
    // Cầu ván: từng thanh gỗ với khe hở tối ở giữa.
    float plank = uv.x * 512.0 / 11.0;
    float gap = smoothstep(0.0, 0.14, fract(plank)) * smoothstep(1.0, 0.86, fract(plank));
    return vec3(0.30, 0.27, 0.27) * (0.82 + 0.3 * hash(vec2(floor(plank), 3.0))) * mix(0.5, 1.0, gap);
  }
  return textureLod(uGround4, uv, uLod).rgb;
}
// Độ nghiêng mặt nước: hai lớp sóng cỡ khác nhau trôi chéo nhau nên không lộ chỗ lặp.
vec3 waves(vec2 uv) {
  float lod = uLod;
  vec3 a = textureLod(uWave, uv * 1.7 + vec2(uTime * 0.011, uTime * 0.017), lod).rgb;
  vec3 b = textureLod(uWave, uv.yx * 2.9 + vec2(-uTime * 0.019, uTime * 0.013), lod).rgb;
  return a + b - 1.0;
}
void main() {
  vec2 world = uOrigin + vTile;
  // Uốn ranh giới giữa các loại đất để không lộ hình ô vuông.
  vec2 warp = vec2(noise(world * 0.9), noise(world * 0.9 + 40.0)) - 0.5;
  vec2 q = vTile + warp * 1.3 - 0.5;
  vec2 cell = floor(q), f = fract(q);
  vec2 w = smoothstep(0.18, 0.82, f);

  vec2 s = vTile - 0.5, si = floor(s), sf = fract(s);
  float known = 0.0;
  vec3 color = vec3(0.0);
  float total = 0.0;
  float water = 0.0;
  float green = 0.0;
  vec2 uv = world * vec2(${TILE_W}.0, ${TILE_H}.0) / 512.0;
  for (int i = 0; i < 4; i++) {
    vec2 o = vec2(i & 1, i >> 1);
    vec4 near = texelFetch(uData, ivec2(si + o) + ${BORDER}, 0);
    known += near.g * mix(1.0 - sf.x, sf.x, o.x) * mix(1.0 - sf.y, sf.y, o.y);
    int type = int(texelFetch(uData, ivec2(cell + o) + ${BORDER}, 0).r * 255.0 + 0.5);
    float weight = mix(1.0 - w.x, w.x, o.x) * mix(1.0 - w.y, w.y, o.y);
    if (type == ${UNKNOWN} || weight < 0.004) continue;
    color += ground(type, uv) * weight;
    total += weight;
    if (type == 0) water += weight;
    if (type == ${Tile.Grass} || type == ${Tile.Forest}) green += weight;
  }
  color = total > 0.0 ? color / total : vec3(0.0);
  green = total > 0.0 ? green / total : 0.0;
  // Trăng sáng nên màu đất vẫn rõ, cùng tông với nền trong trại.
  color = max(vec3(0.0), mix(vec3(dot(color, vec3(0.3, 0.59, 0.11))), color, 1.08)) * 1.06;
  // Cỏ và rừng là nền của năm vùng nhà: hơi trầm để trại và lửa nổi lên.
  color = mix(color, color * vec3(0.94, 1.0, 0.98), green);
  // Vệt sóng sáng sát bờ.
  float shore = total > 0.0 ? water / total : 0.0;
  // Bọt vỗ bờ gồm một viền sát mép và một vệt chạy ra chạy vào, mép răng cưa nhờ nhiễu.
  float rag = noise(world * 2.6 + uTime * 0.25) * 0.16;
  float reach = 0.52 + 0.13 * sin(uTime * 1.1 + world.x * 0.35 + world.y * 0.5);
  vec3 foam = vec3(0.24, 0.34, 0.40);
  color += foam * smoothstep(0.30, 0.42, shore + rag) * smoothstep(0.60, 0.46, shore + rag);
  color += foam * 0.6 * smoothstep(reach - 0.05, reach, shore + rag) * smoothstep(reach + 0.09, reach, shore + rag) * step(0.3, shore);
  if (shore > 0.4) {
    // Biển đêm: sườn sóng quay về trăng thì sáng, sườn kia tối, đỉnh sóng lóe ánh bạc.
    float open = smoothstep(0.45, 0.95, shore);
    vec3 wave = waves(uv);
    float facing = dot(wave.xy, vec2(-0.62, 0.78));
    float silver = noise(world * 0.075 + vec2(uTime * 0.03, 0.0));
    float swell = clamp(facing * 0.55 + wave.z * 0.2, -0.32, 0.5);
    color *= 1.0 + open * swell;
    // Vệt trăng chỉ lóe ở đỉnh sóng, gom thành từng dải chứ không trắng cả mặt biển.
    float crest = smoothstep(0.34, 0.78, facing + wave.z * 0.25);
    color += vec3(0.40, 0.52, 0.62) * open * crest * (0.10 + 0.55 * smoothstep(0.50, 0.80, silver));
  }
  // Mảng sáng tối lớn để nền đỡ lặp, và bóng mây trôi chậm qua trăng.
  float shade = noise(world * 0.052 + vec2(uTime * 0.021, uTime * 0.009)) * 0.66 + noise(world * 0.13 + vec2(uTime * 0.04, 0.0)) * 0.34;
  color *= 1.0 - 0.22 * smoothstep(0.50, 0.70, shade);
  color *= 0.90 + 0.20 * noise(world * 0.09 + 71.0);
  // Sương là là mặt đất, từng dải dài trôi ngang, dày hơn trên mặt nước.
  float mist = noise(world * vec2(0.06, 0.15) + vec2(uTime * 0.045, 0.0)) * 0.65 + noise(world * vec2(0.17, 0.38) + vec2(uTime * 0.08, uTime * 0.01)) * 0.35;
  color = mix(color, vec3(0.30, 0.42, 0.55), smoothstep(0.54, 0.86, mist) * (0.26 + 0.12 * shore));

  if (known < 0.999) {
    vec2 drift = vec2(uTime * 0.01, 0.0);
    vec2 big = puffs(world * vec2(0.115, 0.1) + drift);
    vec2 small = puffs(world * vec2(0.27, 0.235) + drift * 1.7 + 13.0);
    float cloud = 1.0 - smoothstep(0.52, 0.64, known - (big.y * 0.5 + small.y * 0.5 - 0.5) * 0.4);
    // Chỗ chưa có đất để vẽ thì luôn là mây.
    cloud = max(cloud, 1.0 - smoothstep(0.35, 0.6, total));
    float lit = big.x * 0.62 + small.x * 0.16 + noise(world * 0.03 + drift * 0.3) * 0.34 - 0.05;
    vec3 grey = mix(vec3(0.050, 0.075, 0.150), vec3(0.33, 0.42, 0.58), smoothstep(0.12, 0.90, lit));
    // Mây đổ bóng xuống phần đất sát mép.
    color *= 1.0 - 0.42 * smoothstep(0.98, 0.5, known);
    color = mix(color, grey, cloud);
  }
  finalColor = vec4(color, 1.0);
}`;

export type TileAt = (x: number, y: number) => number | undefined;

/** Phần đất và mây của một mảnh 40 × 40 ô. */
export class GroundChunk {
  readonly mesh: Mesh<MeshGeometry, Shader>;
  private readonly bytes = new Uint8Array(DATA * DATA * 4);
  private readonly source = new BufferImageSource({
    resource: this.bytes, width: DATA, height: DATA, format: "rgba8unorm", scaleMode: "nearest", alphaMode: "no-premultiply-alpha",
  });
  private readonly x: number;
  private readonly y: number;

  constructor(cx: number, cy: number, geometry: MeshGeometry, textures: readonly Texture[], wave: Texture, shared: UniformGroup) {
    this.x = cx * CHUNK;
    this.y = cy * CHUNK;
    const resources: Record<string, unknown> = {
      uData: this.source,
      uWave: wave.source,
      shared,
      chunk: { uOrigin: { value: new Float32Array([this.x, this.y]), type: "vec2<f32>" } },
    };
    textures.forEach((texture, i) => { resources[`uGround${i}`] = texture.source; });
    this.mesh = new Mesh({ geometry, shader: Shader.from({ gl: { vertex, fragment }, resources }) });
    this.mesh.position.set(this.x * TILE_W, this.y * TILE_H);
  }

  refresh(tileAt: TileAt): void {
    const pad = BORDER + CLOUD_BLUR;
    const size = CHUNK + pad * 2;
    // Tổng dồn hai chiều, để làm mờ mép mây mà không phải đếm lại từng ô.
    const sums = new Uint32Array((size + 1) * (size + 1));
    for (let j = 0; j < size; j++) {
      for (let i = 0; i < size; i++) {
        const tile = tileAt(this.x + i - pad, this.y + j - pad);
        sums[(j + 1) * (size + 1) + i + 1] =
          (tile === undefined ? 0 : 1) + sums[j * (size + 1) + i + 1]! + sums[(j + 1) * (size + 1) + i]! - sums[j * (size + 1) + i]!;
        const di = i - CLOUD_BLUR;
        const dj = j - CLOUD_BLUR;
        if (di < 0 || dj < 0 || di >= DATA || dj >= DATA) continue;
        this.bytes[(dj * DATA + di) * 4] = tile ?? UNKNOWN;
      }
    }
    const window = CLOUD_BLUR * 2 + 1;
    for (let j = 0; j < DATA; j++) {
      for (let i = 0; i < DATA; i++) {
        const known = sums[(j + window) * (size + 1) + i + window]! - sums[j * (size + 1) + i + window]!
          - sums[(j + window) * (size + 1) + i]! + sums[j * (size + 1) + i]!;
        this.bytes[(j * DATA + i) * 4 + 1] = Math.round((known / (window * window)) * 255);
        this.bytes[(j * DATA + i) * 4 + 3] = 255;
      }
    }
    this.source.update();
  }

  destroy(): void {
    this.mesh.shader?.destroy();
    this.mesh.destroy();
    this.source.destroy();
  }
}

export function createChunkGeometry(): MeshGeometry {
  const w = CHUNK * TILE_W;
  const h = CHUNK * TILE_H;
  return new MeshGeometry({
    positions: new Float32Array([0, 0, w, 0, w, h, 0, h]),
    uvs: new Float32Array([0, 0, 1, 0, 1, 1, 0, 1]),
    indices: new Uint32Array([0, 1, 2, 0, 2, 3]),
  });
}
