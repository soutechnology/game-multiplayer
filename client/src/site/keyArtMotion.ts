import cast from "./bia.json";
import { NOISE } from "./gl.ts";
import { stir } from "./stir.ts";

/** Tâm Ngọc Triều trên từng khổ tranh. Chỗ đặt các tướng và chỗ hai vũ khí chạm nhau do art/khoi/trang_dau/phim_bia.py ghi vào bia.json. */
const PEARL: Record<string, [number, number]> = { bia_chinh: [0.5, 0.4], bia_ngang: [0.5, 0.39], bia_doc: [0.508, 0.385] };
const place: Record<string, number[][]> = cast.place, clash: Record<string, number[]> = cast.clash;
/** Vòng phim dài bao nhiêu giây, giây hai vũ khí đập vào nhau, và sau đó bao lâu thì hai người lại rút vũ khí về lấy đà. */
const LOOP = 5, HIT = 2.05, PART = 3.6;

/**
 * Cho tranh bìa sống dậy: cờ (đỏ) và mây (lục) bị kéo lệch từng điểm ảnh theo lớp `_dong` (art/khoi/trang_dau/lop_dong_bia.py),
 * các tướng 3D lấy từ phim `bia_tuong` và được dựng lên cảnh trống. Thêm ngọc sáng, tia lửa, sương và tàn lửa.
 */
const CAST = cast.slot.length;
const FRAGMENT = `
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
varying vec2 s; uniform sampler2D art, move, film; uniform vec2 seen, from, clash, pearl; uniform float t, wide, age, turn; uniform vec4 place[${CAST}]; uniform vec3 slot[${CAST}];
${NOISE}
float ember(vec2 p, float cells, float speed, float seed) {
  p = vec2(p.x + sin(p.y * 7. + t * .6 + seed) * .025 - t * .012, p.y + t * speed) * cells; vec2 i = floor(p); float r = bam(i + seed);
  vec2 c = vec2(.25 + .5 * bam(i + seed + 3.1), .25 + .5 * bam(i + seed + 7.7));
  return step(.8, r) * smoothstep(.07, .0, length(fract(p) - c)) * (.55 + .45 * sin(t * (3. + r * 5.) + r * 40.));
}
// p: chỗ trong ô của một tướng. Dưới phần màu là hai lớp nhỏ: bên trái là vùng có người (0), bên phải là bóng (1).
float layer(vec3 one, vec2 p, float side) { return texture2D(film, vec2(one.x + (clamp(p.x, .005, .995) + side) * .5 * one.y, 2. / 3. + clamp(p.y, .005, .995) * .5 * one.z)).r; }
void main() {
  vec2 u = vec2(s.x, 1. - s.y) * seen + from; float hit = exp(-age * 5.), touch = 1. - smoothstep(${PART}, ${PART} + .2, age);
  u += exp(-age * 7.) * vec2(.0012 * sin(age * 71.), .0024 * cos(age * 83.));
  vec2 d = vec2(0.), q = vec2(u.x * wide, u.y);
  vec3 m = texture2D(move, u).rgb;
  float a = q.x * 21. + q.y * 7. - t * 3.6;
  float gust = .75 + .25 * sin(t * .7 + q.x * 2.);
  d += m.r * gust * vec2(.005 * cos(a * .8), .0125 * sin(a) + .004 * sin(a * 2.1 + 1.));
  d.x /= wide;
  vec3 c = texture2D(art, u + d).rgb;
  if (m.g > .02) {
    float f = fract(t * .07), h = fract(f + .5); vec2 w = vec2(.03 / wide, .003) * m.g;
    c = mix(c, mix(texture2D(art, u + d - w * (f - .5)).rgb, texture2D(art, u + d - w * (h - .5)).rgb, abs(f * 2. - 1.)), m.g);
  }
  c *= 1. + m.r * .26 * cos(a);
  vec2 o = q - vec2(pearl.x * wide, pearl.y); float l = length(o), beat = .5 + .5 * sin(t * 1.9);
  c += vec3(.1, .55, .62) * (exp(-l * l * 900.) * (.12 + .3 * beat) + exp(-l * 13.) * .16 * beat);
  vec4 man = vec4(0.);
  for (int i = 0; i < ${CAST}; i++) {
    vec2 p = (u - place[i].xy) / place[i].zw;
    if (p.x <= 0. || p.x >= 1. || p.y <= 0. || p.y >= 1.) continue;
    c *= 1. - layer(slot[i], p, 1.) * (1. - man.a); float here = layer(slot[i], p, 0.);
    here = smoothstep(.06, .94, here); man = mix(man, vec4(texture2D(film, vec2(slot[i].x + p.x * slot[i].y, p.y * slot[i].z)).rgb, 1.), here);
  }
  c = c * (1. - man.a) + man.rgb;
  o = q - vec2(clash.x * wide, clash.y); l = length(o);
  float ray = pow(abs(cos(atan(o.y, o.x) * 3. + t * .25)), 24.) + .6 * pow(abs(cos(atan(o.y, o.x) * 4. - t * .4 + 1.)), 30.);
  c += vec3(1., .74, .36) * (exp(-l * 26.) * (touch * (.16 + .1 * sin(t * 9.) * sin(t * 5.3)) + hit * .9) + ray * exp(-l * 15.) * (touch * .12 + hit * .8) + exp(-l * 5.) * hit * .2);
  if (l < .34) for (int i = 0; i < 16; i++) {
    float n = float(i), v = bam(vec2(n, turn)), z = bam(vec2(turn + 9., n));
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

/** Vẽ đè lên thẻ img đang hiện. Trả về hàm dừng. */
export function startMotion(canvas: HTMLCanvasElement, image: HTMLImageElement) {
  let before = 0, turn = 0;
  return stir(canvas, image, FRAGMENT, (gl, at, name) => {
    const pearl = PEARL[name];
    if (!pearl) return false;
    gl.uniform2f(at("pearl"), ...pearl);
    gl.uniform2fv(at("clash"), clash[name]!);
    gl.uniform4fv(at("place"), place[name]!.flat());
    gl.uniform3fv(at("slot"), cast.slot.flat());
    return true;
  }, {
    film: "bia_tuong",
    each: (gl, at, _t, _dt, reel) => {
      const age = (reel - HIT + LOOP) % LOOP;
      if (age < before) turn = (turn + 1) % 64;
      before = age;
      gl.uniform1f(at("age"), age);
      gl.uniform1f(at("turn"), turn);
    },
  });
}
