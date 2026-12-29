import { FERRY, ferryCost, marksOf, wharfCost, type Bag, type CampState, type OtherEntity, type OwnUnit, type Wharf } from "@game/shared";
import { CloseButton, duration, num, type Run } from "./common.tsx";

const NAME: Record<string, string> = { luong: "thức ăn", go: "gỗ", da: "đá", quang: "đá lửa" };
const price = (cost: Partial<Bag>) => Object.entries(cost).map(([r, n]) => `${num(n!)} ${NAME[r]}`).join(" và ");

export const FERRY_HINT = "Thuyền chở cả một đạo, không giới hạn lính, đi lạch né được cửa ải. Thuyền không đánh trả: chiến thuyền địch bắt gặp thì đánh theo tới khi quân lên bờ, chìm là mất cả quân, tướng và trang bị.";

/** Máu thuyền còn lại, hoặc còn bao lâu nữa đóng xong. */
export function HullBar({ unit, now }: { unit: OwnUnit; now: number }) {
  const ferry = unit.army!.ferry!;
  if (ferry.readyAt > now) return <span className="bars"><small>Đang đóng, còn {duration((ferry.readyAt - now) / 1000)}</small></span>;
  return (
    <span className="bars">
      <small>Máu thuyền {num(ferry.hp)} / {num(ferry.max)}</small>
      {ferry.hunters && <small className="danger">Đang bị chiến thuyền địch đánh! Chạy vào bờ và thả quân.</small>}
    </span>
  );
}

/** Nút dựng bến trên ô đất sát nước. */
export function BuildWharf({ x, y, camp, run, onClose }: { x: number; y: number; camp: CampState; run: Run; onClose: () => void }) {
  const locked = marksOf(camp) < FERRY.marks;
  return (
    <>
      <button disabled={locked} onClick={async () => { if (await run({ t: "wharfBuild", x, y })) onClose(); }}>Dựng Bến Chở Quân ở đây</button>
      <p className="muted">{locked ? `Cần Bậc Trại ${FERRY.marks}.` : `Tốn ${price(wharfCost(camp))}. ${FERRY_HINT}`}</p>
    </>
  );
}

export function WharfCard({ wharf, camp, units, now, run, onClose }: { wharf: Wharf; camp: CampState; units: readonly OwnUnit[]; now: number; run: Run; onClose: () => void }) {
  const boats = units.filter((u) => u.army?.ferry);
  const busy = boats.some((u) => u.army!.ferry!.readyAt > now);
  const building = wharf.readyAt > now;
  return (
    <div className="target">
      <header><h2>Bến Chở Quân của bạn</h2><small>{wharf.x}, {wharf.y}</small><CloseButton onClick={onClose} /></header>
      {building ? <p>Đang dựng, còn {duration((wharf.readyAt - now) / 1000)}.</p> : <p>Máu bến {num(wharf.hp)} / {num(wharf.max)}. Đang có {boats.length} trên {FERRY.max} thuyền.</p>}
      {boats.map((u) => <HullBar key={u.id} unit={u} now={now} />)}
      {!building && boats.length < FERRY.max && !busy && <button className="primary" onClick={() => run({ t: "ferryBuild" })}>Đóng Thuyền Chở Quân ({price(ferryCost(camp))})</button>}
      <p className="muted">{FERRY_HINT}</p>
    </div>
  );
}

/** Bến của người khác: đưa quân bộ tới đứng đó là phá. */
export function OtherWharf({ other, enemy, onRaid, onClose }: { other: OtherEntity; enemy: boolean; onRaid: () => void; onClose: () => void }) {
  return (
    <div className="target">
      <header><h2>Bến Chở Quân của {other.tag ? `[${other.tag}] ` : ""}{other.name}</h2><CloseButton onClick={onClose} /></header>
      <p>Bến còn {Math.round((other.hull ?? 1) * 100)}% máu.</p>
      {enemy && <button className="primary" onClick={onRaid}>Chọn quân đi phá bến</button>}
    </div>
  );
}
