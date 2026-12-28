import { EMBLEM, cssColor } from "@game/shared";

/** Bốn hình khiên, vẽ trong khung 64×64. */
const SHAPES = [
  "M32 3 57 11V31C57 47 46 56 32 61 18 56 7 47 7 31V11Z",
  "M32 3A29 29 0 1 1 31.9 3Z",
  "M9 4H55V56L32 46 9 56Z",
  "M32 2 58 17V47L32 62 6 47V17Z",
];
/** Tám dấu hiệu: ngọn lửa, sóng, núi, lá, mặt trời, trăng, sao, giáo chéo. */
const SIGNS = [
  "M32 14C35 22 44 26 44 36A12 12 0 0 1 20 36C20 30 24 27 26 23 27 28 29 30 31 30 33 26 31 20 32 14Z",
  "M14 29Q20 21 26 29T38 29 50 29V35Q44 43 38 35T26 35 14 35ZM14 41Q20 33 26 41T38 41 50 41V46Q44 54 38 46T26 46 14 46Z",
  "M12 45 26 21 33 33 39 25 52 45Z",
  "M46 16C28 17 18 27 19 41L15 47 19 49 23 44C38 46 46 34 46 16ZM23 42C28 33 34 28 41 23 33 30 29 35 26 43Z",
  "M32 22A10 10 0 1 1 31.9 22ZM30 10H34V18H30ZM30 46H34V54H30ZM10 30H18V34H10ZM46 30H54V34H46ZM15 18 18 15 24 21 21 24ZM40 43 43 40 49 46 46 49ZM15 46 21 40 24 43 18 49ZM40 21 46 15 49 18 43 24Z",
  "M38 13A20 20 0 1 0 49 43 16 16 0 0 1 38 13Z",
  "M32 13 37 26 51 27 40 36 44 50 32 42 20 50 24 36 13 27 27 26Z",
  "M17 14 26 16 49 45 45 49 16 23ZM47 14 48 23 19 49 15 45 38 16Z",
];

export function Emblem({ emblem, color, size = 48 }: { emblem: number; color: number; size?: number }) {
  return (
    <svg className="emblem" width={size} height={size} viewBox="0 0 64 64" aria-hidden="true">
      <path d={SHAPES[emblem % EMBLEM.shapes]} fill={cssColor(color)} stroke="#f3d28a" strokeWidth="3.5" strokeLinejoin="round" />
      <path d={SIGNS[Math.floor(emblem / EMBLEM.shapes) % EMBLEM.signs]} fill="#fff6de" />
    </svg>
  );
}

export function EmblemPicker({ value, color, onChange }: { value: number; color: number; onChange: (emblem: number) => void }) {
  const shape = value % EMBLEM.shapes, sign = Math.floor(value / EMBLEM.shapes);
  const choice = (emblem: number, on: boolean, label: string) => (
    <button key={label} type="button" className={`emblem-pick ${on ? "on" : ""}`} aria-pressed={on} aria-label={label} onClick={() => onChange(emblem)}><Emblem emblem={emblem} color={color} size={40} /></button>
  );
  return (
    <div className="emblem-picker">
      <div>{Array.from({ length: EMBLEM.signs }, (_, i) => choice(i * EMBLEM.shapes + shape, i === sign, `Dấu hiệu ${i + 1}`))}</div>
      <div>{Array.from({ length: EMBLEM.shapes }, (_, i) => choice(sign * EMBLEM.shapes + i, i === shape, `Hình khiên ${i + 1}`))}</div>
    </div>
  );
}
