import { Fragment, useLayoutEffect, useRef, useState, type PointerEvent } from "react";
import { BUILDING, BUILDINGS, canPay, canPlace, countTroops, freeBuilders, mainLevel, plotSize, upgradeNeeds, upgradePrice, atMaxLevel, type Building, type CampState, type Faction, type Origin } from "@game/shared";
import { duration, type Run } from "./common.tsx";

interface Props { camp: CampState; faction: Faction; origin: Origin; now: number; run: Run; onOpen: (building: Building) => void }
interface Drag { building: Building; x: number; y: number; offsetX: number; offsetY: number }

/** Một ô trong trại thấp hơn bề rộng, cùng góc nhìn với bản đồ. */
const FLAT = 0.68;

/** Khu trại: nhà đặt ở đâu cũng được, vị trí chỉ đổi hình ảnh chứ không đổi sức mạnh. */
export function CampScreen({ camp, faction, origin, now, run, onOpen }: Props) {
  const plot = plotSize(mainLevel(camp));
  const scroller = useRef<HTMLDivElement>(null);
  const ground = useRef<HTMLDivElement>(null);
  const [tile, setTile] = useState(28);
  const [arranging, setArranging] = useState(false);
  const [drag, setDrag] = useState<Drag | null>(null);

  useLayoutEffect(() => {
    const fit = () => {
      const { clientWidth, clientHeight } = scroller.current!;
      setTile(Math.max(19, Math.min(46, (clientWidth - 24) / plot, (clientHeight - 310) / (plot * FLAT))));
    };
    fit();
    addEventListener("resize", fit);
    return () => removeEventListener("resize", fit);
  }, [plot]);
  useLayoutEffect(() => {
    const el = scroller.current!;
    el.scrollLeft = (el.scrollWidth - el.clientWidth) / 2;
  }, [tile]);

  const tileAt = (e: PointerEvent) => {
    const box = ground.current!.getBoundingClientRect();
    return { x: (e.clientX - box.left) / tile, y: (e.clientY - box.top) / (tile * FLAT) };
  };
  const down = (e: PointerEvent, building: Building) => {
    if (!arranging) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    const at = tileAt(e);
    const { x, y } = camp.buildings[building];
    setDrag({ building, x, y, offsetX: at.x - x, offsetY: at.y - y });
  };
  const move = (e: PointerEvent) => {
    if (!drag) return;
    const at = tileAt(e);
    const limit = plot - BUILDING[drag.building].size;
    const clamp = (n: number) => Math.max(0, Math.min(limit, Math.round(n)));
    setDrag({ ...drag, x: clamp(at.x - drag.offsetX), y: clamp(at.y - drag.offsetY) });
  };
  const drop = async () => {
    if (!drag) return;
    const { building, x, y } = drag;
    const from = camp.buildings[building];
    if ((x !== from.x || y !== from.y) && canPlace(camp, building, x, y)) await run({ t: "place", building, x, y });
    setDrag(null);
  };

  return (
    <div ref={scroller} className={`camp ${arranging ? "arranging" : ""}`}>
      <div ref={ground} className={`plot ${faction}`} style={{ width: plot * tile, height: plot * tile * FLAT, backgroundSize: arranging ? `${tile}px ${tile * FLAT}px, 256px` : "256px" }}>
        {BUILDINGS.map((id) => {
          const held = drag?.building === id;
          const { level } = camp.buildings[id];
          const { x, y } = held ? drag : camp.buildings[id];
          const { size, name } = BUILDING[id];
          const job = camp.jobs.find((j) => (j.kind === "build" && j.building === id) || (j.kind === "train" && j.barracks === id && j.startAt <= now) || (j.kind === "heal" && id === "benh_xa") || (j.kind === "study" && id === "hoc_vien"));
          const building = camp.jobs.some((j) => j.kind === "build" && j.building === id);
          const ready = !building && !atMaxLevel(camp, id) && upgradeNeeds(camp, id).length === 0 && freeBuilders(camp) > 0 && canPay(camp, upgradePrice(camp, id, origin).cost);
          const hurt = id === "benh_xa" && !job && countTroops(camp.wounded) > 0;
          const box = { left: x * tile, top: y * tile * FLAT, width: size * tile, height: size * tile * FLAT };
          return (
            <Fragment key={id}>
            <button
              className={`spot ${held ? (canPlace(camp, id, x, y) ? "fits" : "blocked") : ""}`}
              style={{ ...box, zIndex: held ? 400 : y + size }}
              onPointerDown={(e) => down(e, id)} onPointerMove={move} onPointerUp={drop} onPointerCancel={() => setDrag(null)}
              onClick={() => { if (!arranging) onOpen(id); }}
              aria-label={`${name} cấp ${level}`}
            >
              <img src={`/svg/ct_${id}.svg`} alt="" draggable={false} className={building ? "building" : ""} />
            </button>
            <div className="spot-label" style={box} aria-hidden="true">
              <span className="tag"><b>{level}</b><span>{name}</span>{ready && !arranging && <i className="up" title="Nâng cấp được">▲</i>}{hurt && <i className="hurt" title="Có lính cần chữa">!</i>}</span>
              {job && <span className="timer"><i style={{ width: `${Math.min(1, 1 - (job.endAt - now) / (job.endAt - job.startAt)) * 100}%` }} /><em>{duration((job.endAt - now) / 1000)}</em></span>}
            </div>
            </Fragment>
          );
        })}
      </div>
      <button className={`arrange ${arranging ? "primary" : ""}`} onClick={() => setArranging(!arranging)}>{arranging ? "Xong" : "Sắp xếp trại"}</button>
      {arranging && <p className="arrange-hint">Kéo nhà tới chỗ mới. Vị trí không đổi sức mạnh.</p>}
    </div>
  );
}
