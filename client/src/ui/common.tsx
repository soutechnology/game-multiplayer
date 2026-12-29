import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { MOVE_ORDER, BUILDING, GOODS, GOOD_NAME, GROUND_NAME, REGION, marksOf, regionsWith, stockOf, type AllyLine, type Bag, type Building, type CampState, type Faction, type Good, type Goods, type Material, type CombatStats, type LearnRules } from "@game/shared";
import { reducedMotion } from "../fx/motion.ts";
import type { GameClient, Order } from "../net.ts";
import { SHOW } from "../show.ts";

/** Gửi lệnh, có lỗi thì hiện cho người chơi. Trả về true khi lệnh thành công. */
export type Run = (order: Order) => Promise<boolean>;

/** Phe của người chơi, để hình lính trong bảng mặc đúng màu phe. */
export const FactionContext = createContext<Faction>("lam_uoc");

/** Điều kiện học quân vùng lúc này: giờ mở, và những vùng có cờ liên minh mình. seaOpensAt: giờ tới được các Bến Thuyền. */
export const LoreContext = createContext<Omit<LearnRules, "now" | "pace"> & { seaOpensAt: number }>({ faction: "lam_uoc", opensAt: 0, flags: [], seaOpensAt: 0 });

/** Phần nhanh thêm nhờ liên minh tại một chỗ, không nêu chỗ thì tính ở trại. */
export const BoostContext = createContext<(line: AllyLine, at?: { x: number; y: number }) => number>(() => 0);

const whole = new Intl.NumberFormat("vi-VN", { maximumFractionDigits: 0 });
const short = new Intl.NumberFormat("vi-VN", { maximumFractionDigits: 1 });
export const num = (n: number) => whole.format(Math.floor(n));
/** Số gọn cho thanh trên cùng: 12.300 thành 12,3K. */
export function brief(n: number): string {
  if (n < 10_000) return num(n);
  if (n < 1_000_000) return `${short.format(Math.floor(n / 100) / 10)}K`;
  return `${short.format(Math.floor(n / 100_000) / 10)}Tr`;
}

export function duration(seconds: number): string {
  const s = Math.max(0, Math.ceil(seconds));
  if (s < 60) return `${s} giây`;
  const minutes = Math.floor(s / 60);
  if (minutes < 60) return s % 60 ? `${minutes} phút ${s % 60} giây` : `${minutes} phút`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return minutes % 60 ? `${hours} giờ ${minutes % 60} phút` : `${hours} giờ`;
  return `${Math.floor(hours / 24)} ngày ${hours % 24} giờ`;
}

/** Vẽ lại mỗi giây để đồng hồ và tài nguyên chạy. */
export function useNow(client: GameClient, every = 1_000): number {
  const [now, setNow] = useState(client.now);
  useEffect(() => {
    const timer = setInterval(() => setNow(client.now()), every);
    return () => clearInterval(timer);
  }, [client, every]);
  return now;
}

export const iconSrc = (name: string) => `/bieu_tuong/${name}.webp`;
export const Icon = ({ name, size = 22 }: { name: string; size?: number }) => (
  <img className="icon" src={iconSrc(name)} alt="" width={size} height={size} draggable={false} />
);

/** Cỡ hình của một ngôi nhà trong trại. Lều chính đổi dáng theo Bậc Trại, nhà khác theo cỡ. */
export function buildingLook(camp: CampState, id: Building): 1 | 2 | 3 {
  if (id === "nha_chinh") return marksOf(camp) >= 18 ? 3 : marksOf(camp) >= 9 ? 2 : 1;
  return BUILDING[id].single ? 1 : Math.max(1, Math.min(3, camp.buildings[id].level)) as 1 | 2 | 3;
}

export const CloseButton = ({ onClick, label = "Đóng" }: { onClick: () => void; label?: string }) => (
  <button className="close" onClick={onClick} aria-label={label}><Icon name="dong" /></button>
);

export function Cost({ cost, camp, seconds }: { cost: Goods; camp: CampState; seconds?: number }) {
  return (
    <ul className="cost">
      {GOODS.filter((r) => cost[r]).map((r) => (
        <li key={r} className={stockOf(camp, r) < cost[r]! ? "short" : ""} aria-label={`${GOOD_NAME[r]} ${num(cost[r]!)}`}>
          <Icon name={r} size={20} />{num(cost[r]!)}
        </li>
      ))}
      {seconds !== undefined && <li><Icon name="thoi_gian" size={20} />{duration(seconds)}</li>}
    </ul>
  );
}

/** Phần thưởng viết bằng hình cho liếc là thấy. */
export function Prize({ bag, minutes, shards, moveOrders, gearPieces }: { bag: Goods; minutes?: number | undefined; shards?: number | undefined; moveOrders?: number | undefined; gearPieces?: number | undefined }) {
  return (
    <ul className="cost prize" aria-label="Phần thưởng">
      {GOODS.filter((r) => bag[r]).map((r) => <li key={r}><Icon name={r} size={20} />{num(bag[r]!)}</li>)}
      {Boolean(minutes) && <li><Icon name="thoi_gian" size={20} />{minutes} phút</li>}
      {Boolean(shards) && <li><Icon name="tuong" size={20} />+{shards} mảnh tướng sử thi</li>}
      {Boolean(gearPieces) && <li><Icon name="kho_do" size={20} />+{gearPieces} mảnh trang bị</li>}
      {Boolean(moveOrders) && <li><Icon name="hanh_quan" size={20} />+{moveOrders} {MOVE_ORDER.name}</li>}
    </ul>
  );
}

/** Loại đất có vật liệu này, viết ngắn. */
export const homeOf = (material: Material): string => { const [region] = regionsWith(material); return region ? GROUND_NAME[REGION[region].land] : "biển"; };

/** Mở bản đồ tới bãi gần nhất có thứ này. */
export const GatherContext = createContext<(good: Good) => void>(() => {});

/** Còn thiếu gì, kèm nút dẫn tới bãi để đi lấy. */
export function Lack({ camp, cost }: { camp: CampState; cost: Goods }) {
  const gather = useContext(GatherContext);
  const text = missing(camp, cost);
  if (!text) return null;
  return (
    <>
      <p className="warn">{text}.</p>
      <div className="row">
        {GOODS.filter((r) => stockOf(camp, r) < (cost[r] ?? 0)).map((r) => <button key={r} onClick={() => gather(r)}>Đi lấy {GOOD_NAME[r].toLowerCase()}</button>)}
      </div>
    </>
  );
}

/** Còn thiếu gì để trả giá này, viết thành câu. */
export function missing(camp: CampState, cost: Goods): string | null {
  const lacks = GOODS.filter((r) => stockOf(camp, r) < (cost[r] ?? 0)).map((r) => `${num(Math.ceil(cost[r]! - stockOf(camp, r)))} ${GOOD_NAME[r].toLowerCase()}`);
  return lacks.length ? `Còn thiếu ${lacks.join(", ")}` : null;
}

/** Cửa sổ đang mở từ đầu, vừa đổi từ cửa sổ khác sang, hay đang đóng. */
export type SheetPhase = "open" | "switched" | "closing";
export const SheetPhaseContext = createContext<SheetPhase>("open");
const CLOSE_MS = 160;

/** Giữ lại cửa sổ vừa đóng thêm một chút để kịp chạy hoạt cảnh đóng, bất kể nó đóng vì lý do gì. */
export function useLinger<T>(value: T | null): [shown: T | null, phase: SheetPhase] {
  const [kept, setKept] = useState<{ value: T | null; phase: SheetPhase }>({ value, phase: "open" });
  if (value !== null && value !== kept.value) setKept({ value, phase: kept.value === null || kept.phase === "closing" ? "open" : "switched" });
  else if (value === null && kept.value !== null && kept.phase !== "closing") setKept({ ...kept, phase: "closing" });
  const closing = value === null && kept.value !== null;
  useEffect(() => {
    if (!closing) return;
    const timer = setTimeout(() => setKept({ value: null, phase: "open" }), reducedMotion() ? 0 : CLOSE_MS);
    return () => clearTimeout(timer);
  }, [closing]);
  return [value ?? kept.value, closing ? "closing" : kept.phase];
}

/** Thẻ chuyển trang trong hộp thoại. Phần tử thứ ba là chấm đỏ: trang đó đang có việc chờ. */
export function Tabs<T extends string>({ value, options, onChange }: { value: T; options: readonly (readonly [T, string, boolean?])[]; onChange: (value: T) => void }) {
  return (
    <div className="tabs sheet-tabs">
      {options.map(([id, label, dot]) => <button key={id} className={id === value ? "on" : ""} aria-pressed={id === value} onClick={() => onChange(id)}>{label}{dot && <i className="dot" />}</button>)}
    </div>
  );
}

export function Sheet({ title, icon, onClose, children, wide, footer }: { title: string; icon?: ReactNode; onClose: () => void; children: ReactNode; wide?: boolean; footer?: ReactNode }) {
  const phase = useContext(SheetPhaseContext);
  useEffect(() => {
    const close = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    addEventListener("keydown", close);
    return () => removeEventListener("keydown", close);
  }, [onClose]);
  return (
    <div className={`sheet-back ${phase}`} onPointerDown={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <section className={`sheet ${wide ? "wide" : ""}`} role="dialog" aria-label={title}>
        <header>{icon}<h2>{title}</h2><CloseButton onClick={onClose} /></header>
        <div className="sheet-body">{children}</div>
        {footer}
      </section>
    </div>
  );
}

export const Progress = ({ share }: { share: number }) => (
  <div className="progress"><i style={{ width: `${Math.max(0, Math.min(1, share)) * 100}%` }} /></div>
);

export function Slider({ value, max, onChange, label }: { value: number; max: number; onChange: (n: number) => void; label: string }) {
  const set = (n: number) => onChange(Math.max(0, Math.min(max, Math.round(n) || 0)));
  return (
    <div className="slider">
      <input type="range" min={0} max={max} value={value} onChange={(e) => set(Number(e.target.value))} aria-label={label} disabled={max === 0} />
      <input type="number" inputMode="numeric" min={0} max={max} value={value} onChange={(e) => set(Number(e.target.value))} aria-label={`${label}, nhập số`} disabled={max === 0} />
      <button type="button" onClick={() => set(max)} disabled={max === 0}>Tối đa</button>
    </div>
  );
}

/** Năm chỉ số chiến đấu của một người lính hay một con thú. */
export function StatRow({ stats }: { stats: CombatStats }) {
  const cells = [["Tấn công", stats.attack], ["Tốc độ đánh", stats.rate], ["Giáp", stats.armor], ["Xuyên giáp", stats.pierce], ["Máu", stats.hp]] as const;
  return <dl className="stats">{cells.map(([name, value]) => <div key={name}><dt>{name}</dt><dd>{short.format(name === "Tốc độ đánh" ? value : value * SHOW)}</dd></div>)}</dl>;
}

export const OUT_OF_REACH = "Chỗ này ngoài tầm cứu của trại chính và doanh trại: lính gục là mất luôn. Dựng một doanh trại gần đó trước.";
export const REACH_NOTE = "Vòng xanh là tầm cứu: lính gục trong vòng được đưa về bệnh viện, ra ngoài vòng mà gục là mất luôn.";
