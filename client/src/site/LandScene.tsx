import { useEffect, useRef } from "react";
import type { Faction } from "@game/shared";
import { NOISE, animate, cover, createPainter, loadImage, reducedMotion } from "./gl.ts";
import { Motes } from "./motes.ts";

/** Ảnh vùng nhà của từng phe, dựng bằng art/khoi/vung_phe_web.py. Tệp _gan ghi độ gần của từng điểm. */
const ASPECT = 3 / 2;
/** Giây để sóng dâng qua màn hình khi đổi phe. */
const WASH = 0.95;

const FRAGMENT = `
precision highp float;
varying vec2 s;
uniform sampler2D anhA, ganA, anhB, ganB;
uniform vec2 crop, lech, nhin;
uniform float t, k, zoom, gioA, gioB;
${NOISE}
vec3 canh(sampler2D anh, sampler2D gan, vec2 u, float gio) {
  float g = texture2D(gan, u).r;
  g = texture2D(gan, u + nhin * (g - .22)).r;
  vec2 v = u + nhin * (g - .22);
  // Cỏ gần máy ngả theo gió
  v.x += gio * .0032 * smoothstep(.30, .75, g) * (sin(t * 1.7 + u.x * 26.) + .5 * sin(t * 3.1 + u.x * 61. + u.y * 20.));
  vec3 c = texture2D(anh, v).rgb;
  // Chỗ có ánh lửa thì bập bùng, mỗi đống lửa một nhịp
  float am = clamp((c.r - c.b) * 1.5 - .12, 0., 1.);
  return c * (1. + am * (.13 * sin(t * 7.3 + u.x * 19.) + .09 * sin(t * 12.7 + u.x * 31.) + .05 * sin(t * 4.1)));
}
void main() {
  vec2 q = (vec2(s.x, 1. - s.y) - vec2(.5, .62)) * zoom + vec2(.5, .62);
  vec2 u = (q * crop + lech - .5) * .93 + .5;
  if (k >= 1.) { gl_FragColor = vec4(canh(anhB, ganB, u, gioB), 1.); return; }
  // Sóng dâng từ dưới lên, cuốn cảnh cũ đi và để lại cảnh mới
  float mep = 1.22 - 1.5 * k + .05 * sin(s.x * 7. + t * 3.) + .09 * (on(vec2(s.x * 5., t * 1.6)) - .5);
  float d = (1. - s.y) - mep;
  float dai = smoothstep(.0, .05, d) * smoothstep(.34, .06, d);
  vec2 r = vec2(on(vec2(s.x * 14., s.y * 20. - t * 5.)) - .5, on(vec2(s.x * 11. + 7., s.y * 16. - t * 4.)) - .5) * .05 * dai;
  vec3 c = d > 0. ? canh(anhB, ganB, u + r, gioB) : canh(anhA, ganA, u, gioA);
  c = mix(c, c * vec3(.45, .85, 1.) + vec3(.02, .12, .17), dai * .85);
  float bot = smoothstep(.07, 0., abs(d - .012)) * smoothstep(.30, .75, on(vec2(s.x * 40., s.y * 46. - t * 9.)) + .35 * smoothstep(.03, 0., abs(d)));
  gl_FragColor = vec4(c + vec3(.75, .90, .95) * bot, 1.);
}`;

const WIND: Record<Faction, number> = { lam_uoc: 0.6, thach_tran: 0.15, hai_dang: 0, ky_nguyen: 1.6, sa_lu: 0 };

/**
 * Vùng nhà của một phe trải kín khung: rê chuột hoặc nghiêng máy thì gần xa xê dịch khác nhau, đổi phe thì sóng cuốn qua.
 * Hạt bay (lá, bụi đá, bọt biển, hạt cỏ, cát) vẽ ở lớp canvas thứ hai, nằm trước thủ lĩnh. `near`: máy tiến lại gần.
 */
export function LandScene({ faction, near = false, burst = 0 }: { faction: Faction; near?: boolean; burst?: number }) {
  const land = useRef<HTMLCanvasElement>(null);
  const air = useRef<HTMLCanvasElement>(null);
  const go = useRef<((faction: Faction) => void) | null>(null);
  const motes = useRef<Motes | null>(null);
  const zoomed = useRef(near);
  zoomed.current = near;
  const now = useRef(faction);
  now.current = faction;

  useEffect(() => {
    const canvas = land.current!;
    const still = reducedMotion();
    const painter = createPainter(canvas, FRAGMENT);
    const dust = new Motes(air.current!);
    motes.current = dust;
    if (!painter) return;
    const { gl, at, texture } = painter;
    ["anhA", "ganA", "anhB", "ganB"].forEach((name, i) => gl.uniform1i(at(name), i));
    const spots = { crop: at("crop"), shift: at("lech"), look: at("nhin"), time: at("t"), wash: at("k"), zoom: at("zoom"), windA: at("gioA"), windB: at("gioB") };
    let shown: { faction: Faction; images: HTMLImageElement[] } | null = null;
    let washed = 0;
    let asked = 0;
    let gone = false;
    let zoom = 1;
    const look = { x: 0, y: 0, tx: 0, ty: 0 };
    let before = performance.now();

    go.current = (next) => {
      const turn = ++asked;
      void Promise.all([loadImage(`/web/vung_${next}.webp`), loadImage(`/web/vung_${next}_gan.webp`)]).then((images) => {
        if (gone || turn !== asked || shown?.faction === next) return;
        const from = shown ?? { faction: next, images };
        texture(0, from.images[0]!); texture(1, from.images[1]!); texture(2, images[0]!); texture(3, images[1]!);
        gl.uniform1f(spots.windA, WIND[from.faction]);
        gl.uniform1f(spots.windB, WIND[next]);
        washed = shown && !still ? performance.now() : -1e9;
        shown = { faction: next, images };
        dust.become(next);
        canvas.classList.add("on");
      }).catch(() => undefined);
    };
    go.current(now.current);

    const aim = (event: PointerEvent) => { look.tx = event.clientX / innerWidth - 0.5; look.ty = event.clientY / innerHeight - 0.5; };
    const tilt = (event: DeviceOrientationEvent) => {
      if (event.gamma === null || event.beta === null) return;
      look.tx = Math.max(-0.5, Math.min(0.5, event.gamma / 50));
      look.ty = Math.max(-0.5, Math.min(0.5, (event.beta - 45) / 60));
    };
    addEventListener("pointermove", aim, { passive: true });
    addEventListener("deviceorientation", tilt);
    const stop = animate(canvas, () => {
      if (!shown) return;
      const time = performance.now();
      const dt = Math.min(0.1, (time - before) / 1000);
      before = time;
      const ease = still ? 1 : 1 - Math.exp(-dt * 3.2);
      look.x += (look.tx - look.x) * ease;
      look.y += (look.ty - look.y) * ease;
      zoom += ((zoomed.current ? 0.84 : 1) - zoom) * ease;
      const sway = still ? 0 : Math.sin(time / 4200) * 0.012;
      gl.uniform2f(spots.look, look.x * 0.055 + sway, look.y * 0.02);
      gl.uniform1f(spots.time, still ? 0 : (time / 1000) % 1000);
      gl.uniform1f(spots.wash, Math.min(1, (time - washed) / 1000 / WASH));
      gl.uniform1f(spots.zoom, zoom);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      if (!still) dust.draw(dt, look.x);
    }, (w, h) => {
      const density = Math.min(devicePixelRatio, 1.5, 1700 / w);
      canvas.width = Math.round(w * density);
      canvas.height = Math.round(h * density);
      gl.viewport(0, 0, canvas.width, canvas.height);
      const [cx, cy] = cover(w, h, ASPECT);
      gl.uniform2f(spots.crop, cx, cy);
      gl.uniform2f(spots.shift, (1 - cx) / 2, (1 - cy) * 0.8);
      dust.resize(w, h);
    });
    return () => {
      gone = true;
      stop();
      go.current = null;
      removeEventListener("pointermove", aim);
      removeEventListener("deviceorientation", tilt);
    };
  }, []);
  useEffect(() => go.current?.(faction), [faction]);
  useEffect(() => { if (burst) motes.current?.burst(); }, [burst]);
  return (
    <>
      <canvas ref={land} className="land" aria-hidden="true" style={{ backgroundImage: `url(/web/vung_${faction}.webp)` }} />
      <canvas ref={air} className="air" aria-hidden="true" />
    </>
  );
}
