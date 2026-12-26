import type { Faction } from "@game/shared";

/** wind: điểm ảnh mỗi giây theo chiều ngang. rise: dương là bay lên. glow: hạt tự sáng. shape: hình của hạt. */
interface Kind { count: number; colors: readonly string[]; size: [number, number]; wind: [number, number]; rise: [number, number]; sway: number; glow?: true; shape: "leaf" | "dot" | "streak" | "shard" }

const EMBER: Kind = { count: 16, colors: ["#ffb347", "#ff8a2a"], size: [1.2, 2.8], wind: [-6, 26], rise: [26, 70], sway: 16, glow: true, shape: "dot" };
const AIR: Record<Faction, readonly Kind[]> = {
  lam_uoc: [
    { count: 20, colors: ["#5e9c4a", "#8cc26a", "#3f7a3e", "#c9b45a"], size: [6, 13], wind: [-34, -10], rise: [-52, -24], sway: 34, shape: "leaf" },
    { count: 16, colors: ["#7dffb0", "#c8ff8a"], size: [1.4, 2.6], wind: [-10, 10], rise: [-8, 12], sway: 26, glow: true, shape: "dot" },
  ],
  thach_tran: [
    { count: 18, colors: ["#b79bff", "#8f6df0", "#ffb06a"], size: [3, 7], wind: [-8, 8], rise: [10, 34], sway: 10, glow: true, shape: "shard" },
    { count: 14, colors: ["#6f5d52", "#8a7668", "#4f4550"], size: [3, 8], wind: [-8, 10], rise: [12, 40], sway: 8, shape: "shard" },
    { count: 26, colors: ["#a39bb8"], size: [0.8, 1.8], wind: [12, 40], rise: [-10, 6], sway: 8, shape: "dot" }, EMBER,
  ],
  hai_dang: [
    { count: 44, colors: ["#bfe6ff", "#8cc8f0", "#ffffff"], size: [0.8, 2.4], wind: [-60, -18], rise: [-6, 26], sway: 14, shape: "dot" }, EMBER,
  ],
  ky_nguyen: [
    { count: 34, colors: ["#e6cd8a", "#cdb06a"], size: [5, 12], wind: [90, 210], rise: [-14, 18], sway: 18, shape: "streak" },
    { count: 10, colors: ["#e8506e", "#b8304e"], size: [6, 11], wind: [80, 150], rise: [-26, 10], sway: 36, shape: "leaf" }, EMBER,
  ],
  sa_lu: [
    { count: 60, colors: ["#e8c078", "#caa05a", "#f4dba0"], size: [6, 22], wind: [220, 430], rise: [-10, 10], sway: 6, shape: "streak" }, EMBER,
  ],
};
const FLASH: Record<Faction, string> = { lam_uoc: "#8dffa6", thach_tran: "#b79bff", hai_dang: "#8fd6ff", ky_nguyen: "#ff7a94", sa_lu: "#ffd060" };

interface Mote { kind: Kind; x: number; y: number; size: number; color: string; wind: number; rise: number; phase: number; depth: number; life?: number; vx?: number; vy?: number }
/** Cảnh nhìn gần: hạt to và dày hơn, chùm tia bắn ra ở chỗ `feet`, quầng sáng để cảnh tự vẽ sau chân tướng. */
interface Close { feet: (width: number, height: number) => [number, number]; amount: number; scale: number }
const between = ([a, b]: readonly [number, number]) => a + Math.random() * (b - a);

/** Hạt bay trong gió của từng vùng, và chùm tia bắn ra khi thủ lĩnh ra mặt. */
export class Motes {
  private readonly pen: CanvasRenderingContext2D | null;
  private readonly canvas: HTMLCanvasElement;
  private width = 0;
  private height = 0;
  private faction: Faction | null = null;
  private motes: Mote[] = [];
  private time = 0;
  /** 1 lúc vừa bắn, giảm dần về 0. */
  private flash = 0;

  private readonly close: Close | undefined;

  constructor(canvas: HTMLCanvasElement, close?: Close) {
    this.canvas = canvas;
    this.close = close;
    this.pen = canvas.getContext("2d");
  }

  resize(width: number, height: number): void {
    const density = Math.min(devicePixelRatio, 1.5);
    this.canvas.width = Math.round(width * density);
    this.canvas.height = Math.round(height * density);
    this.pen?.setTransform(density, 0, 0, density, 0, 0);
    [this.width, this.height] = [width, height];
    if (this.faction) this.become(this.faction);
  }

  become(faction: Faction): void {
    this.faction = faction;
    const share = Math.min(1, Math.max(0.5, this.width / 1100)) * (this.close?.amount ?? 1);
    this.motes = AIR[faction].flatMap((kind) => Array.from({ length: Math.round(kind.count * share) }, () => this.birth(kind)));
  }

  /** Nơi thủ lĩnh đứng: nửa phải trên màn ngang, giữa trên màn dọc. */
  private stage(): [number, number] {
    if (this.close) return this.close.feet(this.width, this.height);
    return this.width > 820 ? [this.width * 0.71, this.height * 0.86] : [this.width * 0.5, Math.min(this.height, innerHeight) * 0.58];
  }

  burst(): void {
    if (!this.faction) return;
    this.flash = this.close ? 0 : 1;
    const [x, y] = this.stage();
    const kind = AIR[this.faction][0]!;
    for (let i = 0; i < 46; i++) {
      const a = Math.PI + (i / 46) * Math.PI + (Math.random() - 0.5) * 0.3;
      const speed = 180 + Math.random() * 420;
      this.motes.push({ ...this.birth(i % 3 ? kind : EMBER), x: x + Math.cos(a) * 60, y: y + Math.sin(a) * 20, life: 1, vx: Math.cos(a) * speed, vy: Math.sin(a) * speed * 0.75 });
    }
  }

  private birth(kind: Kind): Mote {
    const depth = 0.5 + Math.random() * 0.9;
    return {
      kind, depth, x: Math.random() * this.width, y: Math.random() * this.height, size: between(kind.size) * depth * (this.close?.scale ?? 1),
      color: kind.colors[Math.floor(Math.random() * kind.colors.length)]!, wind: between(kind.wind) * depth, rise: between(kind.rise) * depth, phase: Math.random() * 6.28,
    };
  }

  draw(dt: number, look: number): void {
    const { pen, width, height } = this;
    if (!pen || !this.faction) return;
    this.time += dt;
    pen.clearRect(0, 0, width, height);
    if (this.flash > 0.01) {
      this.flash *= Math.exp(-dt * 3.4);
      const [x, y] = this.stage();
      const reach = (1.15 - this.flash) * Math.min(width, 900) * 0.62;
      pen.globalCompositeOperation = "lighter";
      pen.globalAlpha = this.flash * 0.8;
      pen.strokeStyle = FLASH[this.faction];
      pen.lineWidth = 16 * this.flash + 1;
      pen.beginPath();
      pen.ellipse(x, y, reach, reach * 0.2, 0, 0, 6.284);
      pen.stroke();
    }
    this.motes = this.motes.filter((m) => m.life === undefined || m.life > 0.03);
    for (const m of this.motes) {
      const t = this.time + m.phase;
      let alpha = m.kind.glow ? 0.45 + 0.45 * Math.sin(t * 2.6 + m.phase * 5) : 0.8;
      if (m.life !== undefined) {
        m.life *= Math.exp(-dt * 1.9);
        m.vx! *= Math.exp(-dt * 2.4);
        m.vy! = m.vy! * Math.exp(-dt * 2.4) + 60 * dt;
        m.x += m.vx! * dt;
        m.y += m.vy! * dt;
        alpha = m.life;
      } else {
        const gust = 1 + 0.5 * Math.sin(this.time * 0.6) * (m.kind.shape === "streak" ? 1 : 0.4);
        m.x += (m.wind * gust + Math.sin(t * 1.3) * m.kind.sway * 0.5) * dt;
        m.y += (-m.rise + Math.cos(t * 1.7) * m.kind.sway * 0.5) * dt;
        if (m.x < -30) m.x = width + 25; else if (m.x > width + 30) m.x = -25;
        if (m.y < -30) m.y = height + 25; else if (m.y > height + 30) m.y = -25;
      }
      this.shape(pen, m, m.x - look * 60 * m.depth, t, alpha);
    }
    pen.globalAlpha = 1;
  }

  private shape(pen: CanvasRenderingContext2D, m: Mote, x: number, t: number, alpha: number): void {
    const { size } = m;
    pen.globalCompositeOperation = m.kind.glow ? "lighter" : "source-over";
    pen.globalAlpha = Math.max(0, alpha);
    pen.fillStyle = m.color;
    pen.beginPath();
    switch (m.kind.shape) {
      case "dot":
        pen.arc(x, m.y, size, 0, 6.284);
        pen.fill();
        if (m.kind.glow) for (const [far, dim] of [[1.8, 0.3], [2.8, 0.5], [4, 0.6]] as const) { pen.globalAlpha *= dim; pen.beginPath(); pen.arc(x, m.y, size * far, 0, 6.284); pen.fill(); }
        return;
      case "streak":
        pen.globalAlpha *= 0.55;
        pen.ellipse(x, m.y, size, Math.max(0.5, size * 0.055), Math.sin(t) * 0.08, 0, 6.284);
        pen.fill();
        return;
      default: {
        // Lá lật mặt khi rơi: bề ngang co giãn theo góc quay.
        const turn = t * (m.kind.shape === "leaf" ? 1.6 : 0.5);
        const flip = m.kind.shape === "leaf" ? Math.abs(Math.cos(t * 2.3)) * 0.4 + 0.08 : 0.38;
        pen.save();
        pen.translate(x, m.y);
        pen.rotate(turn);
        pen.moveTo(-size, 0);
        if (m.kind.shape === "leaf") { pen.quadraticCurveTo(0, -size * flip * 2, size, 0); pen.quadraticCurveTo(0, size * flip * 2, -size, 0); }
        else { pen.lineTo(0, -size * flip); pen.lineTo(size, 0); pen.lineTo(0, size * flip); pen.closePath(); }
        pen.fill();
        if (m.kind.shape === "shard") { pen.globalAlpha *= 0.6; pen.fillStyle = m.kind.glow ? "#fff" : "#000"; pen.beginPath(); pen.moveTo(-size, 0); pen.lineTo(0, -size * flip); pen.lineTo(size, 0); pen.closePath(); pen.fill(); }
        pen.restore();
      }
    }
  }
}
