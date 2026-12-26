import type { Faction } from "@game/shared";

/** Đổi điểm trong cảnh (mét) ra điểm trên màn hình, kèm số điểm ảnh cho một mét ở khoảng cách đó. */
type Project = (x: number, y: number, z: number) => [number, number, number] | null;

const COLOR: Record<Faction, string> = { lam_uoc: "110,230,140", thach_tran: "190,150,255", hai_dang: "110,210,255", ky_nguyen: "255,130,150", sa_lu: "255,205,80" };
/** Mười chậu lửa dọc đường đá, đúng chỗ đặt trong binh_minh_web.py. */
const FIRES = [21.5, 14.5, 8, 2.2, -3.4].flatMap((z) => [-2.75, 2.75].map((x) => [x, 2.12, z] as const));
const PUFFS = 15;
const random = (a: number, b: number) => a + Math.random() * (b - a);

function puff(core: string, edge: string): HTMLCanvasElement {
  const sprite = document.createElement("canvas");
  sprite.width = sprite.height = 64;
  const pen = sprite.getContext("2d")!;
  const paint = pen.createRadialGradient(32, 34, 0, 32, 32, 32);
  paint.addColorStop(0, `rgba(${core},1)`);
  paint.addColorStop(0.5, `rgba(${edge},.9)`);
  paint.addColorStop(1, `rgba(${edge},0)`);
  pen.fillStyle = paint;
  pen.fillRect(0, 0, 64, 64);
  return sprite;
}

interface Spark { x: number; y: number; vx: number; vy: number; life: number; full: number; size: number; color: string; heavy: number }
interface Gull { turn: number; speed: number; radius: number; x: number; y: number; z: number; beat: number; size: number }

/** Chim biển, tàn lửa, bụi nước và pháo màu phe, vẽ đè lên cảnh. */
export class Life {
  private readonly pen: CanvasRenderingContext2D;
  private sparks: Spark[] = [];
  private lit = 0;
  private readonly puffs = [["255,250,190", "255,190,50"], ["255,205,80", "255,120,16"], ["255,130,30", "235,50,8"]].map(([core, edge]) => puff(core!, edge!));
  private w = 1;
  private h = 1;
  private readonly gulls: Gull[] = Array.from({ length: 11 }, (_, i) => ({ turn: random(0, 6.3), speed: random(0.16, 0.3) * (i % 3 ? 1 : -1), radius: random(5, 15), x: random(-12, 12), y: random(9, 17), z: random(12, 40), beat: random(0, 6), size: random(0.75, 1.15) }));

  private readonly canvas: HTMLCanvasElement;

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    this.pen = canvas.getContext("2d")!;
  }

  resize(w: number, h: number): void {
    const density = Math.min(devicePixelRatio, 1.5);
    this.w = w;
    this.h = h;
    this.canvas.width = w * density;
    this.canvas.height = h * density;
    this.pen.setTransform(density, 0, 0, density, 0, 0);
  }

  /** Pháo nước và ánh màu phe bung lên từ dưới màn hình. */
  cheer(faction: Faction): void {
    for (let i = 0; i < 90; i++) this.add({ x: this.w * random(0.1, 0.9), y: this.h + 10, vx: random(-90, 90), vy: -random(0.7, 1.5) * this.h, size: random(2, 6), full: random(0.9, 1.7), color: i % 4 ? COLOR[faction] : "255,255,255", heavy: this.h * 1.5 });
  }

  private add(spark: Omit<Spark, "life">): void { if (this.sparks.length < 420) this.sparks.push({ ...spark, life: spark.full }); }

  draw(dt: number, seconds: number, wave: number, level: number, project: Project): void {
    const { pen, w, h } = this;
    pen.clearRect(0, 0, w, h);
    if (wave > -0.1 && wave < 1.15) {
      for (let i = 0; i < 9; i++) this.add({ x: random(0, w), y: wave * h, vx: random(-160, 160), vy: random(-420, 60), size: random(1.5, 6), full: random(0.5, 1.2), color: "255,255,255", heavy: 900 });
    }
    /** Chậu lửa nhô khỏi mặt nước thì bùng lên. */
    this.lit = Math.min(1, Math.max(0, this.lit + (level < 1.75 ? dt * 1.6 : -dt * 4)));
    const lit = this.lit * (1.6 - 0.6 * this.lit);
    if (lit > 0) for (const [x, y, z] of FIRES) {
      const at = project(x, y, z);
      if (!at) continue;
      const [px, py, m] = at;
      const glow = m * (1.5 + 0.12 * Math.sin(seconds * 11 + z));
      const light = pen.createRadialGradient(px, py - 0.4 * m, 0, px, py - 0.4 * m, glow);
      light.addColorStop(0, `rgba(255,170,60,${(0.3 * lit).toFixed(2)})`);
      light.addColorStop(1, "rgba(255,140,30,0)");
      pen.globalCompositeOperation = "lighter";
      pen.fillStyle = light;
      pen.fillRect(px - glow, py - 0.4 * m - glow, glow * 2, glow * 2);
      pen.globalCompositeOperation = "source-over";
      this.flame(px, py, m * 0.92 * lit, seconds, z * 0.37 + x);
      if (Math.random() < dt * 7) this.add({ x: px + random(-0.15, 0.15) * m, y: py - 0.7 * m, vx: random(-10, 26), vy: -random(0.7, 1.7) * m, size: Math.max(1.2, 0.035 * m), full: random(0.7, 1.6), color: "255,180,70", heavy: 0 });
    }
    pen.globalCompositeOperation = "source-over";
    for (const g of this.gulls) this.gull(g, dt, wave * h, project);
    this.sparks = this.sparks.filter((p) => (p.life -= dt) > 0);
    for (const p of this.sparks) {
      p.vy += p.heavy * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      const k = p.life / p.full;
      pen.fillStyle = `rgba(${p.color},${Math.min(1, k * 1.6).toFixed(2)})`;
      pen.beginPath();
      pen.arc(p.x, p.y, p.size * (0.4 + 0.6 * k), 0, 6.3);
      pen.fill();
    }
  }

  /** Một ngọn lửa là nhiều cụm lửa nhỏ nối nhau bốc lên, càng cao càng bé và đỏ. */
  private flame(x: number, y: number, size: number, seconds: number, seed: number): void {
    const { pen } = this;
    for (let i = 0; i < PUFFS; i++) {
      const k = (seconds * 1.5 + i / PUFFS + seed) % 1;
      const side = Math.sin(i * 12.9 + seed * 7) * 0.17 * (1 - k * 0.6) + Math.sin(seconds * 6 + k * 5 + seed) * 0.09 * k;
      const r = size * (0.34 - 0.27 * k) * (0.7 + 0.3 * Math.sin(k * 3.14));
      pen.globalAlpha = Math.min(1, k * 6) * (1 - k) ** 0.5;
      pen.drawImage(this.puffs[Math.min(2, Math.floor(k * 3.2))]!, x + side * size - r, y - size * (0.05 + 1.15 * k) - r, r * 2, r * 2);
    }
    pen.globalAlpha = 1;
  }

  private gull(g: Gull, dt: number, sea: number, project: Project): void {
    g.turn += g.speed * dt;
    g.beat += dt * 7;
    const at = project(g.x + Math.cos(g.turn) * g.radius, g.y + Math.sin(g.turn * 1.7), g.z + Math.sin(g.turn) * g.radius * 0.6);
    if (!at) return;
    const [x, y, m] = at;
    if (y > sea) return;
    const s = m * g.size;
    /** Vỗ cánh từng hồi rồi dang cánh lượn. */
    const flap = Math.sin(g.beat) * Math.max(0, Math.sin(g.beat * 0.13)) * 0.55 + 0.16;
    const way = -Math.sin(g.turn) * Math.sign(g.speed) > 0 ? 1 : -1;
    const { pen } = this;
    pen.save();
    pen.translate(x, y);
    pen.rotate(way * 0.12 * Math.cos(g.turn));
    for (const side of [-1, 1]) {
      pen.beginPath();
      pen.moveTo(-0.10 * s * way, 0);
      pen.quadraticCurveTo(side * 0.45 * s, -flap * s - 0.12 * s, side * 1.05 * s, -flap * 0.45 * s);
      pen.quadraticCurveTo(side * 0.5 * s, -flap * 0.7 * s + 0.08 * s, 0.10 * s * way, 0.07 * s);
      pen.fillStyle = side === way ? "#fdfefe" : "#d5e2ee";
      pen.fill();
      pen.beginPath();
      pen.moveTo(side * 0.86 * s, -flap * 0.62 * s - 0.03 * s);
      pen.lineTo(side * 1.05 * s, -flap * 0.45 * s);
      pen.lineTo(side * 0.84 * s, -flap * 0.55 * s + 0.03 * s);
      pen.fillStyle = "#4b5b70";
      pen.fill();
    }
    pen.beginPath();
    pen.ellipse(0, 0.02 * s, 0.3 * s, 0.075 * s, 0, 0, 6.3);
    pen.fillStyle = "#ffffff";
    pen.fill();
    pen.beginPath();
    pen.moveTo(way * 0.28 * s, 0);
    pen.lineTo(way * 0.4 * s, 0.03 * s);
    pen.lineTo(way * 0.27 * s, 0.05 * s);
    pen.fillStyle = "#ffab2e";
    pen.fill();
    pen.restore();
  }
}
