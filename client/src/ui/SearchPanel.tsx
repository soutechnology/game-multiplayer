import { BEAST_LEVELS, GOODS, GOOD_NAME, SITES, type Good } from "@game/shared";
import { CloseButton, num } from "./common.tsx";

/** Bảng tìm đang chọn gì. good null: bầy quái. */
export interface Finding { good: Good | null; level: number }

export const SearchIcon = () => (
  <svg viewBox="0 0 24 24" width="28" height="28" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" aria-hidden="true">
    <circle cx="10.5" cy="10.5" r="6.5" /><path d="M15.5 15.5 21 21" />
  </svg>
);

/** Tìm trên bản đồ: một hàng ô chọn thứ cần tìm, thanh kéo chọn cấp và nút tìm. */
export function SearchPanel({ finding, beastLevel, onChange, onFind, onClose }: {
  finding: Finding; /** Cấp bầy nên đánh tiếp. */ beastLevel: number; onChange: (next: Finding) => void; onFind: () => void; onClose: () => void;
}) {
  const { good, level } = finding;
  // Bãi có ít cấp hơn bầy.
  const top = good ? SITES.nodePoints.length : BEAST_LEVELS.length;
  const set = (next: number) => onChange({ good, level: Math.max(1, Math.min(top, next)) });
  const tile = (key: Good | null, name: string, art: string) => (
    <button key={key ?? "bay"} className="find-tile" aria-pressed={good === key}
      onClick={() => good !== key && onChange({ good: key, level: key === null ? beastLevel : good ? level : 1 })}>
      <img src={`/hinh/${art}.webp`} alt="" /><span>{name}</span>
    </button>
  );
  const [count, tier] = BEAST_LEVELS[level - 1]!;
  return (
    <div className="target finder" role="dialog" aria-label="Tìm trên bản đồ">
      <header><h2>Tìm gần trại</h2><CloseButton onClick={onClose} /></header>
      <div className="find-tiles">
        {tile(null, "Bầy quái", "quan_reu")}
        {GOODS.map((g) => tile(g, GOOD_NAME[g], `mo_${g}`))}
      </div>
      <p className="find-about"><strong>{good ? `Bãi ${GOOD_NAME[good].toLowerCase()}` : "Bầy quái"} cấp {level}</strong>{!good && <span>{num(count)} con, sức ngang lính bậc {tier}</span>}</p>
      <div className="slider">
        <button aria-label="Giảm cấp" disabled={level <= 1} onClick={() => set(level - 1)}>−</button>
        <input type="range" aria-label="Cấp" min={1} max={top} value={level} onChange={(e) => set(Number(e.target.value))} />
        <button aria-label="Tăng cấp" disabled={level >= top} onClick={() => set(level + 1)}>+</button>
      </div>
      <button className="primary find-go" onClick={onFind}><SearchIcon />Tìm kiếm</button>
    </div>
  );
}
