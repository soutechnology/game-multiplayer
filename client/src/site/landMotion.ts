import type { Faction } from "@game/shared";
import { NOISE } from "./gl.ts";
import { Motes } from "./motes.ts";
import { stir } from "./stir.ts";

/**
 * Cảnh của từng phe trên trang chọn phe. Tệp `_dong` vẽ bằng art/khoi/trang_dau/lop_dong_phe.py, nửa trên A: vải và tóc, mây khói, người;
 * nửa dưới B: lửa, chỗ tự sáng, mặt nước hoặc cỏ. Phần chung lo cờ, tóc, lửa, mây, nhịp thở; mỗi phe thêm một đoạn riêng:
 * `pull` kéo lệch điểm ảnh trước khi đọc tranh, `light` tô thêm sau đó. `back` bằng 0 trên người đứng trước nên hiệu ứng nằm sau lưng.
 */
interface Land { chest: [number, number, number]; ring: [number, number, number]; /** Cỡ hạt bay. */ grain?: number; /** Giây trong phim mà vũ khí nện đất, cả cảnh rung theo, và rung mạnh cỡ nào. */ slam?: [number, number]; pull?: string; light: string }
const LANDS: Record<Faction, Land> = {
  // Nắng xiên qua tán lá, sương bò dưới gốc cây.
  lam_uoc: {
    chest: [0.24, 0.35, 0.16], ring: [0.45, 1, 0.5],
    light: `
  vec2 o = q - vec2(.06 * wide, .1); float turn = atan(o.y, o.x), l = length(o);
  float ray = on(vec2(turn * 9. + t * .07, t * .05)) * .6 + on(vec2(turn * 23. - t * .09, 3.)) * .4;
  c += vec3(1., .86, .5) * smoothstep(.42, .85, ray) * exp(-l * 1.5) * .5 * (.35 + .65 * back) * (.8 + .2 * sin(t * .8));
  float fog = on(vec2(q.x * 2.6 - t * .1, q.y * 6.)) * .6 + on(vec2(q.x * 6. - t * .19, q.y * 11. + t * .06)) * .4;
  c = mix(c, vec3(.68, .76, .68), A.g * smoothstep(.4, .85, fog) * .5);
  c = mix(c, vec3(.55, .64, .54), smoothstep(.72, 1., q.y) * smoothstep(.45, .9, fog) * .35 * (.4 + .6 * back));`,
  },
  // Gió lùa thành từng đợt trên cỏ, bụi vó thú cuộn từ phía đàn thú chạy tới.
  ky_nguyen: {
    chest: [0.345, 0.38, 0.13], ring: [1, 0.4, 0.3],
    pull: `
  float gustA = on(vec2(q.x * 2.2 - t * 1.1, q.y * 5.)), gustB = on(vec2(q.x * 5. - t * 1.9, q.y * 9. + 4.));
  float blow = smoothstep(.3, .8, gustA * .65 + gustB * .35);
  d += B.b * (.35 + blow) * smoothstep(.62, 1., q.y + .12) * vec2(.0085 * sin(q.x * 24. + q.y * 17. - t * 5.) + .003 * sin(q.x * 57. - t * 8.), .0022 * sin(q.x * 31. - t * 5.));`,
    light: `
  c *= 1. + B.b * (blow - .42) * .62;
  float far = smoothstep(.2, .62, u.x), band = smoothstep(.58, .68, q.y) * (1. - smoothstep(.78, .95, q.y));
  float dust = on(vec2(q.x * 3.4 + t * .42, q.y * 6. + t * .12)) * .6 + on(vec2(q.x * 8. + t * .8, q.y * 13. + t * .3)) * .4;
  c = mix(c, vec3(.93, .62, .38), band * (.45 + .55 * far) * smoothstep(.3, .72, dust) * .85 * back);`,
  },
  // Sóng dồn vào ghềnh, bọt tung lên, sét loé sau mây, đèn trong tay sáng theo nhịp.
  hai_dang: {
    chest: [0.29, 0.38, 0.17], ring: [0.4, 0.8, 1], grain: 0.9,
    pull: `
  float heave = sin(q.x * 6. - t * 1.5 + q.y * 9.);
  d += B.b * vec2(.0055 * sin(q.y * 34. - t * 2.1 + q.x * 5.), .011 * heave + .004 * sin(q.x * 19. + t * 2.6 + q.y * 22.));`,
    light: `
  float white = smoothstep(.42, .8, dot(c, vec3(.33)));
  c += B.b * white * vec3(.24, .28, .32) * (.3 + .7 * heave);
  c *= 1. + B.b * (1. - white) * .16 * sin(q.x * 26. - t * 3. + on(q * 14.) * 6.);
  float surge = pow(.5 + .5 * sin(t * 1.5 - q.x * 3.), 2.);
  // Bọt tung: lấy chính bọt trắng trong tranh kéo vọt lên theo từng đợt sóng.
  float puff = on(vec2(q.x * 9. - t * .3, q.y * 7. + t * .8)), lift = surge * (.02 + .07 * puff);
  vec2 low = u + d + vec2(.006 * (puff - .5), lift);
  vec3 up = texture2D(art, low).rgb; float sea = texture2D(move, vec2(low.x, .5 + min(low.y, .996) * .5)).b;
  c = mix(c, max(c, up), sea * smoothstep(.4, .66, dot(up, vec3(.33))) * smoothstep(.53, .6, q.y) * (1. - smoothstep(.8, .9, q.y)) * back * .9);
  c = mix(c, vec3(.74, .8, .88), smoothstep(.55, .7, q.y) * (1. - smoothstep(.78, .92, q.y)) * surge * smoothstep(.45, .95, puff) * .4 * back);
  float beat = mod(t, 5.6), bolt = beat < .5 ? (exp(-beat * 16.) + .8 * exp(-abs(beat - .19) * 30.)) : 0.;
  c += vec3(.5, .58, .85) * bolt * (A.g * (.45 + .5 * on(q * 4. + floor(t))) + .1 + .12 * (1. - back) * c.b);
  vec2 o = q - vec2(.133 * wide, .175); float l = length(o), lamp = .75 + .25 * sin(t * 2.3) + .1 * sin(t * 7.1);
  c += vec3(1., .66, .36) * (exp(-l * l * 60.) * .34 * lamp + exp(-l * 4.5) * .12 * lamp) * calm + calm * B.g * vec3(.2, .15, .08) * (lamp - .85);`,
  },
  // Tinh thể sáng thở theo nhịp và loé tia, bụi đá dâng dưới chân.
  thach_tran: {
    chest: [0.25, 0.35, 0.15], ring: [0.7, 0.45, 1], slam: [2.02, 1],
    light: `
  float wake = .5 + .5 * sin(t * 1.6 + on(floor(q * 7.)) * 6.28), wave = smoothstep(.12, 0., abs(fract(t * .16) * 2.3 - length(q - vec2(.25 * wide, .9))));
  float halo = texture2D(move, vec2(u.x, .5 + u.y * .498)).g;
  for (int i = 0; i < 8; i++) { float n = float(i) * .785; halo += texture2D(move, vec2(clamp(u.x + cos(n) * .02, 0., 1.), .5 + clamp(u.y + sin(n) * .034, .004, .996) * .498)).g; }
  halo /= 9.;
  c += vec3(.62, .3, 1.) * (halo * (.4 + .9 * wake + 1.4 * wave) * (.35 + .65 * back) + B.g * (.1 + .3 * wake + .6 * wave));
  vec2 cell = q * 26. + floor(t * 1.7) * 7.3, k = fract(cell) - .5; float lit = step(.72, bam(floor(cell))) * sin(fract(t * 1.7) * 3.14);
  c += vec3(.95, .85, 1.) * B.g * lit * min(1., .012 / (abs(k.x * k.y) * 9. + .006) * smoothstep(.5, .1, length(k)));
  float dust = on(vec2(q.x * 4. - t * .16, q.y * 8. + t * .22)) * .6 + on(vec2(q.x * 10. + t * .2, q.y * 15. + t * .5)) * .4;
  c = mix(c, vec3(.7, .5, .5), smoothstep(.66, .84, q.y) * (1. - smoothstep(.88, 1.02, q.y)) * smoothstep(.42, .85, dust) * .6 * (.3 + .7 * back));
  c += vec3(.38, .2, .6) * wave * smoothstep(.7, .95, q.y) * back * .7;`,
  },
  // Bão cát kéo qua từng cơn: màn cát lướt sát đất, lúc mạnh thì phủ mờ cả trại.
  sa_lu: {
    chest: [0.255, 0.38, 0.12], ring: [1, 0.55, 0.25], slam: [1.62, 0.45],
    pull: `
  float storm = smoothstep(-.35, 1., sin(t * .62 - q.x * .9));
  d += back * vec2(.0012, .0016) * sin(q.y * 90. + t * 7. + on(q * 9.) * 5.) * smoothstep(.45, .7, q.y);`,
    light: `
  float veil = on(vec2(q.x * 2.4 - t * 1.25, q.y * 7. + sin(q.x * 3. - t) * .5)) * .55 + on(vec2(q.x * 6. - t * 2.6, q.y * 24.)) * .3 + on(vec2(q.x * 15. - t * 5., q.y * 70.)) * .15;
  float near = smoothstep(.2, .95, q.y);
  c = mix(c, vec3(.93, .69, .38), smoothstep(.26, .66, veil) * (.25 + .7 * storm) * (.38 + .62 * near) * (.3 + .7 * back));
  float creep = on(vec2(q.x * 9. - t * 3.4, q.y * 60.)) * smoothstep(.72, .84, q.y);
  c = mix(c, vec3(1., .83, .54), smoothstep(.42, .8, creep) * .7 * (.35 + .65 * back));`,
  },
};

/** Phe đã có phim tướng 3D trong assets/web, đóng gói bằng art/khoi/trang_dau/phim_phe.py. */
const FILMED: ReadonlySet<Faction> = new Set(["ky_nguyen", "lam_uoc", "thach_tran", "sa_lu"]);

/** Phim phủ ô vuông bên trái, nơi tướng đứng. Khung trên là hình, góc dưới trái là vùng có người, góc dưới phải là vùng lấy hình từ phim. */
const ACTOR = {
  mask: `
  vec2 v = vec2(min(u.x / REACH, 1.), clamp(u.y, .003, .997)); float near_ = step(u.x, REACH), row = (2. + v.y) / 3.;
  A.b = near_ * texture2D(film, vec2(clamp(v.x, .004, .996) * .5, row)).r; A.rg *= 1. - A.b; B *= 1. - A.b;`,
  paint: `
  c = mix(c, texture2D(film, vec2(v.x, v.y * 2. / 3.)).rgb, near_ * smoothstep(1., .985, v.x) * texture2D(film, vec2(.5 + clamp(v.x, .004, .996) * .5, row)).r);`,
};

const fragment = ({ slam, pull = "", light }: Land, filmed: boolean) => `
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
#define REACH .56667
varying vec2 s; uniform sampler2D art, move, film; uniform vec2 seen, from; uniform float t, wide, reel; uniform vec3 chest, ring;
${NOISE}
void main() {
  vec2 u = vec2(s.x, 1. - s.y) * seen + from;${slam ? `
  float since = reel - ${slam[0]}; if (since > 0.) u += ${slam[1].toFixed(2)} * exp(-since * 6.) * vec2(.0022 * sin(since * 71.), .0045 * cos(since * 83.));` : ""}
  vec2 d = vec2(0.), q = vec2(u.x * wide, u.y), half_ = vec2(u.x, clamp(u.y, .004, .996) * .5);
  vec3 A = texture2D(move, half_).rgb, B = texture2D(move, half_ + vec2(0., .5)).rgb;
  float calm = ${filmed ? "0." : "1."};${filmed ? ACTOR.mask : ""}
  float back = 1. - A.b;
  float a = q.x * 24. + q.y * 15. - t * 3.8, gust = .7 + .3 * sin(t * .8 + q.x * 3.);
  d += A.r * gust * vec2(.006 * cos(a * .8) + .002 * sin(a * 1.7), .0085 * sin(a) + .003 * sin(a * 2.1 + 1.));
  vec2 o_ = q - vec2(chest.x * wide, chest.y); float g = calm * exp(-dot(o_, o_) / (chest.z * chest.z));
  d -= o_ * g * .015 * sin(t * 1.7) + vec2(0., g * .0012 * sin(t * 1.7));
  d += B.r * vec2(.007 * sin(q.y * 62. + t * 9.) + .008 * (on(vec2(q.x * 30., q.y * 24. + t * 4.)) - .5), .022 * (on(vec2(q.x * 46., q.y * 26. + t * 5.)) - .5));
${pull}
  d.x /= wide;
  vec3 c = texture2D(art, u + d).rgb;
  if (A.g > .02) {
    float f = fract(t * .06), h = fract(f + .5); vec2 w = vec2(.034 / wide, .002) * A.g;
    c = mix(c, mix(texture2D(art, u + d - w * (f - .5)).rgb, texture2D(art, u + d - w * (h - .5)).rgb, abs(f * 2. - 1.)), A.g * back);
  }
  c *= 1. + A.r * .2 * cos(a);
  c *= 1. + B.r * (.16 * sin(t * 11. + u.x * 40.) + .14 * sin(t * 17. + u.y * 30.));${filmed ? ACTOR.paint : ""}
${light}
  // Vòng sáng loang trên mặt đất lúc vừa chọn phe, nửa xa nằm sau chân tướng.
  if (t < 1.6) {
    vec2 r = (q - vec2((chest.x + .01) * wide, .9)) * vec2(1., 4.6); float l_ = length(r) - t * (1.5 - t * .35), fade = 1. - t / 1.6;
    c += ring * (exp(-l_ * l_ * 420.) + .35 * exp(-abs(l_) * 9.) * step(l_, 0.)) * fade * fade * mix(back, 1., smoothstep(-.02, .08, r.y)) * 1.1;
  }
  gl_FragColor = vec4(c, 1.);
}`;

/** Cho cảnh của một phe cử động, thêm hạt bay trước mặt và quầng sáng dưới chân lúc vừa chọn. Trả về hàm dừng. */
export function startLand(canvas: HTMLCanvasElement, air: HTMLCanvasElement, image: HTMLImageElement, faction: Faction): () => void {
  const land = LANDS[faction];
  let motes: Motes | undefined;
  return stir(canvas, image, fragment(land, FILMED.has(faction)), (gl, at) => {
    gl.uniform3f(at("chest"), ...land.chest);
    gl.uniform3f(at("ring"), ...land.ring);
    return true;
  }, {
    each: (gl, at, _t, dt, reel) => {
      gl.uniform1f(at("reel"), reel);
      if (!motes) {
        // Chân tướng ở khoảng một phần tư bên trái của tranh.
        motes = new Motes(air, { feet: (w, h) => [w * (land.chest[0] + 0.01), h * 0.9], amount: 1.6, scale: land.grain ?? 1.45 });
        motes.resize(air.clientWidth, air.clientHeight);
        motes.become(faction);
        motes.burst();
      }
      motes.draw(dt, 0);
    },
    resize: (width, height) => motes?.resize(width, height),
    film: FILMED.has(faction),
  });
}
