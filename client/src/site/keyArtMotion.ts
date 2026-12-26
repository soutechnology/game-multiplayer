import { NOISE, animate, cover, createPainter, loadImage } from "./gl.ts";

/** Các điểm mốc trên từng tranh, tính theo phần của chiều ngang và chiều dọc. body: tâm ngực của từng tướng và bán kính nhịp thở. */
interface Marks { clash: [number, number]; pearl: [number, number]; body: [number, number, number][] }
const MARKS: Record<string, Marks> = {
  bia_chinh: { clash: [0.499, 0.108], pearl: [0.5, 0.4], body: [[0.392, 0.24, 0.11], [0.608, 0.23, 0.12], [0.165, 0.56, 0.16], [0.86, 0.58, 0.16]] },
  bia_ngang: { clash: [0.5, 0.113], pearl: [0.5, 0.39], body: [[0.417, 0.22, 0.11], [0.594, 0.21, 0.12], [0.118, 0.56, 0.15], [0.883, 0.59, 0.15]] },
  bia_doc: { clash: [0.506, 0.186], pearl: [0.508, 0.385], body: [[0.28, 0.26, 0.07], [0.765, 0.27, 0.08], [-1, -1, 0.1], [-1, -1, 0.1]] },
};

/**
 * Cho tranh bìa sống dậy bằng cách kéo lệch từng điểm ảnh theo lớp `_dong` (vẽ bằng art/khoi/trang_dau/lop_dong.py):
 * đỏ là cờ, lam là tóc và áo choàng, lục là trời. Thêm nhịp thở, ngọc sáng, tia lửa, sương và tàn lửa. Một lượt vẽ, hai ảnh, nên nhẹ.
 */
const FRAGMENT = `
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
varying vec2 s; uniform sampler2D art, move; uniform vec2 seen, from, clash, pearl; uniform float t, wide, hit; uniform vec3 body[4];
${NOISE}
float ember(vec2 p, float cells, float speed, float seed) {
  p = vec2(p.x + sin(p.y * 7. + t * .6 + seed) * .025 - t * .012, p.y + t * speed) * cells; vec2 i = floor(p); float r = bam(i + seed);
  vec2 c = vec2(.25 + .5 * bam(i + seed + 3.1), .25 + .5 * bam(i + seed + 7.7));
  return step(.8, r) * smoothstep(.07, .0, length(fract(p) - c)) * (.55 + .45 * sin(t * (3. + r * 5.) + r * 40.));
}
void main() {
  vec2 u = vec2(s.x, 1. - s.y) * seen + from, d = vec2(0.), q = vec2(u.x * wide, u.y);
  vec3 m = texture2D(move, u).rgb;
  float a = q.x * 21. + q.y * 7. - t * 3.6, b = q.x * 26. - q.y * 9. + t * 4.2;
  float gust = .75 + .25 * sin(t * .7 + q.x * 2.);
  d += m.r * gust * vec2(.005 * cos(a * .8), .0125 * sin(a) + .004 * sin(a * 2.1 + 1.));
  d += m.b * gust * vec2(.004 * cos(b * .7), .0095 * sin(b) + .003 * sin(b * 1.9 + 2.));
  for (int i = 0; i < 4; i++) { vec2 o = q - vec2(body[i].x * wide, body[i].y); float g = exp(-dot(o, o) / (body[i].z * body[i].z)); d -= o * g * .016 * sin(t * 1.7 + float(i) * 1.6) + vec2(0., g * .0011 * sin(t * 1.7 + float(i) * 1.6)); }
  d.x /= wide;
  vec3 c = texture2D(art, u + d).rgb;
  if (m.g > .02) {
    float f = fract(t * .07), h = fract(f + .5); vec2 w = vec2(.03 / wide, .003) * m.g;
    c = mix(c, mix(texture2D(art, u + d - w * (f - .5)).rgb, texture2D(art, u + d - w * (h - .5)).rgb, abs(f * 2. - 1.)), m.g);
  }
  c *= 1. + m.r * .26 * cos(a) + m.b * .12 * cos(b);
  vec2 o = q - vec2(pearl.x * wide, pearl.y); float l = length(o), beat = .5 + .5 * sin(t * 1.9);
  c += vec3(.1, .55, .62) * (exp(-l * l * 900.) * (.12 + .3 * beat) + exp(-l * 13.) * .16 * beat);
  o = q - vec2(clash.x * wide, clash.y); l = length(o);
  float ray = pow(abs(cos(atan(o.y, o.x) * 3. + t * .25)), 24.) + .6 * pow(abs(cos(atan(o.y, o.x) * 4. - t * .4 + 1.)), 30.);
  c += vec3(1., .74, .36) * (exp(-l * 26.) * (.16 + .1 * sin(t * 9.) * sin(t * 5.3) + hit * .9) + ray * exp(-l * 15.) * (.12 + hit * .8) + exp(-l * 5.) * hit * .2);
  if (l < .34) for (int i = 0; i < 16; i++) {
    float n = float(i), k = 3.4, age = mod(t, k), turn = floor(t / k), v = bam(vec2(n, turn)), z = bam(vec2(turn + 9., n));
    vec2 e = vec2(cos(n * .393 + v), sin(n * .393 + v) * .8 - .25) * (.08 + .22 * z) * (1. - exp(-age * 3.2)) + vec2(0., age * age * .11);
    c = mix(c, vec3(1., .8, .36), smoothstep(.0036, .001, length(o - e)) * clamp(1.5 - age * (1.1 + v), 0., 1.));
  }
  float low = smoothstep(.62, .84, q.y) * (1. - smoothstep(.93, 1.02, q.y));
  float mist = on(vec2(q.x * 3. - t * .11, q.y * 7. + t * .05)) * .65 + on(vec2(q.x * 7. + t * .13, q.y * 13. + t * .12)) * .35;
  c = mix(c, vec3(.62, .47, .44), low * smoothstep(.42, .9, mist) * .42);
  float gold = smoothstep(.45, .9, c.r) * smoothstep(.86, .93, q.y); c *= 1. + gold * .45 * (on(vec2(q.x * 60., q.y * 90. + t * 2.)) - .4);
  c += vec3(1., .5, .14) * (ember(q, 9., .05, 1.) + .7 * ember(q, 15., .034, 5.)) * smoothstep(.0, .3, q.y);
  gl_FragColor = vec4(c, 1.);
}`;

const HIT_EVERY = 3.4;

/** Vẽ đè lên thẻ img đang hiện. Máy không có chip đồ hoạ hoặc không có WebGL thì giữ tranh tĩnh. Trả về hàm dừng. */
export function startMotion(canvas: HTMLCanvasElement, image: HTMLImageElement): () => void {
  const painter = createPainter(canvas, FRAGMENT);
  if (!painter) return () => undefined;
  const { gl, at, texture } = painter;
  const slot = { seen: at("seen"), from: at("from"), t: at("t"), hit: at("hit") };
  const began = performance.now();
  // Điện thoại chỉ cần 30 hình mỗi giây, đỡ nóng máy và đỡ pin.
  const gap = matchMedia("(pointer: coarse)").matches ? 30 : 0;
  let last = 0;
  let ready = false;
  let gone = false;
  let shown = "";
  const frame = () => {
    if (!ready || !canvas.width) return;
    const [x, y] = cover(canvas.width, canvas.height, image.naturalWidth / image.naturalHeight);
    const [, down] = getComputedStyle(image).objectPosition.split(" ").map((n) => parseFloat(n) / 100);
    gl.uniform2f(slot.seen, x, y);
    gl.uniform2f(slot.from, (1 - x) / 2, (1 - y) * (down ?? 0.5));
  };
  const load = async () => {
    const src = image.currentSrc;
    const name = /(bia_\w+)\.webp/.exec(src)?.[1];
    const marks = name && MARKS[name];
    if (!marks || src === shown) return;
    shown = src;
    canvas.classList.remove("on");
    const [art, move] = await Promise.all([loadImage(src), loadImage(`/web/${name}_dong.webp`)]);
    if (gone || src !== shown) return;
    texture(0, art);
    texture(1, move);
    gl.uniform1i(at("art"), 0);
    gl.uniform1i(at("move"), 1);
    gl.uniform1f(at("wide"), art.naturalWidth / art.naturalHeight);
    gl.uniform2f(at("clash"), ...marks.clash);
    gl.uniform2f(at("pearl"), ...marks.pearl);
    gl.uniform3fv(at("body"), marks.body.flat());
    ready = true;
    frame();
    canvas.classList.add("on");
  };
  const reload = () => void load().catch(() => canvas.classList.remove("on"));
  image.addEventListener("load", reload);
  if (image.complete) reload();
  const stop = animate(canvas, () => {
    const now = performance.now();
    if (!ready || now - last < gap) return;
    last = now;
    const t = (now - began) / 1000;
    gl.uniform1f(slot.t, t);
    gl.uniform1f(slot.hit, Math.exp(-(t % HIT_EVERY) * 5));
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }, (width, height) => {
    const scale = Math.min(devicePixelRatio, 2, Math.sqrt((gap ? 1.1e6 : 2.6e6) / (width * height)));
    canvas.width = Math.round(width * scale);
    canvas.height = Math.round(height * scale);
    gl.viewport(0, 0, canvas.width, canvas.height);
    frame();
  });
  return () => { gone = true; image.removeEventListener("load", reload); stop(); };
}
