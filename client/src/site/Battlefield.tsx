import { useEffect, useRef, useState } from "react";
import type { Faction } from "@game/shared";
import { Air } from "./Air.tsx";
import { NOISE, animate, cover, createPainter, loadImage, reducedMotion } from "./gl.ts";

/**
 * Bãi quân sau trang giới thiệu, màn đăng ký và màn đăng nhập: trời, đoàn quân và Mã Phi Vân là ba lớp ảnh dựng sẵn.
 * Mã vẽ làm mây trôi, cờ và tóc bay, mắt chớp, nắng quét, và dời từng lớp theo chuột. Tệp mo_dau_so ghi mỗi điểm
 * gần tới đâu (đỏ) và nằm ở đâu trên lá cờ (lục).
 */
const ASPECT = 16 / 10;
/** Phần ngang của ảnh tướng gốc còn giữ lại sau khi cắt, và chỗ khuôn mặt. */
const HERO = { left: 0.255, right: 0.765, face: 0.45, aspect: 1.6 };

/** hero: chỗ khuôn mặt theo bề ngang màn hình. sink: tướng lui xuống bao nhiêu màn. zoom, dim: máy tiến vào và trời tối đi. */
interface Mood { hero: number; sink: number; zoom: number; dim: number; flash: number }
const MOODS = {
  title: { hero: 0.5, sink: 0, zoom: 1.02, dim: 0, flash: 0 },
  lineup: { hero: 0.5, sink: 1.3, zoom: 1.12, dim: 0.62, flash: 0 },
  gate: { hero: 0.3, sink: 0, zoom: 1.07, dim: 0.12, flash: 0 },
  enter: { hero: 0.5, sink: 1.3, zoom: 1.9, dim: 0, flash: 1 },
} satisfies Record<string, Mood>;
export type MoodName = keyof typeof MOODS;

/** Khổ của tướng so với chiều cao màn hình. Màn dọc thì nhỏ lại để còn thấy mái tóc bay. */
const heroSize = (width: number, height: number) => (width > height ? { tall: 1.2, top: -0.155 } : { tall: 0.8, top: 0.02 });

const FRAGMENT = `
precision highp float;
varying vec2 s;
uniform sampler2D troi, quan, so, tuong, mat;
uniform vec2 crop, lech, chuot;
uniform vec4 cho;
uniform float t, tile, thu, toi, loe, nham, gio;
${NOISE}
vec3 nen(vec2 u) {
  vec2 n = texture2D(so, u).rg;
  u += chuot * (.25 + n.r) * .012;
  vec2 k = texture2D(so, u).rg;
  float f = k.g * k.g, pha = k.g * 8.5 - t * 4.2 + u.x * 9.;
  vec4 q = texture2D(quan, u + vec2(sin(pha * .7) * .003, sin(pha) * .0068) * f);
  q.rgb *= 1. + cos(pha) * .20 * sqrt(f);
  vec2 v = (u - .5) / 1.10 + .5 + vec2(sin(t * .035) * .045, 0.) + chuot * .002;
  v += (vec2(on(v * 7. + t * .05), on(v * 7. + 9. - t * .04)) - .5) * .012;
  vec3 c = texture2D(troi, v).rgb;
  vec2 d = (u - vec2(.66, .50)) * vec2(1.6, 1.);
  float r = length(d);
  vec2 h = d / max(r, .001);
  float tia = smoothstep(.30, .72, on(h * 6. + t * .07) * .6 + on(h * 15. - t * .10 + 5.) * .4);
  c += vec3(1., .86, .56) * tia * exp(-r * 1.7) * .46 * smoothstep(.02, .2, r);
  c = q.rgb + c * (1. - q.a);
  c += vec3(1., .74, .40) * (tia * .16 + .10) * exp(-r * 2.6);
  float nuoc = smoothstep(.04, .22, c.b - c.r) * smoothstep(.74, .82, u.y);
  c += vec3(1., .93, .75) * nuoc * smoothstep(.62, .95, on(u * vec2(90., 210.) + vec2(t * .8, -t * 1.6)) * .55 + on(u * vec2(160., 330.) - t * 1.4) * .45) * 1.2;
  return c;
}
void main() {
  vec2 m = vec2(s.x, 1. - s.y);
  vec2 u = (m * crop + lech - vec2(.5, .52)) / thu + vec2(.5, .52);
  vec3 c = nen(clamp(u, .001, .999));
  c = mix(c, c * vec3(.34, .22, .42) + vec3(.03, .0, .03), toi);
  // Tướng: h là toạ độ trong ảnh gốc, chưa cắt.
  vec2 h = vec2((m.x - cho.x) * tile / (cho.z * ${HERO.aspect.toFixed(2)}) + ${HERO.face.toFixed(3)}, (m.y - cho.y) / cho.z);
  h -= chuot * vec2(.011, .006);
  float than = smoothstep(.80, .45, h.y);
  h.y += sin(t * 1.7) * .0028 * than * smoothstep(.31, .37, h.x);
  h.x += sin(t * .85) * .0022 * smoothstep(.50, .20, h.y) * smoothstep(.33, .38, h.x);
  float duoi = smoothstep(.53, .60, h.y);
  float xa = max(h.x - mix(.505, .575, duoi), 0.);
  float lay = min(xa * xa * 14. + xa * .35, .55) * (1. + gio);
  float p = h.x * 21. + h.y * 6. - t * 3.1;
  h += vec2(sin(p * .63 + 1.) * .016, sin(p) * .036 + sin(p * 1.9 + h.y * 14.) * .010) * lay;
  float chum = smoothstep(.300, .345, h.x) * smoothstep(.355, .33, h.x) * smoothstep(.27, .44, h.y) * smoothstep(.50, .44, h.y);
  h.x += sin(t * 2.3 + h.y * 11.) * .006 * chum;
  vec2 g = vec2((h.x - ${HERO.left}) / ${(HERO.right - HERO.left).toFixed(3)}, h.y);
  if (g.x > .001 && g.x < .999 && g.y > .001 && g.y < .999) {
    vec4 q = texture2D(tuong, g);
    vec2 e = (h - vec2(.395, .356)) / vec2(.125, .100);
    if (nham > .01 && e.x > 0. && e.x < 1. && e.y > 0. && e.y < 1.) {
      vec2 b = smoothstep(vec2(0.), vec2(.16), e) * smoothstep(vec2(1.), vec2(.84), e);
      float mi = smoothstep(nham * 1.25 + .02, nham * 1.25 - .10, e.y - .12);
      q.rgb = mix(q.rgb, texture2D(mat, e).rgb, b.x * b.y * mi * q.a);
    }
    q.rgb *= 1. - .10 * toi;
    c = q.rgb + c * (1. - q.a);
  }
  c = mix(c, vec3(1., .90, .66), loe);
  gl_FragColor = vec4(c, 1.);
}`;

const FILES = ["troi.webp", "quan.webp", "so.png", "tuong.webp", "mat.webp"] as const;
const LAYERS = ["troi", "quan", "so", "tuong", "mat"] as const;

/** `stir` đổi giá trị thì một cơn gió thổi qua, dùng mỗi khi người chơi gõ phím. */
export function Battlefield({ mood, air, stir = 0 }: { mood: MoodName; air: Faction; stir?: number }) {
  const wanted = useRef<Mood>(MOODS[mood]);
  wanted.current = MOODS[mood];
  const gust = useRef(0);
  const canvas = useRef<HTMLCanvasElement>(null);
  const [live, setLive] = useState(false);
  useEffect(() => { gust.current = Math.min(1.6, gust.current + 0.55); }, [stir]);
  useEffect(() => {
    if (reducedMotion()) return;
    let stop: (() => void) | undefined;
    let left = false;
    const mouse = { x: 0, y: 0, atX: 0, atY: 0 };
    const move = (e: PointerEvent) => { if (e.pointerType === "mouse") { mouse.x = e.clientX / innerWidth - 0.5; mouse.y = e.clientY / innerHeight - 0.5; } };
    addEventListener("pointermove", move);
    Promise.all(FILES.map((f) => loadImage(`/web/mo_dau_${f}`))).then((images) => {
      if (left || !canvas.current) return;
      const painter = createPainter(canvas.current, FRAGMENT);
      if (!painter) return;
      const { gl, at, texture } = painter;
      images.forEach((image, i) => { texture(i, image, LAYERS[i] === "quan" || LAYERS[i] === "tuong"); gl.uniform1i(at(LAYERS[i]!), i); });
      const u = Object.fromEntries(["crop", "lech", "chuot", "cho", "t", "tile", "thu", "toi", "loe", "nham", "gio"].map((n) => [n, at(n)]));
      const now: Mood = { ...wanted.current, zoom: wanted.current.zoom + 0.12 };
      const began = performance.now();
      let size = heroSize(1, 1);
      let [before, frames, blinkAt] = [0, 0, 2.4];
      const draw = () => {
        const seconds = (performance.now() - began) / 1000;
        // Máy yếu vẽ dưới 5 hình mỗi giây thì trở về ảnh tĩnh.
        if (++frames === 8 && seconds > 1.6) { stop?.(); setLive(false); return; }
        const dt = Math.min(0.1, seconds - before);
        before = seconds;
        const k = 1 - Math.exp(-dt * 3.2);
        for (const key of ["hero", "sink", "zoom", "dim", "flash"] as const) now[key] += (wanted.current[key] - now[key]) * k;
        mouse.atX += (mouse.x - mouse.atX) * k;
        mouse.atY += (mouse.y - mouse.atY) * k;
        gust.current *= Math.exp(-dt * 1.1);
        if (seconds > blinkAt + 0.26) blinkAt = seconds + 2 + Math.random() * 3.5;
        const blink = seconds > blinkAt ? Math.sin(((seconds - blinkAt) / 0.26) * Math.PI) : 0;
        gl.uniform1f(u.t!, seconds + 40);
        gl.uniform2f(u.chuot!, mouse.atX, mouse.atY);
        gl.uniform4f(u.cho!, now.hero, size.top + now.sink, size.tall, 0);
        gl.uniform1f(u.thu!, now.zoom + Math.sin(seconds * 0.21) * 0.012);
        gl.uniform1f(u.toi!, now.dim);
        gl.uniform1f(u.loe!, now.flash);
        gl.uniform1f(u.nham!, Math.max(0, blink));
        gl.uniform1f(u.gio!, gust.current);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
      };
      stop = animate(canvas.current, draw, (w, h) => {
        const density = Math.min(devicePixelRatio, 1.5, 1920 / w);
        canvas.current!.width = Math.round(w * density);
        canvas.current!.height = Math.round(h * density);
        gl.viewport(0, 0, canvas.current!.width, canvas.current!.height);
        const [cx, cy] = cover(w, h, ASPECT);
        size = heroSize(w, h);
        gl.uniform2f(u.crop!, cx, cy);
        gl.uniform2f(u.lech!, (1 - cx) / 2, (1 - cy) * 0.5);
        gl.uniform1f(u.tile!, w / h);
      });
      setLive(true);
    }).catch(() => undefined);
    return () => { left = true; stop?.(); removeEventListener("pointermove", move); };
  }, []);
  return (
    <div className={`field-of-war at-${mood} ${live ? "live" : ""}`} aria-hidden="true">
      <img src="/web/mo_dau_tuong.webp" alt="" width={1020} height={1250} fetchPriority="high" />
      <canvas ref={canvas} />
      <Air faction={air} />
    </div>
  );
}
