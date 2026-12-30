import { Fragment, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type PointerEvent } from "react";
import { BUILDING, BUILDINGS, NEW_BUILDING, canPay, canPlace, countTroops, freeBuilders, freeSpot, isStanding, campScale, marksOf, parseTroop, plotSize, upgradeBlocked, upgradePrice, atMaxSize, carveBlocked, openQuirks, isShip, isFlyer, type Troop, CRAFTS, SIZE_NAME, sickCount, untidyYards, yardReady, PRODUCER, GOOD_NAME, type Building, type CampState, type Faction, type Origin } from "@game/shared";
import { audio } from "../fx/audio.ts";
import { LOW } from "../screen.ts";
import { gateSpot } from "../game/campWall.ts";
import { CAMP_FLAT } from "../game/campGround.ts";
import type { CampHouse } from "../game/campScene.ts";
import type { MapView } from "../game/MapView.ts";
import { Icon, buildingLook, duration, num, type Run } from "./common.tsx";

interface Props { camp: CampState; faction: Faction; origin: Origin; now: number; /** Ngày thứ mấy của thế giới. */ day: number; /** Tốc độ chơi thử, để tính sang ngày mới. */ pace: number; run: Run; placing: Building | null; onPlaced: () => void; onBuildMenu: () => void; onOpen: (building: Building, grow?: boolean) => void; /** Nơi vẽ cảnh trại. */ stage: MapView | null; /** Máy không vẽ được cảnh thì hiện hình tĩnh. */ flat: boolean }
interface Drag { building: Building; x: number; y: number; offsetX: number; offsetY: number }
interface Aim { /** Tâm khung nhìn, tính bằng ô. */ x: number; y: number; tile: number; /** Người chơi đã tự kéo hay phóng, từ đó game thôi canh hộ. */ own?: boolean }

const MAX_TILE = 96;
/** Góc nhìn mở đầu không thu nhỏ quá mức này, nhỏ hơn thì tên nhà khó đọc. */
const FIT_TILE = 23;
/** Mái nhà hàng trên cùng và dấu "Hư" nhô cao hơn nền chừng này ô. */
const ROOF = 1.2;
/** Kéo quá chừng này điểm mới tính là kéo, ít hơn vẫn là bấm. */
const SLOP = 8;
/** Phần màn hình bị thanh trên và thanh dưới che. Điện thoại nằm ngang thì nút dồn vào hai góc nên giữa màn hình trống. */
const covered = (h: number) => (h <= LOW ? { TOP: 44, BOTTOM: 26 } : { TOP: 96, BOTTOM: 92 });
/** Người thợ và người gánh đồ, trại nào cũng có. Lính đi xen giữa họ. */
const VILLAGERS = ["nguoi_lam", "nguoi_ganh"];

/** Nhớ chỗ đang nhìn khi qua lại giữa trại và bản đồ. */
let lastAim: Aim | null = null;

/** Khu trại: nhà đặt ở đâu cũng được, vị trí chỉ đổi hình ảnh chứ không đổi sức mạnh. */
export function CampScreen({ camp, faction, origin, now, day, pace, run, placing, onPlaced, onBuildMenu, onOpen, stage, flat }: Props) {
  const plot = plotSize(campScale(camp));
  const frame = useRef<HTMLDivElement>(null);
  const ground = useRef<HTMLDivElement>(null);
  const aim = useRef<Aim>(lastAim ?? { x: camp.buildings.nha_chinh.x + 2, y: camp.buildings.nha_chinh.y + 3, tile: 0 });
  const fingers = useRef(new Map<number, { x: number; y: number }>());
  const pressed = useRef<{ x: number; y: number; moved: boolean } | null>(null);
  const [arranging, setArranging] = useState(false);
  const [drag, setDrag] = useState<Drag | null>(null);
  // Chọn dựng nhà nào thì hiện sẵn nhà đó ở chỗ trống gần giữa màn hình nhất, để người chơi kéo tới nơi mình muốn.
  const [plan, setPlan] = useState<{ x: number; y: number } | null>(null);
  useEffect(() => {
    // Điện thoại nằm ngang có cột thẻ tin che bên trái, nên giữa phần còn trống lệch sang phải.
    const { x, y, tile } = aim.current;
    const near = { x: x + (frame.current!.clientHeight <= LOW ? 150 / tile : 0), y };
    const spot = placing && (freeSpot(camp, placing, near) ?? { x: 0, y: 0 });
    setPlan(spot);
    if (!placing || !spot) return;
    setArranging(false);
    // Chỗ gợi ý nằm ngoài khung nhìn thì đưa góc nhìn tới đó.
    const { clientWidth: w, clientHeight: h } = frame.current!;
    const { TOP, BOTTOM } = covered(h);
    const a = aim.current;
    const size = BUILDING[placing].size;
    const [cx, cy] = [spot.x + size / 2, spot.y + size / 2];
    if (Math.abs(cx - a.x) * a.tile > w / 2 - size * a.tile || Math.abs(cy - a.y) * a.tile * CAMP_FLAT > (h - TOP - BOTTOM) / 2 - (size * a.tile * CAMP_FLAT) / 2) {
      a.x = cx;
      a.y = cy;
      a.own = true;
      apply();
    }
    // Chỉ tính chỗ gợi ý một lần lúc bắt đầu, sau đó giữ chỗ người chơi chọn.
  }, [placing]);

  /** Nút dựng đi theo chỗ đang đặt nhà. */
  const confirmBar = useRef<HTMLDivElement>(null);
  const ghost = useRef<{ x: number; y: number; size: number } | null>(null);
  const follow = () => {
    const bar = confirmBar.current;
    const at = ghost.current;
    if (!bar || !at) return;
    const { clientWidth: w, clientHeight: h } = frame.current!;
    const { TOP, BOTTOM } = covered(h);
    const { x, y, tile } = aim.current;
    const [left, top] = [w / 2 - x * tile, TOP + (h - TOP - BOTTOM) / 2 - y * tile * CAMP_FLAT];
    const [width, height] = [bar.offsetWidth, bar.offsetHeight];
    const fit = (n: number, least: number, most: number) => Math.max(least, Math.min(most, n));
    // Điện thoại nằm ngang còn nút ở hai góc dưới, phải chừa cao hơn.
    const floor = h - (h <= LOW ? 88 : BOTTOM);
    let x0 = left + (at.x + at.size / 2) * tile - width / 2;
    let y0 = top + (at.y + at.size) * tile * CAMP_FLAT + 10;
    // Sát đáy màn hình thì đứng sang bên cạnh nhà, bên phải trước.
    if (y0 + height > floor) {
      const right = left + (at.x + at.size) * tile + 10;
      x0 = right + width <= w - 8 ? right : left + at.x * tile - width - 10;
      y0 = top + (at.y + at.size / 2) * tile * CAMP_FLAT - height / 2;
    }
    x0 = fit(x0, 8, w - width - 8);
    y0 = fit(y0, TOP, floor - height);
    // Thẻ nhiệm vụ, cảnh báo nằm trên lớp trại, nút chui xuống dưới thì không bấm được.
    for (const card of document.querySelectorAll(".top > :not(.top-row)")) {
      const r = card.getBoundingClientRect();
      if (x0 < r.right && x0 + width > r.left && y0 < r.bottom && y0 + height > r.top) x0 = fit(r.right + 8, 8, w - width - 8);
    }
    bar.style.transform = `translate3d(${x0}px, ${y0}px, 0)`;
  };

  /** Đưa góc nhìn vào lớp nút và cảnh vẽ. Không qua React nên kéo vẫn mượt. */
  const apply = useCallback(() => {
    const { clientWidth: w, clientHeight: h } = frame.current!;
    const { TOP, BOTTOM } = covered(h);
    // Thu nhỏ được tới lúc thấy cả khu đất, và ít nhất tới FIT_TILE để còn chỗ né thẻ phía trên.
    const least = Math.min(FIT_TILE, (w * 0.98) / plot, (h - TOP - BOTTOM) / (plot * CAMP_FLAT));
    const a = aim.current;
    // Máy tính, khi người chơi chưa tự kéo hay phóng: thu nhỏ và canh giữa để mọi nhà đã dựng, kèm tên, nằm giữa dải thẻ phía trên và menu phía dưới.
    // Màn thấp mà dùng chuột là máy tính phóng to 150%: thẻ và nút đã thu gọn, chỉ che hai góc trên trái và dưới.
    const zoomed = h <= LOW && matchMedia("(pointer: fine)").matches;
    if (!a.own && (h > LOW || zoomed) && w >= 700) {
      const houses = BUILDINGS.filter((b) => camp.buildings[b].level > 0).map((b) => ({ ...camp.buildings[b], size: BUILDING[b].size }));
      const [x0, x1] = [Math.min(...houses.map((p) => p.x)), Math.max(...houses.map((p) => p.x + p.size))];
      const [y0, y1] = [Math.min(...houses.map((p) => p.y)), Math.max(...houses.map((p) => p.y + p.size))];
      const above = zoomed ? TOP + 8 : Math.max(TOP, (document.querySelector(".top")?.getBoundingClientRect().bottom ?? 0) + 8);
      // Phóng to 150% thì thẻ đếm ngược xếp cột bên trái, trại lùi sang phải cho khỏi đè tên.
      const aside = zoomed ? 80 : 0;
      // Chừa chỗ cho menu và dòng tên, cấp dưới chân nhà hàng cuối.
      const below = zoomed ? 70 : BOTTOM + 48;
      a.tile = Math.max(FIT_TILE, Math.min(44, ((w - aside) * 0.9) / (x1 - x0), (h - above - below) / ((y1 - y0) * CAMP_FLAT + ROOF)));
      a.x = (x0 + x1) / 2 - aside / 2 / a.tile;
      a.y = (y0 + y1) / 2 - ((above + ROOF * a.tile + h - below) / 2 - (TOP + (h - TOP - BOTTOM) / 2)) / (a.tile * CAMP_FLAT);
    }
    a.tile = Math.max(least, Math.min(MAX_TILE, a.tile || Math.max(least, w < 700 || h <= LOW ? 34 : 44)));
    // Tâm khung nhìn đi được khắp khu đất, không ra ngoài nên trại không trôi mất khỏi màn hình.
    a.x = Math.max(0, Math.min(plot, a.x));
    a.y = Math.max(0, Math.min(plot, a.y));
    lastAim = a;
    const [left, top] = [w / 2 - a.x * a.tile, TOP + (h - TOP - BOTTOM) / 2 - a.y * a.tile * CAMP_FLAT];
    ground.current!.style.setProperty("--t", `${a.tile}px`);
    ground.current!.style.transform = `translate3d(${left}px, ${top}px, 0)`;
    ground.current!.classList.toggle("far", a.tile < FIT_TILE);
    stage?.aimCamp(left, top, a.tile);
    follow();
  }, [plot, stage]);
  useLayoutEffect(() => {
    apply();
    addEventListener("resize", apply);
    // Thẻ cảnh báo, nhiệm vụ hiện thêm hay bớt đi thì canh lại cho khỏi che nhà.
    const cards = new ResizeObserver(() => apply());
    const top = document.querySelector(".top");
    if (top) cards.observe(top);
    const el = frame.current!;
    // Trình duyệt chỉ cho chặn cuộn khi đăng ký ngoài React.
    const wheel = (e: WheelEvent) => {
      e.preventDefault();
      zoom(Math.exp(-e.deltaY * 0.0015), e.clientX, e.clientY);
    };
    el.addEventListener("wheel", wheel, { passive: false });
    return () => { removeEventListener("resize", apply); el.removeEventListener("wheel", wheel); cards.disconnect(); };
  }, [apply]);

  const tileAt = (x: number, y: number) => {
    const box = ground.current!.getBoundingClientRect();
    const { tile } = aim.current;
    return { x: (x - box.left) / tile, y: (y - box.top) / (tile * CAMP_FLAT) };
  };
  /** Phóng quanh điểm đang chỉ, để chỗ đó đứng yên dưới ngón tay. */
  const zoom = (by: number, x: number, y: number) => {
    const before = tileAt(x, y);
    aim.current.own = true;
    aim.current.tile *= by;
    apply();
    const after = tileAt(x, y);
    aim.current.x += before.x - after.x;
    aim.current.y += before.y - after.y;
    apply();
  };

  const down = (e: PointerEvent) => {
    fingers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (fingers.current.size === 1) pressed.current = { x: e.clientX, y: e.clientY, moved: false };
    const building = (e.target as Element).closest<HTMLElement>("[data-building]")?.dataset.building as Building | undefined;
    if (!building || building === "tuong" || fingers.current.size > 1 || (!arranging && building !== placing)) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    const at = tileAt(e.clientX, e.clientY);
    const { x, y } = building === placing && plan ? plan : camp.buildings[building];
    setDrag({ building, x, y, offsetX: at.x - x, offsetY: at.y - y });
  };
  const move = (e: PointerEvent) => {
    const last = fingers.current.get(e.pointerId);
    if (!last) return;
    const here = { x: e.clientX, y: e.clientY };
    const other = [...fingers.current].find(([id]) => id !== e.pointerId)?.[1];
    fingers.current.set(e.pointerId, here);
    if (drag && !other) {
      const at = tileAt(e.clientX, e.clientY);
      const limit = plot - BUILDING[drag.building].size;
      const clamp = (n: number) => Math.max(0, Math.min(limit, Math.round(n)));
      const [x, y] = [clamp(at.x - drag.offsetX), clamp(at.y - drag.offsetY)];
      if (x !== drag.x || y !== drag.y) setDrag({ ...drag, x, y });
      return;
    }
    const press = pressed.current;
    if (press && !press.moved && Math.hypot(here.x - press.x, here.y - press.y) < SLOP && !other) return;
    if (press && !press.moved) {
      press.moved = true;
      // Giữ ngón tay từ lúc này, giữ sớm hơn thì nút bấm không nhận được cú bấm.
      e.currentTarget.setPointerCapture(e.pointerId);
    }
    aim.current.own = true;
    const { tile } = aim.current;
    aim.current.x -= (here.x - last.x) / tile / (other ? 2 : 1);
    aim.current.y -= (here.y - last.y) / (tile * CAMP_FLAT) / (other ? 2 : 1);
    apply();
    if (other) zoom(Math.hypot(here.x - other.x, here.y - other.y) / Math.max(1, Math.hypot(last.x - other.x, last.y - other.y)), (here.x + other.x) / 2, (here.y + other.y) / 2);
  };
  const up = async (e: PointerEvent) => {
    fingers.current.delete(e.pointerId);
    if (drag) {
      const { building, x, y } = drag;
      if (building === placing) {
        setPlan({ x, y });
        return setDrag(null);
      }
      const from = camp.buildings[building];
      if ((x !== from.x || y !== from.y) && canPlace(camp, building, x, y) && await run({ t: "place", building, x, y })) {
        audio.play("dat_nha");
        stage?.puffCamp(building);
      }
      return setDrag(null);
    }
    // Bấm vào đất trống thì nhà đang chọn chỗ nhảy tới đó.
    if (!placing || pressed.current?.moved || (e.target as Element).closest("button")) return;
    const at = tileAt(e.clientX, e.clientY);
    const { size } = BUILDING[placing];
    const clamp = (n: number) => Math.max(0, Math.min(plot - size, Math.round(n - size / 2)));
    setPlan({ x: clamp(at.x), y: clamp(at.y) });
  };
  const cancel = (e: PointerEvent) => { fingers.current.delete(e.pointerId); setDrag(null); };

  const confirm = async () => {
    if (placing && plan && await run({ t: "build", building: placing, ...plan })) {
      audio.play("dat_nha");
      stage?.puffCamp(placing);
      onPlaced();
    }
  };
  const untidy = untidyYards(camp, pace);
  // Một lần bấm là thu và dọn hết các bãi, bụi tung ở từng bãi.
  const tidy = async () => {
    const done = BUILDINGS.filter((b) => yardReady(camp, b) || untidy.includes(b));
    if (await run({ t: "tidy" })) for (const b of done) stage?.puffCamp(b);
  };
  const unbuilt = BUILDINGS.filter((b) => !isStanding(camp, b));
  const growing = openQuirks(camp).length > 0 || CRAFTS.some((c) => carveBlocked(camp, c, day) === null);
  const buildable = freeBuilders(camp) > 0 && canPay(camp, NEW_BUILDING.cost) && unbuilt.some((b) => upgradeBlocked(camp, b) === null);

  const spots = BUILDINGS.filter((id) => id === placing || isStanding(camp, id)).map((id) => {
    const held = drag?.building === id;
    const { level } = camp.buildings[id];
    const fresh = id === placing;
    // Hàng rào bao quanh trại nên cổng của nó luôn ở giữa mặt trước.
    const { x, y } = id === "tuong" ? gateSpot(plot, BUILDING[id].size) : held ? drag : fresh && plan ? plan : camp.buildings[id];
    const job = camp.jobs.find((j) => (j.kind === "build" && j.building === id) || ((j.kind === "train" || j.kind === "learn") && j.barracks === id && j.startAt <= now) || (j.kind === "heal" && id === "benh_xa") || ((j.kind === "study" || j.kind === "research") && id === "hoc_vien"));
    const building = camp.jobs.some((j) => j.kind === "build" && j.building === id);
    const raising = building && level === 0 && job ? Math.max(0.12, Math.min(1, (now - job.startAt) / (job.endAt - job.startAt))) : null;
    const house: CampHouse = {
      id, x, y, size: BUILDING[id].size, look: buildingLook(camp, id), raising, working: building, broken: camp.nature.damaged.includes(id),
      held: id === "tuong" ? null : held || fresh ? (canPlace(camp, id, x, y) ? "fits" : "blocked") : null,
    };
    return { id, level, fresh, job, building, raising, house };
  });
  const people = useMemo(() => {
    const codes = [...new Set(Object.entries(camp.troops).filter(([, n]) => n > 0).map(([k]) => parseTroop(k).branch as string))].filter((c) => !isShip(c as Troop) && !isFlyer(c as Troop)).slice(0, 4);
    return codes.length ? codes.flatMap((code, i) => [VILLAGERS[i % 2]!, code]) : VILLAGERS;
  }, [camp.troops]);
  const look = { plot, faction, wall: buildingLook(camp, "tuong"), grid: arranging || placing !== null, people, houses: spots.map((s) => s.house) };
  ghost.current = placing && plan ? { ...(placing === "tuong" ? gateSpot(plot, BUILDING.tuong.size) : drag?.building === placing ? drag : plan), size: BUILDING[placing].size } : null;
  useLayoutEffect(follow, [plan, placing, drag]);
  const signature = JSON.stringify(look);
  useLayoutEffect(() => { stage?.showCampScene(look); }, [signature, stage]);

  return (
    <div ref={frame} className={`camp ${arranging || placing ? "arranging" : ""} ${flat ? "flat" : ""}`} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={cancel}
      onClickCapture={(e) => { if (pressed.current?.moved) e.stopPropagation(); }}>
      <div ref={ground} className="plot">
        {spots.map(({ id, level, fresh, job, building, raising, house }) => {
          const { size, name, single } = BUILDING[id];
          const ready = id === "nha_chinh" ? growing : !fresh && !building && !atMaxSize(camp, id) && upgradeBlocked(camp, id) === null && freeBuilders(camp) > 0 && canPay(camp, upgradePrice(camp, id, origin).cost);
          const hurt = id === "benh_xa" && !job && countTroops(camp.wounded) + sickCount(camp) > 0;
          const box = { left: `calc(var(--t) * ${house.x})`, top: `calc(var(--t) * ${house.y * CAMP_FLAT})`, width: `calc(var(--t) * ${size})`, height: `calc(var(--t) * ${size * CAMP_FLAT})` };
          return (
            <Fragment key={id}>
              <button
                data-building={id} className="spot" style={{ ...box, zIndex: house.held ? 400 : house.y + size }}
                onClick={() => { if (!arranging && !placing) onOpen(id); }}
                aria-label={raising !== null ? `${name} đang dựng` : id === "nha_chinh" ? `${name}, Bậc Trại ${marksOf(camp)}` : single ? name : `${name} cỡ ${SIZE_NAME[level as 1]}`}
              >
                {flat && <img src={`/cong_trinh/icon_${id}.webp`} alt="" draggable={false} />}
              </button>
              <div className="spot-label" style={box}>
                <span className="tag" aria-hidden="true">
                  {id === "nha_chinh" && <b>{marksOf(camp)}</b>}
                  <span>{name}</span>
                  {level > 0 && !single && <span className="pips">{[1, 2, 3].map((n) => <s key={n} className={n <= level ? "on" : ""} />)}</span>}
                </span>
                {!arranging && !placing && (house.broken ? <i className="bubble bad" title="Đang hư, chỉ làm được một nửa">Hư</i>
                  : !job && (yardReady(camp, id) || untidy.includes(id)) ? <button className="bubble tidy" onClick={tidy} aria-label="Thu tài nguyên" title={yardReady(camp, id) ? `Thu ${num(yardReady(camp, id))} ${GOOD_NAME[PRODUCER[id]!].toLowerCase()}` : "Dọn bãi"}>{yardReady(camp, id) ? <Icon name={PRODUCER[id]!} size={28} /> : <Icon name="nghe_hai_luom" size={28} />}</button>
                  : hurt ? <i className="bubble" title="Có lính cần chữa"><Icon name="benh" size={26} /></i>
                  : ready && <button className="bubble up" onClick={() => onOpen(id, id !== "nha_chinh")} aria-label={`${id === "nha_chinh" ? "Lên Bậc Trại hoặc chọn nét riêng" : "Nâng cấp"}: ${name}`} title={id === "nha_chinh" ? "Lên Bậc Trại hoặc chọn nét riêng được" : "Nâng cấp nhà được"}><Icon name="nang_cap" size={26} /></button>)}
                {job && <span className="timer"><i style={{ width: `${Math.min(1, 1 - (job.endAt - now) / (job.endAt - job.startAt)) * 100}%` }} /><em>{duration((job.endAt - now) / 1000)}</em></span>}
              </div>
            </Fragment>
          );
        })}
      </div>
      {/* Bấm nút không phải là kéo, nên quên cú kéo trước đó đi, không thì cú bấm bị chặn. */}
      {placing ? (
        <div key="place" ref={confirmBar} className="camp-actions at-house" onPointerDown={(e) => { e.stopPropagation(); pressed.current = null; }}>
          <button className="pick no" onClick={onPlaced} aria-label="Thôi" title="Thôi"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" /></svg></button>
          <button className="pick yes" disabled={!plan || !canPlace(camp, placing, plan.x, plan.y)} onClick={confirm} aria-label="Dựng ở đây" title="Dựng ở đây"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5" /></svg></button>
        </div>
      ) : (
        <div key="menu" className="camp-actions" onPointerDown={(e) => { e.stopPropagation(); pressed.current = null; }}>
          {!arranging && unbuilt.length > 0 && <button className="camp-tool" onClick={onBuildMenu} aria-label="Dựng nhà" title="Dựng nhà"><Icon name="xay_dung" size={40} />{buildable && <i className="dot" />}</button>}
          {arranging
            ? <button className="pick yes" onClick={() => setArranging(false)} aria-label="Xong" title="Xong"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5" /></svg></button>
            : <button className="camp-tool" onClick={() => setArranging(true)} aria-label="Sắp xếp trại" title="Sắp xếp trại"><Icon name="sap_xep" size={44} /></button>}
        </div>
      )}
      {placing && <p className="arrange-hint">{placing === "tuong" ? "Cổng nằm sẵn ở mặt trước trại. Bấm ✓ để dựng." : `Kéo ${BUILDING[placing].name} tới chỗ bạn muốn, rồi bấm ✓.`}</p>}
      {arranging && <p className="arrange-hint">Kéo nhà tới chỗ mới. Vị trí không đổi sức mạnh.</p>}
    </div>
  );
}
