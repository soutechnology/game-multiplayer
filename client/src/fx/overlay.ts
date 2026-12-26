import type { Texture } from "pixi.js";
import { EffectQueue, type Effect, type PlayOptions } from "./effects.ts";
import { lively, quality } from "./quality.ts";

interface Point { x: number; y: number }
interface Spark extends Point { vx: number; vy: number; fall: number; born: number; life: number; size: number; color: string }
interface Flight { image: HTMLImageElement; from: Point; to: Point; bend: number; start: number; ms: number; size: number; landed: () => void }

const GOLD = ["#fff3c4", "#ffd76a", "#ffb347", "#ff8a3c"];
/** Quá chừng này thì thôi sinh thêm. */
const SPARKS = 260;
const rand = (a: number, b: number) => a + Math.random() * (b - a);

/** Vị trí trên đường cong từ from tới to. k chạy từ 0 tới 1, bend là độ võng sang bên. */
export function onArc(from: Point, to: Point, bend: number, k: number): Point {
  const [dx, dy] = [to.x - from.x, to.y - from.y];
  const swell = Math.sin(Math.PI * k) * bend;
  return { x: from.x + dx * k - dy * swell, y: from.y + dy * k + dx * swell };
}

/**
 * Lớp vẽ trong suốt nằm trên mọi nút bấm và cửa sổ. Vẽ bằng canvas 2D nên không tốn thêm một ngữ cảnh card đồ họa,
 * và dùng chung hình với bản đồ. Không có gì để vẽ thì dừng hẳn.
 */
export class EffectOverlay {
  private readonly canvas = document.createElement("canvas");
  private readonly pen = this.canvas.getContext("2d");
  private readonly queue = new EffectQueue();
  private readonly sparks: Spark[] = [];
  private readonly flights = new Set<Flight>();
  private running = 0;
  private last = 0;
  private ratio = 1;

  constructor(host: HTMLElement) {
    this.canvas.className = "fx";
    this.canvas.hidden = true;
    host.appendChild(this.canvas);
  }

  /** Tọa độ tính theo màn hình. */
  play(name: Effect, x: number, y: number, options: PlayOptions = {}): void {
    this.queue.add(name, x, y, options);
    this.wake();
  }

  /** Tàn sáng bắn quanh một điểm. spread: bắn xa chừng bao nhiêu điểm. */
  burst(x: number, y: number, count: number, spread: number, colors: readonly string[] = GOLD): void {
    if (!lively()) return;
    const many = Math.min(Math.ceil(count * quality.budget.rich), SPARKS - this.sparks.length);
    const now = performance.now();
    for (let i = 0; i < many; i++) {
      const [turn, force] = [rand(0, Math.PI * 2), rand(0.35, 1) * spread * 2.6];
      this.sparks.push({ x, y, vx: Math.cos(turn) * force, vy: Math.sin(turn) * force - spread * 0.9, fall: spread * 5, born: now, life: rand(420, 980), size: rand(1.4, 3.6), color: colors[i % colors.length]! });
    }
    this.wake();
  }

  /** Các biểu tượng bay từ một chỗ về ô trên thanh tài nguyên. landed gọi mỗi lần một cái tới nơi. */
  fly(src: string, from: Point, to: Point, count: number, landed: (last: boolean) => void): void {
    if (!lively()) return landed(true);
    const image = new Image();
    image.src = src;
    const now = performance.now();
    for (let i = 0; i < count; i++) {
      const start = { x: from.x + rand(-34, 34), y: from.y + rand(-26, 26) };
      this.flights.add({ image, from: start, to, bend: rand(-0.32, 0.32), start: now + i * 65, ms: rand(620, 820), size: rand(26, 36), landed: () => landed(i === count - 1) });
    }
    this.wake();
  }

  destroy(): void {
    cancelAnimationFrame(this.running);
    this.running = 0;
    this.queue.clear();
    this.canvas.remove();
  }

  private wake(): void {
    if (this.running || !this.pen) return;
    this.canvas.hidden = false;
    this.last = performance.now();
    this.running = requestAnimationFrame(this.frame);
  }

  private readonly frame = (): void => {
    const { canvas, pen } = this;
    if (!pen) return;
    const [w, h] = [canvas.clientWidth, canvas.clientHeight];
    this.ratio = Math.min(devicePixelRatio, quality.budget.resolution);
    const [pw, ph] = [Math.round(w * this.ratio), Math.round(h * this.ratio)];
    if (canvas.width !== pw || canvas.height !== ph) [canvas.width, canvas.height] = [pw, ph];
    const now = performance.now();
    const dt = Math.min(0.05, (now - this.last) / 1_000);
    this.last = now;
    pen.setTransform(this.ratio, 0, 0, this.ratio, 0, 0);
    pen.clearRect(0, 0, w, h);
    pen.globalCompositeOperation = "source-over";
    this.queue.step(now, ({ x, y, size, flip }, texture, alpha) => this.stamp(texture, x, y, size, flip, alpha));
    this.drawFlights(pen, now);
    pen.globalCompositeOperation = "lighter";
    this.drawSparks(pen, now, dt);
    pen.globalAlpha = 1;
    if (this.queue.playing.size || this.sparks.length || this.flights.size) {
      this.running = requestAnimationFrame(this.frame);
      return;
    }
    this.running = 0;
    canvas.hidden = true;
    // Khung vẽ to bằng màn hình cũng tốn vài MB, lúc rảnh thì trả lại.
    canvas.width = canvas.height = 1;
  };

  private stamp({ frame, source }: Texture, x: number, y: number, size: number, flip: boolean, alpha: number): void {
    const { pen } = this;
    if (!pen || !source.resource) return;
    const k = source.resolution;
    pen.save();
    pen.translate(x, y);
    if (flip) pen.scale(-1, 1);
    pen.globalAlpha = alpha;
    pen.drawImage(source.resource as ImageBitmap, frame.x * k, frame.y * k, frame.width * k, frame.height * k, -size / 2, -size / 2, size, size);
    pen.restore();
  }

  private drawFlights(pen: CanvasRenderingContext2D, now: number): void {
    for (const flight of this.flights) {
      const at = (now - flight.start) / flight.ms;
      if (at < 0) continue;
      if (at >= 1) {
        this.flights.delete(flight);
        this.burst(flight.to.x, flight.to.y, 7, 26);
        flight.landed();
        continue;
      }
      // Bật ra chậm rồi lao nhanh về đích.
      const k = at * at * (3 - 2 * at) * (0.55 + 0.45 * at);
      const { x, y } = onArc(flight.from, flight.to, flight.bend, k);
      const size = flight.size * (at < 0.2 ? 0.4 + at * 4.2 : 1.24 - at * 0.5);
      pen.globalAlpha = 1;
      if (flight.image.complete && flight.image.naturalWidth) pen.drawImage(flight.image, x - size / 2, y - size / 2, size, size);
      if (this.sparks.length < SPARKS && Math.random() < 0.55 * quality.budget.rich) {
        this.sparks.push({ x, y, vx: rand(-22, 22), vy: rand(-18, 18), fall: 30, born: now, life: rand(260, 520), size: rand(1.2, 2.6), color: GOLD[Math.floor(rand(0, GOLD.length))]! });
      }
    }
  }

  private drawSparks(pen: CanvasRenderingContext2D, now: number, dt: number): void {
    for (let i = this.sparks.length - 1; i >= 0; i--) {
      const s = this.sparks[i]!;
      const age = (now - s.born) / s.life;
      if (age >= 1) {
        this.sparks[i] = this.sparks.at(-1)!;
        this.sparks.pop();
        continue;
      }
      s.vx *= 1 - 1.8 * dt;
      s.vy += s.fall * dt;
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      pen.fillStyle = s.color;
      // Lõi sáng và quầng mờ, rẻ hơn nhiều so với đổ bóng của canvas.
      for (const [grow, alpha] of [[2.6, 0.2], [1, 1]] as const) {
        pen.globalAlpha = (1 - age) * alpha;
        pen.beginPath();
        pen.arc(s.x, s.y, s.size * grow * (1 - age * 0.5), 0, Math.PI * 2);
        pen.fill();
      }
    }
  }
}
