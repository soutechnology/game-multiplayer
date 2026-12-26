import { useEffect, useRef, useState, type ReactNode } from "react";
import type { Faction } from "@game/shared";
import { Air } from "./Air.tsx";
import { NOISE, animate, cover, createPainter, loadImage, reducedMotion } from "./gl.ts";

/**
 * Chiến trường lúc trời giông sau trang giới thiệu và bảng ghi danh: trời với đoàn quân là hai lớp ảnh dựng sẵn, mã vẽ
 * làm mây cuộn, cờ bay, khói trôi, lửa chân trời bập bùng và dời từng lớp theo chuột. Tệp mo_dau_so ghi mỗi điểm gần
 * tới đâu (đỏ) và nằm ở đâu trên lá cờ (lục).
 */
const ASPECT = 16 / 10;

const FRAGMENT = `
precision highp float;
varying vec2 s;
uniform sampler2D troi, quan, so;
uniform vec2 crop, lech, chuot;
uniform float t, tile, thu, loe;
${NOISE}
float fbm(vec2 p) { float a = .5, v = 0.; for (int i = 0; i < 4; i++) { v += a * on(p); p = p * 2.03 + vec2(17.3, 9.1); a *= .5; } return v; }
void main() {
  vec2 m = vec2(s.x, 1. - s.y);
  vec2 u = clamp((m * crop + lech - vec2(.44, .52)) / thu + vec2(.44, .52), .001, .999);
  vec2 n = texture2D(so, u).rg;
  u += chuot * (.25 + n.r) * .012;
  vec2 k = texture2D(so, u).rg;
  float f = k.g * k.g, pha = k.g * 8.5 - t * 4.2 + u.x * 9.;
  vec4 q = texture2D(quan, u + vec2(sin(pha * .7) * .003, sin(pha) * .0068) * f);
  q.rgb *= 1. + cos(pha) * .22 * sqrt(f);
  vec2 v = (u - .5) / 1.12 + .5 + vec2(sin(t * .04) * .05, 0.) + chuot * .002;
  v += (vec2(on(v * 6. + t * .07), on(v * 6. + 9. - t * .06)) - .5) * .022;
  vec3 c = texture2D(troi, v).rgb;
  // Lửa ở chân trời bập bùng, thỉnh thoảng chớp loé trong mây.
  float lua = .85 + .15 * on(vec2(t * 2.3, 3.)) + .10 * on(vec2(t * 7., 8.));
  float r = length((u - vec2(.44, .50)) * vec2(1.6, 1.));
  c *= mix(1., lua, exp(-r * 2.));
  float gio = floor(t * .16), chop = step(.45, bam(vec2(gio, 4.))) * exp(-fract(t * .16) * 26.) * (.6 + .4 * sin(t * 60.));
  c += vec3(.55, .66, .95) * chop * smoothstep(.45, .02, u.y) * (.25 + fbm(u * vec2(5., 9.) + gio));
  float khoi1 = fbm(vec2(u.x * 3.2 - t * .045, u.y * 5. + t * .03));
  c = mix(c, mix(vec3(.10, .10, .13), vec3(.72, .34, .14), exp(-r * 2.6)), smoothstep(.42, .85, khoi1) * smoothstep(.2, .55, u.y) * .75);
  c = q.rgb + c * (1. - q.a);
  c += vec3(1., .50, .18) * exp(-r * 3.4) * .22 * lua;
  // Khói sát đất trước đoàn quân.
  float khoi2 = fbm(vec2(u.x * 2.6 - t * .09, u.y * 6. + t * .02 + 5.));
  c = mix(c, mix(vec3(.09, .08, .10), vec3(.46, .22, .11), exp(-r * 1.9)), smoothstep(.38, .80, khoi2) * smoothstep(.52, .85, u.y) * .8);
  c = mix(c, vec3(1., .72, .38), loe);
  gl_FragColor = vec4(c, 1.);
}`;

const LAYERS = ["troi", "quan", "so"] as const;
const FILES: Record<(typeof LAYERS)[number], string> = { troi: "troi.webp", quan: "quan.webp", so: "so.png" };

/** `charge` là lúc vào game: máy quay lao tới đoàn quân. `children` là đội hình tướng đứng trước cảnh. */
export function Battlefield({ charge, air, children }: { charge: boolean; air: Faction; children: ReactNode }) {
  const charging = useRef(charge);
  charging.current = charge;
  const frame = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const [live, setLive] = useState(false);
  useEffect(() => {
    if (reducedMotion()) return;
    let stop: (() => void) | undefined;
    let left = false;
    const mouse = { x: 0, y: 0, atX: 0, atY: 0 };
    const move = (e: PointerEvent) => { if (e.pointerType === "mouse") { mouse.x = e.clientX / innerWidth - 0.5; mouse.y = e.clientY / innerHeight - 0.5; } };
    addEventListener("pointermove", move);
    Promise.all(LAYERS.map((l) => loadImage(`/web/mo_dau_${FILES[l]}`))).then((images) => {
      if (left || !canvas.current) return;
      const painter = createPainter(canvas.current, FRAGMENT);
      if (!painter) return;
      const { gl, at, texture } = painter;
      images.forEach((image, i) => { texture(i, image, LAYERS[i] === "quan"); gl.uniform1i(at(LAYERS[i]!), i); });
      const u = Object.fromEntries(["crop", "lech", "chuot", "t", "tile", "thu", "loe"].map((n) => [n, at(n)]));
      const began = performance.now();
      let [before, frames, zoom, flash] = [0, 0, 1.16, 0];
      const draw = () => {
        const seconds = (performance.now() - began) / 1000;
        // Máy yếu vẽ dưới 5 hình mỗi giây thì trở về ảnh tĩnh.
        if (++frames === 8 && seconds > 1.6) { stop?.(); setLive(false); return; }
        const dt = Math.min(0.1, seconds - before);
        before = seconds;
        const k = 1 - Math.exp(-dt * 2.6);
        zoom += ((charging.current ? 1.9 : 1.03) - zoom) * k;
        flash += ((charging.current ? 1 : 0) - flash) * k;
        mouse.atX += (mouse.x - mouse.atX) * k;
        mouse.atY += (mouse.y - mouse.atY) * k;
        frame.current?.style.setProperty("--nhin", mouse.atX.toFixed(4));
        gl.uniform1f(u.t!, seconds + 40);
        gl.uniform2f(u.chuot!, mouse.atX, mouse.atY);
        gl.uniform1f(u.thu!, zoom + Math.sin(seconds * 0.21) * 0.012);
        gl.uniform1f(u.loe!, flash);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
      };
      stop = animate(canvas.current, draw, (w, h) => {
        const density = Math.min(devicePixelRatio, 1.5, 1600 / w);
        canvas.current!.width = Math.round(w * density);
        canvas.current!.height = Math.round(h * density);
        gl.viewport(0, 0, canvas.current!.width, canvas.current!.height);
        const [cx, cy] = cover(w, h, ASPECT);
        gl.uniform2f(u.crop!, cx, cy);
        gl.uniform2f(u.lech!, (1 - cx) / 2, (1 - cy) * 0.5);
        gl.uniform1f(u.tile!, w / h);
      });
      setLive(true);
    }).catch(() => undefined);
    return () => { left = true; stop?.(); removeEventListener("pointermove", move); };
  }, []);
  return (
    <div ref={frame} className={`field-of-war ${live ? "live" : ""} ${charge ? "charge" : ""}`} aria-hidden="true">
      <canvas ref={canvas} />
      {children}
      <Air faction={air} />
    </div>
  );
}
