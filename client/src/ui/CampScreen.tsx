import { Fragment, useEffect, useLayoutEffect, useRef, useState, type PointerEvent } from "react";
import { BUILDING, BUILDINGS, NEW_BUILDING, canPay, canPlace, countTroops, freeBuilders, freeSpot, isStanding, campScale, marksOf, plotSize, upgradeBlocked, upgradePrice, atMaxSize, carveBlocked, openQuirks, CRAFTS, SIZE_NAME, sickCount, type Building, type CampState, type Faction, type Origin } from "@game/shared";
import { Icon, duration, type Run } from "./common.tsx";

interface Props { camp: CampState; faction: Faction; origin: Origin; now: number; /** Ngày thứ mấy của thế giới. */ day: number; run: Run; placing: Building | null; onPlaced: () => void; onBuildMenu: () => void; onOpen: (building: Building) => void }
interface Drag { building: Building; x: number; y: number; offsetX: number; offsetY: number }

/** Một ô trong trại thấp hơn bề rộng, cùng góc nhìn với bản đồ. */
const FLAT = 0.68;

/** Khu trại: nhà đặt ở đâu cũng được, vị trí chỉ đổi hình ảnh chứ không đổi sức mạnh. */
export function CampScreen({ camp, faction, origin, now, day, run, placing, onPlaced, onBuildMenu, onOpen }: Props) {
  const plot = plotSize(campScale(camp));
  const scroller = useRef<HTMLDivElement>(null);
  const ground = useRef<HTMLDivElement>(null);
  const [tile, setTile] = useState(28);
  const [arranging, setArranging] = useState(false);
  const [drag, setDrag] = useState<Drag | null>(null);

  // Chọn dựng nhà nào thì hiện sẵn nhà đó ở một chỗ trống để người chơi kéo tới nơi mình muốn.
  const [plan, setPlan] = useState<{ x: number; y: number } | null>(null);
  useEffect(() => {
    setPlan(placing && (freeSpot(camp, placing) ?? { x: 0, y: 0 }));
    if (placing) setArranging(false);
    // Chỉ tính chỗ gợi ý một lần lúc bắt đầu, sau đó giữ chỗ người chơi chọn.
  }, [placing]);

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
    if (!arranging && building !== placing) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    const at = tileAt(e);
    const { x, y } = building === placing && plan ? plan : camp.buildings[building];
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
    if (building === placing) {
      setPlan({ x, y });
      return setDrag(null);
    }
    const from = camp.buildings[building];
    if ((x !== from.x || y !== from.y) && canPlace(camp, building, x, y)) await run({ t: "place", building, x, y });
    setDrag(null);
  };

  const confirm = async () => {
    if (placing && plan && await run({ t: "build", building: placing, ...plan })) onPlaced();
  };
  /** Bấm vào đất trống thì nhà đang chọn chỗ nhảy tới đó. */
  const jump = (e: PointerEvent) => {
    if (!placing || e.target !== ground.current) return;
    const at = tileAt(e);
    const { size } = BUILDING[placing];
    const clamp = (n: number) => Math.max(0, Math.min(plot - size, Math.round(n - size / 2)));
    setPlan({ x: clamp(at.x), y: clamp(at.y) });
  };
  const unbuilt = BUILDINGS.filter((b) => !isStanding(camp, b));
  const growing = openQuirks(camp).length > 0 || CRAFTS.some((c) => carveBlocked(camp, c, day) === null);
  const buildable = freeBuilders(camp) > 0 && canPay(camp, NEW_BUILDING.cost) && unbuilt.some((b) => upgradeBlocked(camp, b) === null);

  return (
    <div ref={scroller} className={`camp ${arranging || placing ? "arranging" : ""}`}>
      <div ref={ground} className={`plot ${faction}`} onPointerUp={jump} style={{ width: plot * tile, height: plot * tile * FLAT, backgroundSize: arranging || placing ? `${tile}px ${tile * FLAT}px, 256px` : "256px" }}>
        {BUILDINGS.filter((id) => id === placing || isStanding(camp, id)).map((id) => {
          const held = drag?.building === id;
          const { level } = camp.buildings[id];
          const fresh = id === placing;
          const { x, y } = held ? drag : fresh && plan ? plan : camp.buildings[id];
          const { size, name, single } = BUILDING[id];
          const job = camp.jobs.find((j) => (j.kind === "build" && j.building === id) || ((j.kind === "train" || j.kind === "learn") && j.barracks === id && j.startAt <= now) || (j.kind === "heal" && id === "benh_xa") || (j.kind === "study" && id === "hoc_vien"));
          const building = camp.jobs.some((j) => j.kind === "build" && j.building === id);
          const raising = building && level === 0 && job ? Math.max(0.12, Math.min(1, (now - job.startAt) / (job.endAt - job.startAt))) : null;
          const ready = id === "nha_chinh" ? growing : !fresh && !building && !atMaxSize(camp, id) && upgradeBlocked(camp, id) === null && freeBuilders(camp) > 0 && canPay(camp, upgradePrice(camp, id, origin).cost);
          const hurt = id === "benh_xa" && !job && countTroops(camp.wounded) + sickCount(camp) > 0;
          const broken = camp.nature.damaged.includes(id);
          const box = { left: x * tile, top: y * tile * FLAT, width: size * tile, height: size * tile * FLAT };
          return (
            <Fragment key={id}>
            <button
              data-building={id} className={`spot ${raising !== null ? "raising" : ""} ${held || fresh ? (canPlace(camp, id, x, y) ? "fits" : "blocked") : ""}`}
              style={{ ...box, zIndex: held || fresh ? 400 : y + size }}
              onPointerDown={(e) => down(e, id)} onPointerMove={move} onPointerUp={drop} onPointerCancel={() => setDrag(null)}
              onClick={() => { if (!arranging && !placing) onOpen(id); }}
              aria-label={raising !== null ? `${name} đang dựng` : id === "nha_chinh" ? `${name}, Bậc Trại ${marksOf(camp)}` : single ? name : `${name} cỡ ${SIZE_NAME[level as 1]}`}
            >
              <img src={`/svg/ct_${id}.svg`} alt="" draggable={false} className={building ? "building" : broken ? "broken" : ""} style={raising !== null ? { clipPath: `inset(${(1 - raising) * 100}% 0 0 0)` } : undefined} />
              {building && <img className="hammer" src="/svg/icon_xay_dung.svg" alt="" draggable={false} />}
            </button>
            <div className="spot-label" style={box} aria-hidden="true">
              <span className="tag">{id === "nha_chinh" ? <b>{marksOf(camp)}</b> : level > 0 && !single && <span className="pips">{[1, 2, 3].map((n) => <s key={n} className={n <= level ? "on" : ""} />)}</span>}<span>{name}</span>{ready && !arranging && !placing && <i className="up" title={id === "nha_chinh" ? "Lên Bậc Trại hoặc chọn nét riêng được" : "Nới nhà được"}><Icon name="nang_cap" size={18} /></i>}{broken && <i className="broken-mark" title="Đang hư, chỉ làm được một nửa">hư</i>}{hurt && <i className="hurt" title="Có lính cần chữa"><Icon name="benh" size={18} /></i>}</span>
              {job && <span className="timer"><i style={{ width: `${Math.min(1, 1 - (job.endAt - now) / (job.endAt - job.startAt)) * 100}%` }} /><em>{duration((job.endAt - now) / 1000)}</em></span>}
            </div>
            </Fragment>
          );
        })}
      </div>
      <div className="camp-actions">
        {placing ? (
          <>
            <button onClick={onPlaced}>Thôi</button>
            <button className="primary" disabled={!plan || !canPlace(camp, placing, plan.x, plan.y)} onClick={confirm}>Dựng ở đây</button>
          </>
        ) : (
          <>
            {!arranging && unbuilt.length > 0 && <button className={buildable ? "primary" : ""} onClick={onBuildMenu}>Dựng nhà</button>}
            <button className={arranging ? "primary" : ""} onClick={() => setArranging(!arranging)}>{arranging ? "Xong" : "Sắp xếp trại"}</button>
          </>
        )}
      </div>
      {placing && <p className="arrange-hint">Kéo {BUILDING[placing].name} tới chỗ bạn muốn, rồi bấm Dựng ở đây.</p>}
      {arranging && <p className="arrange-hint">Kéo nhà tới chỗ mới. Vị trí không đổi sức mạnh.</p>}
    </div>
  );
}
