import { BitmapText, Container } from "pixi.js";
import { magnified } from "../show.ts";
import { lively, quality } from "./quality.ts";

interface Pop { text: BitmapText; x: number; y: number; drift: number; born: number; unit: number; big: boolean }
interface Tally { sum: number; since: number }

const LIFE = 0.95;
/** Quá chừng này đội đang đánh trên màn hình thì gộp số lại. */
const CROWD = 8;
const MERGE = 0.9;
/** Số nảy cùng lúc nhiều nhất ở mức nhẹ, vừa, đầy đủ. */
const MOST = [14, 28, 44] as const;

/** Độ cao đã bay và độ to của một con số theo tuổi, tuổi chạy từ 0 tới 1. Bật to ra, co lại rồi trôi lên. */
export function popAt(age: number): { rise: number; scale: number; alpha: number } {
  const punch = age < 0.12 ? 0.5 + (age / 0.12) * 1.1 : 1.6 - Math.min(1, (age - 0.12) / 0.16) * 0.6;
  return { rise: 1 - (1 - age) ** 2.4, scale: punch, alpha: Math.min(1, (1 - age) * 2.6) };
}

/** Số quân mất nảy lên mỗi lần trúng đòn. Mọi con số dùng chung một tấm chữ và các chữ cũ được dùng lại, nên không tốn thêm bộ nhớ. */
export class Numbers {
  readonly layer = new Container({ eventMode: "none" });
  private readonly live: Pop[] = [];
  private readonly spare: BitmapText[] = [];
  private readonly tallies = new Map<string, Tally>();

  /** who: đội vừa trúng đòn. fighters: có mấy đội đang đánh. big: mất nhiều, vẽ to hơn. */
  hit(who: string, x: number, y: number, lost: number, big: boolean, unit: number, fighters: number, seconds: number, side = 0): void {
    const tally = this.tallies.get(who) ?? { sum: 0, since: -Infinity };
    tally.sum += lost;
    this.tallies.set(who, tally);
    if (fighters > CROWD && seconds - tally.since < MERGE) return;
    const { sum } = tally;
    tally.sum = 0;
    tally.since = seconds;
    if (sum > 0) this.pop(x, y, `-${magnified(sum)}`, big, unit, seconds, side);
  }

  /** Một dòng số viết sẵn, như phần trăm thành ải vừa mất. */
  note(x: number, y: number, label: string, unit: number, seconds: number): void {
    this.pop(x, y, label, true, unit, seconds, 0);
  }

  update(seconds: number): void {
    for (let i = this.live.length - 1; i >= 0; i--) {
      const pop = this.live[i]!;
      const age = (seconds - pop.born) / LIFE;
      if (age >= 1) {
        this.retire(i);
        continue;
      }
      const { rise, scale, alpha } = popAt(Math.max(0, age));
      pop.text.position.set(pop.x + pop.drift * rise * pop.unit, pop.y - rise * 58 * pop.unit);
      pop.text.scale.set((lively() ? scale : 1) * (pop.big ? 1.35 : 1) * pop.unit);
      pop.text.alpha = alpha;
    }
  }

  /** Quên các đội không còn đánh. */
  keep(present: ReadonlySet<string>): void {
    for (const who of this.tallies.keys()) if (!present.has(who)) this.tallies.delete(who);
  }

  clear(): void {
    while (this.live.length) this.retire(0);
    this.tallies.clear();
  }

  private pop(x: number, y: number, label: string, big: boolean, unit: number, seconds: number, side: number): void {
    if (this.live.length >= MOST[quality.level]) this.retire(0);
    const text = this.spare.pop() ?? new BitmapText({
      anchor: 0.5,
      style: { fontFamily: "Nunito", fontWeight: "800", fontSize: 32, fill: 0xffffff, stroke: { color: 0x5a120c, width: 7, join: "round" } },
    });
    text.text = label;
    text.tint = big ? 0xffc23d : 0xff7a5c;
    text.visible = true;
    this.layer.addChild(text);
    this.live.push({ text, // Số của mỗi bên lệch ra phía lưng bên đó, hai bên không chồng lên nhau.
      x: x + (side * 34 + (Math.random() - 0.5) * 22) * unit, y, drift: side * 24 + (Math.random() - 0.5) * 24, born: seconds, unit, big });
  }

  private retire(i: number): void {
    const [{ text }] = this.live.splice(i, 1) as [Pop];
    text.visible = false;
    text.removeFromParent();
    this.spare.push(text);
  }
}
