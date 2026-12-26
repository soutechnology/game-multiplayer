import { useEffect, useRef, useState } from "react";
import type { Faction } from "@game/shared";
import { NOISE, animate, cover, createPainter, loadImage, reducedMotion } from "./gl.ts";
import { Life } from "./life.ts";

/**
 * Thế giới sau trang giới thiệu và màn đăng ký: sóng ập kín màn hình, tràn xuống, để lộ thành phố dưới biển.
 * Ảnh và hai tệp đi kèm dựng bằng art/khoi/binh_minh_web.py. Vì biết mỗi điểm ảnh cao bao nhiêu và cách máy bao xa,
 * phần này dời được máy quay thật trong cảnh, và đổ nước ôm đúng quanh từng cột đá.
 */
const ASPECT = 16 / 9;
const SPREAD = 1.1;
const HORIZON = 0.62;
const EYE = 3.2;
const TOP = -14;

/** Chỗ máy đứng (x, y, z tính bằng mét so với lúc chụp), mực nước, và độ tối để chữ nổi lên. */
export interface Shot { x: number; y: number; z: number; level: number; dim: number }
export const SHOTS = {
  title: { x: 0, y: 0, z: 0, level: -0.12, dim: 0 },
  side: { x: 0, y: -0.4, z: 1.1, level: 0.35, dim: 0.35 },
  name: { x: -0.25, y: 0.1, z: 0.8, level: -0.05, dim: 0.18 },
  enter: { x: 0, y: 0.7, z: 9, level: -0.3, dim: 0 },
} satisfies Record<string, Shot>;

const FRAGMENT = `
precision highp float;
varying vec2 s;
uniform sampler2D anh, so, dong;
uniform vec2 crop, lech, chuot;
uniform vec3 may;
uniform float t, muc, song0, tile, toi, giot;
const float A = ${(16 / 9).toFixed(6)}, R = ${SPREAD.toFixed(3)}, C = ${HORIZON.toFixed(3)}, E = ${EYE.toFixed(2)};
const vec2 MT = vec2(.80, .13);
${NOISE}
float fbm(vec2 p) { float a = .5, v = 0.; for (int i = 0; i < 5; i++) { v += a * on(p); p = p * 2.03 + vec2(17.3, 9.1); a *= .5; } return v; }
float song(vec2 p) { return on(p * vec2(.55, 1.1) + vec2(t * .25, t * .7)) + .5 * on(p * vec2(1.6, 2.7) - vec2(t * .5, -t * .8)) + .25 * on(p * vec2(4.2, 6.4) + vec2(t * .9, t * 1.1)); }
vec3 troi(vec2 u) {
  float h = clamp(u.y / C, 0., 1.);
  vec3 c = mix(vec3(.07, .36, .84), vec3(.33, .70, .97), smoothstep(0., .62, h));
  c = mix(c, vec3(.87, .95, .97), smoothstep(.55, 1., h));
  vec2 d = (u - MT) * vec2(A, 1.);
  float r = length(d);
  float y = C - u.y;
  vec2 q = vec2(u.x * 4.2 - t * .018, y * 7.5);
  float m = fbm(q + .35 * fbm(q * 1.7 + t * .02));
  float day = smoothstep(.43 + y * .34, .60 + y * .34, m + .10 * smoothstep(.25, .05, y));
  float sang = clamp(.55 + (m - fbm(q + vec2(.16, .20))) * 3.4, 0., 1.);
  vec3 may_ = mix(vec3(.60, .74, .92), vec3(1.0, .985, .94), sang);
  c = mix(c, may_, day * .95);
  c += vec3(1., .82, .50) * (exp(-r * 4.2) * .42 + exp(-r * 13.) * .7);
  c = mix(c, vec3(1., .98, .86), smoothstep(.085, .02, r));
  return c;
}
vec2 cho(vec2 d, float g) {
  float z0 = 5. / g, z = max(z0 - may.z, .6);
  return vec2((may.x + d.x * z) / (R * z0) + .5, C - (may.y + d.y * z) / z0 * A / R);
}
/** Dò dọc tia nhìn từ gần ra xa, gặp vật đầu tiên thì dừng, rồi chia đôi vài lần cho đúng mép. */
void nguon(vec2 d, out vec2 u0, out float z0, out vec3 k) {
  float g = .96, truoc = 1.; bool trung = false;
  for (int i = 0; i < 30; i++) {
    float co = texture2D(so, clamp(cho(d, g), .001, .999)).g;
    if (co >= g) { trung = true; break; }
    truoc = g; g = max(g * .885 - .004, .008);
  }
  if (trung) for (int i = 0; i < 5; i++) {
    float m = (g + truoc) * .5;
    if (texture2D(so, clamp(cho(d, m), .001, .999)).g >= m) g = m; else truoc = m;
  }
  u0 = cho(d, g);
  k = texture2D(so, clamp(u0, .001, .999)).rgb;
  if (trung) k.b = max(k.b, smoothstep(.15, .5, k.b));
  z0 = 5. / max(k.g, .008);
}
vec3 canh(vec2 u0, float alpha, float z0, vec2 man) {
  vec2 g = texture2D(dong, clamp(u0, .001, .999)).rg;
  vec2 l = vec2(sin(t * 2.3 + u0.x * 46. + u0.y * 9.), .6 * sin(t * 3.1 + u0.x * 60.)) * .0026 * g.g * min(1., 22. / z0);
  vec3 c = texture2D(anh, clamp(u0 + l, .001, .999)).rgb;
  float th = texture2D(dong, clamp(u0, .001, .999)).r;
  if (th > .02) {
    float v = on(vec2(u0.x * 420., u0.y * 46. - t * 5.)) * .65 + on(vec2(u0.x * 900., u0.y * 90. - t * 9.)) * .45;
    c = mix(c, mix(vec3(.30, .74, .86), vec3(1.), smoothstep(.34, .72, v)), th * .92);
  }
  float s_ = texture2D(dong, clamp(u0, .001, .999)).b;
  c *= 1. + s_ * (.16 * sin(t * 9. + u0.x * 50.) + .12 * sin(t * 15. + u0.x * 90.));
  return mix(troi(man), c, alpha);
}
void main() {
  vec2 u = vec2(s.x, 1. - s.y) * crop + lech;
  vec2 man = u;
  float nhoe = 0.;
  if (giot > .01) {
    for (int i = 0; i < 2; i++) {
      float n = i == 0 ? 9. : 17.;
      vec2 q = vec2(s.x * tile, 1. - s.y) * n; q.y -= t * (.10 + .10 * float(i));
      vec2 o = floor(q), f = fract(q) - .5; float b = bam(o + float(i) * 7.);
      vec2 e = f - (vec2(bam(o + 3.1), bam(o + 5.7)) - .5) * .5; e.y *= .78;
      float r = (.08 + .22 * fract(b * 7.)) * step(.78, b) * giot;
      float d = length(e) / max(r, .001);
      if (d < 1.) { u += e * (1. - d * d) * .13 * crop / n * 5.; nhoe += pow(1. - abs(d - .75), 6.) * .10 + smoothstep(.35, .0, length(e / max(r, .001) + vec2(.35, .4))) * .55; }
    }
  }
  // Mép con sóng: phía trên đã trống, phía dưới còn nước.
  float mep = song0 + .055 * sin(s.x * 5. + t * 1.7) + .03 * sin(s.x * 13. - t * 2.9) + .10 * (fbm(vec2(s.x * 5. * tile, t * 1.4)) - .5);
  float tren = 1. - s.y;
  float trong = tren - mep;
  if (trong > 0. && trong < .9) u += vec2(fbm(vec2(s.x * 9., tren * 7. - t * 2.)) - .5, fbm(vec2(s.x * 8. + 4., tren * 7. - t * 2.)) - .5) * .10 * crop * smoothstep(0., .12, trong);

  vec2 d = vec2((u.x - .5) * R, (C - u.y) * R / A);
  vec2 u0; float z0; vec3 k;
  nguon(d, u0, z0, k);
  vec3 c = canh(u0, k.b, z0, u);
  float mat = E + may.y;
  if (d.y < -.0006) {
    float xa = (muc - mat) / d.y;
    vec2 P = vec2(may.x + d.x * xa, xa + may.z);
    float gan = exp(-max(xa - 8., 0.) * .035);
    float g = song(P);
    float cao = clamp((muc + .1) / 3., 0., 1.);
    float L = muc + (g - .87) * (.10 + .5 * cao) * gan;
    float H = mix(-3., k.r * 10. - 3., k.b);
    float uot = smoothstep(L + .03, L - .02, H);
    if (uot > .001 && muc < mat - .02) {
      float e = .07;
      vec2 n = vec2(song(P + vec2(e, 0)) - g, song(P + vec2(0, e)) - g) / e * .11 * mix(.25, 1., gan);
      float day = max((H - mat) / d.y - xa, 0.);
      float sau = max(L - H, 0.);
      vec2 u1 = u0 + n * vec2(.022, .012) * min(sau * 2., 1.);
      vec3 duoi = texture2D(anh, clamp(u1, .001, .999)).rgb;
      vec2 cs = P * 1.7 + n * 1.5;
      float tia = pow(1. - abs(on(cs + t * .5) - on(cs * 1.31 - t * .43 + 7.)), 9.);
      duoi += vec3(.75, .95, .70) * tia * .34 * exp(-sau * .9) * gan;
      float duc = 1. - exp(-day * .16 - sau * .42);
      vec3 xanh = mix(vec3(.05, .62, .66), vec3(.015, .34, .58), smoothstep(6., 60., xa));
      vec3 nuoc = mix(duoi * vec3(.62, .98, .96), xanh, duc);
      float cosg = abs(d.y) / sqrt(1. + d.y * d.y) + n.y * .10;
      float F = .04 + .80 * pow(1. - clamp(cosg, 0., 1.), 4.);
      vec2 r = vec2(u.x + n.x * .05, C + d.y * A / R * .9 - .02 + n.y * .06);
      vec3 kk = texture2D(so, clamp(r, .001, .999)).rgb;
      vec3 guong = mix(troi(vec2(r.x, max(r.y, .0))), texture2D(anh, clamp(r, .001, .999)).rgb, kk.b);
      nuoc = mix(nuoc, guong, clamp(F, 0., .72));
      float cot = exp(-pow((u.x - MT.x + n.x * .3) * 3.2, 2.));
      float lap = pow(on(P * vec2(3.4, 5.6) + vec2(t * 1.3, -t * 1.9)) * on(P * vec2(5.1, 3.7) - t * 1.6), 5.) * 9.;
      nuoc += vec3(1., .95, .78) * lap * (.35 + 1.6 * cot) * mix(.6, 1., gan);
      float bo = exp(-sau * 7.) * (.55 + .45 * sin(sau * 26. + t * 2.4 + g * 5.));
      float bot = smoothstep(.42, .78, on(P * 3.6 + n * 2. + t * .3) * .6 + on(P * 9.) * .4 + bo * .55 - .12);
      nuoc = mix(nuoc, vec3(.96, 1., 1.), bot * clamp(bo * 1.3 + cao * smoothstep(1.0, 1.35, g) * 1.5, 0., .92) * gan);
      c = mix(c, nuoc, uot);
    } else if (uot <= .001) c *= mix(1., .82, smoothstep(.45, 0., H - L) * gan);
  }
  // Tia nắng quét chậm từ mặt trời.
  vec2 v = (u - MT) * vec2(A, 1.);
  vec2 huong = normalize(v + 1e-5);
  float tia = on(huong * 5. + t * .05) * on(huong * 13. - t * .08 + 9.);
  c += vec3(1., .86, .58) * smoothstep(.16, .62, tia) * exp(-length(v) * 1.4) * .34 * smoothstep(.03, .16, length(v));
  c = mix(c, c * vec3(.10, .26, .42), toi * smoothstep(-.2, 1.1, length((s - vec2(.5, .5)) * vec2(1.1, 1.)) + .55));
  if (trong > -.05) {
    float x = s.x * tile;
    float chay = fbm(vec2(x * 7. + .6 * fbm(vec2(x * 3., tren * 2. - t)), tren * 2.6 - t * 1.9));
    float vet = smoothstep(.46, .74, chay + .22 * on(vec2(x * 40., tren * 5. - t * 5.)));
    vec3 than = mix(vec3(.36, .93, .90), vec3(.01, .40, .60), smoothstep(0., .85, trong + .25 * chay));
    than = mix(c * vec3(.55, .98, .98), than, smoothstep(.0, .30, trong) * .72 + .16);
    than = mix(than, vec3(.97, 1., 1.), vet * mix(.98, .72, smoothstep(0., .8, trong)));
    float dinh = fbm(vec2(x * 11., tren * 11. - t * 2.2));
    float mao = smoothstep(.16, .0, trong - .10 * dinh) ;
    than = mix(than, mix(vec3(.72, .93, .96), vec3(1.), smoothstep(.3, .62, dinh)), mao);
    float k_ = smoothstep(-.045, .012, trong + (dinh - .55) * .10);
    c = mix(c, than, k_);
  }
  c += nhoe * giot;
  gl_FragColor = vec4(c, 1.);
}`;

/** Giây: bọt phủ kín, rồi sóng tràn xuống, rồi nước rút khỏi thành phố. */
const COVERED = 0.55;
const SWEEP = 1.5;
const DRAIN = 4.6;
const smooth = (k: number) => { const c = Math.min(1, Math.max(0, k)); return c * c * (3 - 2 * c); };

export interface DawnProps { shot: keyof typeof SHOTS; faction?: Faction; onRevealed?: () => void }

export function Dawn({ shot, faction, onRevealed }: DawnProps) {
  const wanted = useRef<Shot>(SHOTS[shot]);
  wanted.current = SHOTS[shot];
  const revealed = useRef(onRevealed);
  revealed.current = onRevealed;
  const world = useRef<HTMLCanvasElement>(null);
  const air = useRef<HTMLCanvasElement>(null);
  const life = useRef<Life | null>(null);
  const [plain, setPlain] = useState(false);
  useEffect(() => { if (faction) life.current?.cheer(faction); }, [faction]);
  useEffect(() => {
    let stop: (() => void) | undefined;
    let left = false;
    const mouse = { x: 0, y: 0 };
    const move = (e: PointerEvent) => { mouse.x = e.clientX / innerWidth - 0.5; mouse.y = e.clientY / innerHeight - 0.5; };
    addEventListener("pointermove", move);
    const giveUp = () => { setPlain(true); revealed.current?.(); };
    Promise.all(["binh_minh.webp", "binh_minh_so.png", "binh_minh_dong.png"].map((f) => loadImage(`/web/${f}`))).then((images) => {
      if (left || !world.current || !air.current) return;
      const painter = createPainter(world.current, FRAGMENT);
      if (!painter) return giveUp();
      const { gl, at, texture } = painter;
      images.forEach((image, i) => texture(i, image));
      ["anh", "so", "dong"].forEach((name, i) => gl.uniform1i(at(name), i));
      const u = Object.fromEntries(["crop", "lech", "may", "t", "muc", "song0", "tile", "toi", "giot"].map((n) => [n, at(n)]));
      const still = reducedMotion();
      const view = { w: 1, h: 1, cx: 1, cy: 1, sx: 0, sy: 0 };
      const now: Shot = { ...SHOTS.title, z: -1.2, y: 1.1, dim: 0 };
      const creatures = (life.current = new Life(air.current));
      const began = performance.now();
      let before = 0;
      let told = false;
      let frames = 0;
      const draw = () => {
        // Máy yếu vẽ dưới 5 hình mỗi giây thì chuyển sang ảnh tĩnh.
        if (++frames === 8 && !still && performance.now() - began > 1600) { stop?.(); return giveUp(); }
        const seconds = still ? 60 : (performance.now() - began) / 1000;
        const dt = Math.min(0.1, seconds - before);
        before = seconds;
        const aim = wanted.current;
        const k = still ? 1 : 1 - Math.exp(-dt * 2.1);
        for (const key of ["x", "y", "z", "dim"] as const) now[key] += (aim[key] - now[key]) * k;
        const drain = smooth((seconds - COVERED - 0.35) / DRAIN);
        now.level = still ? aim.level : drain < 1 ? 2.75 + (aim.level - 2.75) * drain : now.level + (aim.level - now.level) * k;
        const x = now.x + Math.sin(seconds * 0.23) * 0.16 + mouse.x * 0.4;
        const y = now.y + Math.sin(seconds * 0.31) * 0.07 - mouse.y * 0.18;
        const wave = still ? 2 : -0.35 + 1.75 * Math.pow(Math.min(1, Math.max(0, (seconds - COVERED) / SWEEP)), 1.35);
        const level = now.level + Math.sin(seconds * 0.8) * 0.05;
        gl.uniform3f(u.may!, x, y, now.z);
        gl.uniform1f(u.t!, seconds + 20);
        gl.uniform1f(u.muc!, Math.min(level, EYE + y - 0.35));
        gl.uniform1f(u.song0!, wave);
        gl.uniform1f(u.toi!, now.dim);
        gl.uniform1f(u.giot!, still ? 0 : smooth((seconds - COVERED - 0.4) / 0.5) * smooth((6.5 - seconds) / 3));
        gl.drawArrays(gl.TRIANGLES, 0, 3);
        if (!still) creatures.draw(dt, seconds, wave, level, (px, py, pz) => {
          const z = pz - TOP - now.z;
          if (z < 0.8) return null;
          const ux = (px - x) / (SPREAD * z) + 0.5;
          const uy = HORIZON - ((py - EYE - y) / z) * (ASPECT / SPREAD);
          return [((ux - view.sx) / view.cx) * view.w, ((uy - view.sy) / view.cy) * view.h, view.w / (SPREAD * z * view.cx)];
        });
        if (!told && seconds > COVERED + SWEEP * 0.45) { told = true; revealed.current?.(); }
      };
      stop = animate(world.current, draw, (w, h) => {
        const density = Math.min(devicePixelRatio, 1.5, 1600 / w);
        world.current!.width = Math.round(w * density);
        world.current!.height = Math.round(h * density);
        gl.viewport(0, 0, world.current!.width, world.current!.height);
        const [cx, cy] = cover(w, h, ASPECT);
        Object.assign(view, { w, h, cx, cy, sx: (1 - cx) / 2, sy: (1 - cy) * 0.45 });
        gl.uniform2f(u.crop!, cx, cy);
        gl.uniform2f(u.lech!, view.sx, view.sy);
        gl.uniform1f(u.tile!, w / h);
        creatures.resize(w, h);
      }, still);
    }, giveUp);
    return () => { left = true; stop?.(); removeEventListener("pointermove", move); };
  }, []);
  return (
    <div className={`dawn ${plain ? "plain" : ""}`} aria-hidden="true">
      <canvas ref={world} />
      <canvas ref={air} />
    </div>
  );
}
