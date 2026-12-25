import { BufferImageSource, Mesh, MeshGeometry, Shader, type Texture } from "pixi.js";

/** Một ô trong trại thấp hơn bề rộng, đúng góc nhìn 38 độ của các hình đã chụp. */
export const CAMP_FLAT = 0.63;
/** Mỗi ô có chừng này điểm trong tấm trộn đất. */
const GRAIN = 6;
/** Tấm trộn phủ thêm chừng này ô rừng quanh trại, ngoài nữa thì lặp lại mép. */
const EDGE = 8;

const vertex = `#version 300 es
in vec2 aPosition;
out vec2 vScreen;
uniform mat3 uProjectionMatrix;
uniform mat3 uWorldTransformMatrix;
uniform mat3 uTransformMatrix;
void main() {
  gl_Position = vec4((uProjectionMatrix * uWorldTransformMatrix * uTransformMatrix * vec3(aPosition, 1.0)).xy, 0.0, 1.0);
  vScreen = aPosition;
}`;

const fragment = `#version 300 es
precision highp float;
in vec2 vScreen;
out vec4 finalColor;
uniform sampler2D uGrass;
uniform sampler2D uForest;
uniform sampler2D uDirt;
uniform sampler2D uMix;
uniform vec3 uCamera;
uniform float uPlot;
uniform float uTime;

float hash(vec2 p) { p = fract(p * vec2(123.34, 345.45)); p += dot(p, p + 34.345); return fract(p.x * p.y); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
}
float cloud(vec2 p) { return noise(p) * 0.55 + noise(p * 2.1 + 7.0) * 0.3 + noise(p * 4.3 + 19.0) * 0.15; }
// Đêm trăng: bớt màu, ngả lam, chỗ sáng vẫn giữ được màu riêng của từng loại đất.
vec3 night(vec3 c) {
  float l = dot(c, vec3(0.3, 0.59, 0.11));
  return mix(vec3(l), c, 0.86) * vec3(0.40, 0.52, 0.60) + vec3(0.004, 0.014, 0.045);
}
void main() {
  vec2 tile = (vScreen - uCamera.xy) / uCamera.z / vec2(1.0, ${CAMP_FLAT});
  vec2 uv = tile / 11.0 * vec2(1.0, ${CAMP_FLAT});
  // Lấy mẫu hai cỡ rồi trộn, để nền rộng không lộ hoa văn lặp.
  float patchy = smoothstep(0.3, 0.7, noise(tile * 0.23 + 3.0));
  vec3 grass = mix(texture(uGrass, uv).rgb, texture(uGrass, uv.yx * 0.73 + 0.37).rgb, patchy);
  vec3 forest = mix(texture(uForest, uv).rgb, texture(uForest, uv.yx * 0.73 + 0.37).rgb, patchy);
  vec3 dirt = mix(texture(uDirt, uv).rgb, texture(uDirt, uv.yx * 0.81 + 0.21).rgb, patchy);
  vec2 wobble = vec2(noise(tile * 1.7), noise(tile * 1.7 + 50.0)) - 0.5 + (vec2(noise(tile * 5.0), noise(tile * 5.0 + 50.0)) - 0.5) * 0.4;
  vec4 m = texture(uMix, (tile + wobble * 0.55 + ${EDGE}.0) / (uPlot + ${EDGE * 2}.0));
  vec3 color = grass * mix(vec3(0.94, 0.97, 0.9), vec3(1.07, 1.05, 0.98), noise(tile * 0.4));
  color = mix(color, forest, smoothstep(0.3, 0.75, m.g));
  // Mép đường mòn sẫm và ẩm hơn lòng đường, nhìn như bị giẫm lún xuống.
  float grit = dot(dirt, vec3(0.33)) - 0.5;
  float trod = smoothstep(0.36, 0.62, m.r + grit * 0.25);
  color *= 1.0 - 0.2 * smoothstep(0.18, 0.42, m.r) * (1.0 - trod);
  color = mix(color, dirt, trod);
  color *= 1.0 - 0.34 * m.b;
  float shade = smoothstep(0.52, 0.72, cloud(tile * 0.1 + vec2(uTime * 0.022, uTime * 0.009)));
  color *= mix(vec3(1.0), vec3(0.78, 0.83, 0.93), shade * 0.75);
  // Sương mỏng trôi sát đất, dày hơn ở rìa rừng.
  float mist = smoothstep(0.45, 0.85, cloud(tile * vec2(0.13, 0.22) + vec2(uTime * 0.05, 0.0)));
  color = mix(night(color), vec3(0.16, 0.25, 0.36), mist * (0.10 + 0.22 * m.g));
  finalColor = vec4(color, 1.0);
}`;

export interface Footprint { x: number; y: number; size: number }

/** Nền trại: cỏ, đường mòn quanh nhà và rừng bao ngoài, trộn bằng một tấm hình nhỏ vẽ lại mỗi khi nhà đổi chỗ. */
export class CampGround {
  readonly mesh: Mesh<MeshGeometry, Shader>;
  private readonly geometry: MeshGeometry;
  private source = new BufferImageSource({ resource: new Uint8Array(4), width: 1, height: 1, format: "rgba8unorm" });

  constructor(grass: Texture, forest: Texture, dirt: Texture) {
    this.geometry = new MeshGeometry({ positions: new Float32Array([0, 0, 1, 0, 1, 1, 0, 1]), uvs: new Float32Array(8), indices: new Uint32Array([0, 1, 2, 0, 2, 3]) });
    this.mesh = new Mesh({
      geometry: this.geometry,
      shader: Shader.from({
        gl: { vertex, fragment },
        resources: {
          uGrass: grass.source, uForest: forest.source, uDirt: dirt.source, uMix: this.source,
          camp: { uCamera: { value: new Float32Array([0, 0, 1]), type: "vec3<f32>" }, uPlot: { value: 20, type: "f32" }, uTime: { value: 0, type: "f32" } },
        },
      }),
    });
  }

  resize(width: number, height: number): void {
    this.geometry.positions = new Float32Array([0, 0, width, 0, width, height, 0, height]);
  }

  look(x: number, y: number, tile: number, seconds: number): void {
    const { uniforms } = this.mesh.shader!.resources.camp;
    uniforms.uCamera.set([x, y, tile]);
    uniforms.uTime = seconds;
  }

  /** paths: các đoạn đường mòn, nối cửa từng nhà với lều chính. */
  paint(plot: number, houses: readonly Footprint[], paths: readonly (readonly [number, number, number, number])[]): void {
    const side = (plot + EDGE * 2) * GRAIN;
    const bytes = new Uint8Array(side * side * 4);
    for (let j = 0; j < side; j++) {
      for (let i = 0; i < side; i++) {
        const [x, y] = [(i + 0.5) / GRAIN - EDGE, (j + 0.5) / GRAIN - EDGE];
        let near = 99;
        let under = 0;
        for (const h of houses) {
          const half = h.size / 2;
          const away = Math.hypot(Math.max(0, Math.abs(x - h.x - half) - half * 0.62), Math.max(0, Math.abs(y - h.y - half) - half * 0.62));
          near = Math.min(near, away - 0.42);
          under = Math.max(under, 1 - away / 1.1);
        }
        for (const [ax, ay, bx, by] of paths) {
          const [dx, dy] = [bx - ax, by - ay];
          const k = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / Math.max(0.01, dx * dx + dy * dy)));
          near = Math.min(near, Math.hypot(x - ax - dx * k, y - ay - dy * k) - 0.2);
        }
        // Góc trại bo tròn để rừng không viền thành hình vuông.
        const r = 3.5;
        const out = Math.hypot(Math.max(0, r - x, x - plot + r), Math.max(0, r - y, y - plot + r)) - r;
        const at = (j * side + i) * 4;
        bytes[at] = 255 * Math.max(0, Math.min(1, 0.5 - near * 0.75));
        bytes[at + 1] = 255 * Math.max(0, Math.min(1, 0.5 + (out - 0.9) * 0.35));
        bytes[at + 2] = 255 * Math.max(0, Math.min(0.5, under * 0.45));
        bytes[at + 3] = 255;
      }
    }
    const old = this.source;
    this.source = new BufferImageSource({ resource: bytes, width: side, height: side, format: "rgba8unorm", scaleMode: "linear", addressMode: "clamp-to-edge", alphaMode: "no-premultiply-alpha" });
    this.mesh.shader!.resources.uMix = this.source;
    this.mesh.shader!.resources.camp.uniforms.uPlot = plot;
    old.destroy();
  }

  destroy(): void {
    this.mesh.shader?.destroy();
    this.mesh.destroy();
    this.geometry.destroy();
    this.source.destroy();
  }
}
