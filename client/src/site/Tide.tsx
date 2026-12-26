import { useEffect, useRef, useState } from "react";
import { NOISE, animate, cover, createPainter, loadImage, reducedMotion } from "./gl.ts";

/**
 * Cảnh mở đầu: nước biển ngập tới cổ năm thủ lĩnh rồi rút dần tới mắt cá.
 * Ảnh dựng bằng art/khoi/trieu_rut_web.py, kèm một ảnh xám ghi độ cao của từng điểm. Máy quay nằm ngang nên từ
 * độ cao đó tính được tia nhìn chạm mặt nước ở đâu, nhờ vậy nước ôm đúng quanh chân từng người.
 * Máy không có WebGL thì chỉ thấy ảnh đã cạn nước.
 */
const SCENES = {
  /** aspect, spread (mét ngang trên mỗi mét xa), horizon (phần khung tính từ mép trên): chép từ MAY trong trieu_rut_web.py. */
  wide: { src: "/web/trieu_ngang", aspect: 16 / 9, spread: 1.02, horizon: 0.69 },
  tall: { src: "/web/trieu_doc", aspect: 9 / 16, spread: 0.5, horizon: 0.6 },
};
const FULL = 1.17;
const EBB = 0.03;
/** Giây nước đứng yên trước khi rút, và giây để rút hết. */
const HOLD = 0.7;
const FALL = 5.2;

const FRAGMENT = `
precision highp float;
varying vec2 s;
uniform sampler2D anh, cao;
uniform vec2 crop, lech;
uniform float t, muc, aspect, spread, horizon;
const float MAY = 1.30;
${NOISE}
float song(vec2 p) { return on(p * vec2(1.1, 2.0) + vec2(t * .22, t * .5)) + .55 * on(p * vec2(2.7, 4.6) - vec2(t * .4, t * -.6)) + .28 * on(p * vec2(6.5, 10.) + vec2(t * .8, t * .9)); }
float docao(vec2 u) { return texture2D(cao, u).r * 6. - .6; }
vec3 mau(vec2 u) { return texture2D(anh, clamp(u, .002, .998)).rgb; }
void main() {
  vec2 u = vec2(s.x, 1. - s.y) * crop + lech;
  vec3 c = mau(u);
  float am = clamp((c.r - c.b) * 1.6, 0., 1.) * smoothstep(.62, .30, abs(u.x - .5) * .9);
  c *= 1. + am * (.07 * sin(t * 7.3) + .05 * sin(t * 12.7 + 1.) + .04 * sin(t * 4.1 + u.x * 6.));
  float dz = (horizon - u.y) * spread / aspect;
  if (dz < -.0006) {
    float xa = (muc - MAY) / dz;
    vec2 P = vec2((u.x - .5) * spread * xa, xa);
    float mo = exp(-max(xa - 6., 0.) * .055);
    float g = song(P);
    float L = muc + (g - .9) * .055 * mo;
    float H = docao(u);
    float uot = smoothstep(L + .018, L - .012, H);
    if (uot > .001) {
      float e = .05;
      vec2 n = vec2(song(P + vec2(e, 0)) - g, song(P + vec2(0, e)) - g) / e * .085 * mix(.35, 1., mo);
      float day = max((H - MAY) / dz - xa, 0.);
      vec2 k = n * .035 * min(day * 3., 1.);
      vec3 duoi = mau(u + vec2(k.x, k.y * .5));
      float duc = 1. - exp(-day * 1.15);
      vec3 nuoc = mix(duoi * vec3(.50, .80, .92), vec3(.012, .070, .115), duc);
      float len = -dz + n.y * .10;
      float D = xa < 8.4 ? 8.4 : mix(12., 40., clamp((xa - 8.4) / 30., 0., 1.));
      float cv = L + max(D - xa, 0.) * abs(len);
      vec2 r = vec2(u.x + n.x * .055, horizon - (cv - MAY) / D * aspect / spread);
      vec3 guong = mau(r) * vec3(.86, .95, 1.05);
      float cosg = abs(dz) / sqrt(1. + dz * dz) + n.y * .12;
      float F = .05 + .95 * pow(1. - clamp(cosg, 0., 1.), 5.);
      nuoc = mix(nuoc, guong, clamp(F, 0., .92));
      float lap = pow(clamp(n.y * 2.1 + .30 - abs(u.x - .5 + n.x * .12) * 2.6 / crop.x * .8, 0., 1.), 3.);
      nuoc += vec3(.62, .78, .95) * lap * .75;
      float bot = smoothstep(.16, .0, day * abs(dz) * 2.2) * smoothstep(.45, .9, on(P * 9. + t * .6) + .35 * g);
      nuoc += vec3(.55, .70, .78) * bot * .42 * mo;
      c = mix(c, nuoc, uot);
    } else c *= mix(1., .80, smoothstep(.30, .0, H - L) * step(H, 1.2));
  }
  gl_FragColor = vec4(c, 1.);
}`;

export interface TideProps {
  /** Nước rút tới đâu: 0 ngập ngực, 1 cạn. Không truyền thì tự rút dần khi mở trang. */
  ebb?: number;
}

function start(canvas: HTMLCanvasElement, scene: (typeof SCENES)["wide"], images: HTMLImageElement[], wanted: { current: number | undefined }): (() => void) | null {
  const painter = createPainter(canvas, FRAGMENT);
  if (!painter) return null;
  const { gl, at, texture } = painter;
  images.forEach((image, i) => texture(i, image));
  gl.uniform1i(at("anh"), 0);
  gl.uniform1i(at("cao"), 1);
  gl.uniform1f(at("aspect"), scene.aspect);
  gl.uniform1f(at("spread"), scene.spread);
  gl.uniform1f(at("horizon"), scene.horizon);
  const [crop, shift, time, level] = [at("crop"), at("lech"), at("t"), at("muc")];
  const still = reducedMotion();
  const began = performance.now();
  let gone = wanted.current ?? 0;
  let before = 0;
  const draw = () => {
    const seconds = still ? HOLD + FALL : (performance.now() - began) / 1000;
    if (wanted.current === undefined) {
      const k = Math.min(1, Math.max(0, (seconds - HOLD) / FALL));
      gone = k * k * k * (k * (k * 6 - 15) + 10);
    } else {
      gone += (wanted.current - gone) * (still ? 1 : 1 - Math.exp((before - seconds) * 1.9));
    }
    before = seconds;
    gl.uniform1f(time, seconds + 20);
    gl.uniform1f(level, FULL + (EBB - FULL) * gone + Math.sin(seconds * 0.55) * 0.028);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };
  return animate(canvas, draw, (w, h) => {
    const density = Math.min(devicePixelRatio, 1.5, 1700 / w);
    canvas.width = Math.round(w * density);
    canvas.height = Math.round(h * density);
    gl.viewport(0, 0, canvas.width, canvas.height);
    const [cx, cy] = cover(w, h, scene.aspect);
    gl.uniform2f(crop, cx, cy);
    // Giữ mép dưới để luôn thấy chân người và mặt nước.
    gl.uniform2f(shift, (1 - cx) / 2, (1 - cy) * 0.8);
  }, still && wanted.current === undefined);
}

export function Tide({ ebb }: TideProps) {
  const wanted = useRef(ebb);
  wanted.current = ebb;
  const [tall, setTall] = useState(() => matchMedia("(max-aspect-ratio: 1/1)").matches);
  /** Chưa biết có chạy được không thì để nền tối, kẻo ảnh cạn nước hiện ra trước rồi nước mới ập vào. */
  const [show, setShow] = useState<"" | "live" | "still">("");
  const canvas = useRef<HTMLCanvasElement>(null);
  const scene = tall ? SCENES.tall : SCENES.wide;
  useEffect(() => {
    const query = matchMedia("(max-aspect-ratio: 1/1)");
    const change = () => setTall(query.matches);
    query.addEventListener("change", change);
    return () => query.removeEventListener("change", change);
  }, []);
  useEffect(() => {
    let stop: (() => void) | null = null;
    let left = false;
    setShow("");
    Promise.all([loadImage(`${scene.src}.webp`), loadImage(`${scene.src}_cao.png`)]).then((images) => {
      if (left || !canvas.current) return;
      stop = start(canvas.current, scene, images, wanted);
      setShow(stop ? "live" : "still");
    }, () => setShow("still"));
    return () => { left = true; stop?.(); };
  }, [scene]);
  return (
    <div className={`tide ${show}`} aria-hidden="true">
      <img src={`${scene.src}.webp`} alt="" fetchPriority="high" />
      <canvas key={scene.src} ref={canvas} />
    </div>
  );
}
