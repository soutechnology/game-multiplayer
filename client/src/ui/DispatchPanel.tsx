import { useContext, useState } from "react";
import { tuning,
  BEAST, BOSS_RULE, BRANCH, GATHER, GENERAL, NAVY, Tile, tripMinutes, GROUND_NAME, POINTS, GOOD_NAME, isMaterial, materialHaul,
  beastSide, homeDepth, SITES, carryPoints, countTroops, inReach, RING, campForce, campRow, campScale, fight, gameDay, gatherBonus, homeFaction, ringAt, isHungry, loadOf, loadPower, marchBoost, isWarLand, marchPace, matchup, parseTroop, UNIT_STATS,
  flightRange, forceOfRole, fullestSquad, strongestSquad, leaderBusy, ownedLeaders, groundAt, leadSide, leaderFor, nenOf, shareOf, squadProblem, shoreReach, squadSpeed,
  type Army, type CampState, type General, type Ground, type Lead, type PlayerInfo, type Site, type Troops,
  isShooter,
} from "@game/shared";
import { BranchIcon, troopName } from "./BuildingPanel.tsx";
import { foeName } from "./ReportPanel.tsx";
import { winText } from "./beastPreview.ts";
import { beastForecast } from "../game/dragOrder.ts";
import { ChiefChosen, ChiefStep, LeadPicker } from "./LeadersPanel.tsx";
import { figure, thumb } from "../site/pictures.ts";
import "./dispatchStage.css";
import { OUT_OF_REACH, BoostContext, Icon, Sheet, Slider, duration, num, type Run } from "./common.tsx";

import { firstPair, readyLead } from "./officers.ts";
import { SHORE_HINT } from "./shore.ts";

interface Props { camp: CampState; player: PlayerInfo; x: number; y: number; found: boolean; site: Site | null; foodCut: number; title: string | null; raid: string | null; plunder: string | null; siege: { id: string; face: number } | null; boss: { id: string; face: number } | null; warning: string | null; tile: number | undefined; fleet: boolean; /** Việc phải đứng dưới đất, quân bay không làm được. */ grounded: boolean; /** Trại và các doanh trại đã dựng xong, quân bay chỉ đi được quanh đây. */ bases: readonly { x: number; y: number }[]; dock: { x: number; y: number } | null; busy: readonly General[]; now: number; pace: number; run: Run; onClose: () => void; onTrain: () => void; /** Các đạo đang ở ngoài cũng đi được việc này. */ field: readonly FieldArmy[]; onField: (unitId: string) => Promise<boolean>; /** Đã hết lượt lập đạo mới thì ghi lý do. */ full: React.ReactNode }

export interface FieldArmy { id: string; name: string; army: Army; note: string }

/** Đội hình gợi ý: đi thu thập thì mang được nhiều nhất, còn lại thì lực chiến cao nhất, bằng nhau thì loại khắc đối thủ và địa hình đi trước. */
function suggest(camp: CampState, site: Site | null, ground: Ground | undefined, fits: (key: string) => boolean): Troops {
  const home = Object.fromEntries(Object.entries(camp.troops).filter(([key]) => fits(key)));
  const { capacity } = campRow(camp);
  if (site?.kind === "node") return fullestSquad(home, capacity, site.mine?.sea ? { branch: "thuyen_khoet", gain: NAVY.fishing } : undefined);
  const foe = site?.kind === "beast" ? beastSide(site.beast, site.level, site.alpha) : null;
  return strongestSquad(home, capacity, foe ? (key) => matchup(key, foe, ground) : undefined);
}

export function DispatchPanel({ camp, player, x, y, found, site, foodCut, title: mission, raid, plunder, siege, boss, warning, tile, fleet: sail, grounded, bases, dock, busy: away, now, pace, run, onClose, onTrain, field, onField, full }: Props) {
  const ground = boss ? undefined : groundAt(tile, x, y);
  const airborne = (key: string) => forceOfRole(BRANCH[parseTroop(key).branch].role) === "khong";
  const canFly = !grounded && !found && !siege && !boss && site?.kind !== "node" && Object.keys(camp.troops).some(airborne);
  const [flying, setFlying] = useState(() => canFly && !Object.keys(camp.troops).some((key) => forceOfRole(BRANCH[parseTroop(key).branch].role) === (sail ? "thuy" : "bo")));
  const fleet = sail && !flying;
  const force = flying ? "khong" : fleet ? "thuy" : "bo";
  /** Ném vào bờ thì chỉ Bè Lao và Bè Đá có ích. */
  const shelling = fleet && raid !== null && tile !== Tile.Water;
  /** Đứng trên bờ bắn xuống thuyền thì chỉ quân bắn ném tham gia. */
  const volley = !fleet && !flying && raid !== null && tile === Tile.Water;
  const fits = (key: string) => { return forceOfRole(BRANCH[parseTroop(key).branch].role) === force && (!shelling || shoreReach({ [key]: 1 }) >= 0) && (!volley || isShooter(BRANCH[parseTroop(key).branch].role)); };
  const home = Object.keys(camp.troops).filter(fits);
  const [section, setSection] = useState<"quân" | "tướng">("quân");
  const [focusedUnit, focusUnit] = useState<string>();
  const selectedUnit = focusedUnit && home.includes(focusedUnit) ? focusedUnit : home[0];
  const [troops, setTroops] = useState<Troops>(() => suggest(camp, site, ground, fits));
  const free = ownedLeaders(camp).filter(g => !leaderBusy(camp, g, away, now, pace));
  /** Đội hình điền sẵn: cặp đã cài trước, chưa cài thì chỉ tướng hợp đạo nhất. */
  const suggestLead = (next: Troops): Lead | null => {
    const chief = leaderFor(camp, next, away, now, pace);
    return firstPair(camp.leaders.pairs, free, chief) ?? (chief ? { chief } : null);
  };
  const [chosen, setLeaders] = useState<Lead | null>(() => suggestLead(troops));
  const company = { camp, busy: away, now, pace, free };
  const leaders = readyLead(chosen, free);
  const [busy, setBusy] = useState(false);
  /** Đi khai thác thì làm hai bước như nhau: chọn tướng trước, rồi chọn lính đi theo tướng đó. */
  const gathering = site?.kind === "node" && !raid;
  const [choosing, setChoosing] = useState(() => gathering && home.length > 0 && free.length > 0);
  const calm = site?.kind === "node" && !isWarLand(x, y);
  /** Có đạo ở ngoài thì chỉ hiện các đạo đó, bấm mới mở phần lập đạo mới: chọn tướng rảnh trước rồi tới lính. */
  const [fresh, setFresh] = useState(false);
  const listing = field.length > 0 && !fresh;
  const stepped = gathering || (fresh && field.length > 0);
  const openFresh = () => {
    setChoosing(free.length > 0);
    setFresh(true);
  };
  const { trip, capacity, armies } = campRow(camp);
  const picked = Object.fromEntries(Object.entries(troops).map(([k, n]) => [k, Math.min(n, camp.troops[k] ?? 0)] as const).filter(([, n]) => n > 0));
  const count = countTroops(picked);
  const lead = leadSide(camp, leaders ?? undefined, now, pace, picked);
  /** Tướng đi một mình: đánh và đi lại được, nhưng không khiêng đồ, không vây trại và không đánh trùm. */
  const canSolo = !fleet && !flying && !volley && !plunder && !siege && !boss && site?.kind !== "node";
  const solo = canSolo && count === 0 && leaders !== null;
  const speed = (count || solo ? squadSpeed(picked, leaders ?? undefined) : UNIT_STATS.army.speed) * (1 + nenOf(lead, "ma_phi_van")) * (1 + marchBoost(camp, isWarLand(x, y)));
  const from = (fleet ? dock : null) ?? { x: player.camp.x, y: player.camp.y + 2 };
  const walk = Math.hypot(x - from.x, y - from.y) / (speed * marchPace(pace));
  // Trùm ở đâu quân cũng tới kịp trận.
  const travel = boss ? Math.min(walk, (BOSS_RULE.walk * 60) / pace) : walk;
  const problem = squadProblem(picked);
  const range = flightRange(picked, leaders ?? undefined);
  const tooFar = flying && !bases.some((b) => Math.hypot(b.x - x, b.y - y) <= range);

  const boost = useContext(BoostContext);
  const title = mission ?? (site?.kind === "beast" ? `Đánh ${foeName(site)} cấp ${site.level}` : site?.kind === "node" && site.mine?.sea && site.resource === "luong" ? "Đánh cá" : site?.kind === "node" ? `Thu thập ${GOOD_NAME[site.resource].toLowerCase()}` : found ? (fleet ? "Dựng trại nổi" : "Dựng doanh trại") : fleet ? "Cho thuyền ra khơi" : "Đóng quân");
  /** Đã bấm một lần dù biết sẽ thua, chờ bấm xác nhận. */
  const [sure, setSure] = useState(false);
  const send = async () => {
    if (outlook?.tone === "bad" && !sure) return setSure(true);
    setBusy(true);
    if (await run({ t: "dispatch", troops: picked, x, y, ...(raid && { raid }), ...(plunder && { plunder }), ...(siege && { siege }), ...(boss && { boss }), ...(leaders && { leaders }), ...(found && { found }) })) onClose();
    else setBusy(false);
  };
  let outlook: { text: string; tone: string } | null = null;
  /** Thiệt hại dự kiến khi biết trước là thua. */
  let expected = "";
  /** Thiệt hại và phần thưởng khi biết trước là thắng. */
  let preview = "";
  if (site?.kind === "beast" && (count || solo)) {
    const result = fight({ troops: picked, hungry: isHungry(camp), ...campForce(camp), ...(lead && { lead }) }, beastSide(site.beast, site.level, site.alpha), ground);
    outlook = solo ? (!result.won ? { text: "Quá sức một mình tướng. Hãy cho lính đi cùng.", tone: "bad" } : { text: `Tướng thắng được, mất khoảng ${num(result.loss * 100)}% máu.`, tone: result.loss < 0.35 ? "good" : "mid" })
      : !result.won ? { text: "Quá sức, đạo này sẽ vỡ trận.", tone: "bad" }
      : result.left / count > 0.8 ? { text: "Nắm chắc phần thắng.", tone: "good" } : { text: "Thắng được nhưng nhiều người bị thương.", tone: "mid" };
    if (result.won) preview = `${solo ? "" : `Dự kiến khoảng ${num(countTroops(result.fallen))} lính bị thương. `}${winText(camp, site.level, solo ? undefined : { fallen: result.fallen, origin: player.origin })}`;
    // P4: hết giờ mà chưa bên nào vỡ thì bên đánh thua, nói trước để khỏi tưởng là ngang sức.
    if (!result.won && !result.broke[0] && !result.broke[1]) outlook = { text: `Không hạ được bầy trong ${tuning().rules.maxBeats} nhịp, tính là thua. Đem thêm lính.`, tone: "bad" };
    if (!result.won) expected = solo ? `Tướng dự kiến mất khoảng ${num(result.loss * 100)}% máu.` : `Dự kiến khoảng ${num(countTroops(result.fallen))} trên ${num(count)} lính bị thương.`;
  }
  let haul: { amount: number; seconds: number; gems: number } | null = null;
  if (site?.kind === "node" && count && !raid) {
    const points = Math.min(carryPoints(camp, picked), site.points);
    const day = gameDay(camp.at, pace);
    const round = Math.floor((camp.gather.day === day ? camp.gather.count : 0) / armies) + 1;
    const share = GATHER.rounds.find(([last]) => round <= last)![1];
    const ring = site.mine ? ringAt(x, y) : null;
    haul = {
      gems: ring ? Math.floor(RING[ring].gems * (points / trip) * share + 1e-6) : 0,
      amount: isMaterial(site.resource) ? materialHaul(camp, points) * share : (points * share * gatherBonus(camp, player.origin, ring ? null : homeFaction(x, y), site.resource) * (site.resource === "luong" ? 1 - foodCut : 1) * (ring ? RING[ring].trip : 1 + SITES.depthGather * homeDepth(x, y)) * (site.mine?.sea ? 1 + NAVY.fishing * shareOf(picked, "thuyen_khoet") : 1)) / POINTS[site.resource],
      seconds: ((points / trip) * tripMinutes(campScale(camp)) * 60) / pace / (1 + boost("khai_thac", site)) };
  }

  /** Đạo ở ngoài đánh bầy mà biết trước là thua. */
  const loses = (army: Army) => {
    return site?.kind === "beast" && !beastForecast(camp, army, site, ground, now, pace).won;
  };
  const [armed, setArmed] = useState<string | null>(null);
  const sendField = async ({ id, army }: FieldArmy) => {
    if (loses(army) && armed !== id) return setArmed(id);
    setBusy(true);
    if (!(await onField(id))) setBusy(false);
  };

  const planning = !listing && full == null && !choosing && (home.length > 0 || (canSolo && leaders !== null));
  const footer = planning ? (
    <footer className="dispatch-orders">
      <div>
        <strong>{solo && leaders ? GENERAL[leaders.chief].name : `${num(count)} / ${num(capacity)} lính`}</strong>
        <span>{problem ?? (tooFar ? "Ngoài tầm bay" : `Đến nơi trong ${duration(travel)}`)}</span>
        {!solo && capacity > 0 && <progress max={capacity} value={count} aria-label="Sức chứa đội hình" />}
      </div>
            {sure && outlook?.tone === "bad" && <div className="outlook bad" role="alert">
              <p>Đi là thua.{expected && ` ${expected}`} Bạn vẫn muốn đi?</p>
              <button onClick={() => setSure(false)}>Thôi</button>
            </div>}
            <button className="primary" disabled={(count === 0 && !solo) || problem !== null || tooFar || busy} onClick={() => void send()}><Icon name="hanh_quan" />{sure && outlook?.tone === "bad" ? "Vẫn đi" : gathering ? "Thu thập tài nguyên" : "Xuất phát"}</button>
    </footer>
  ) : undefined;
  return (
    <Sheet title={title} onClose={onClose} footer={footer}>
      {listing && <div className="field-crew">
        {(raid || site?.kind === "beast") && !inReach(x, y, bases) && <p className="warn">{OUT_OF_REACH}</p>}
        <h3>Đạo đang ở ngoài</h3>
        {field.map((one) => (
          <div key={one.id} className="field-row">
            <div>
              <p><b>{one.name}</b>{one.army.leaders && ` · ${GENERAL[one.army.leaders.chief].name}`} · {num(countTroops(one.army.troops))} lính</p>
              <small>{one.note}</small>
              {armed === one.id && <p className="warn">Đạo này đi là thua, nhiều lính sẽ bị thương.</p>}
            </div>
            <button className="primary" disabled={busy} onClick={() => void sendField(one)}>{armed === one.id ? "Vẫn đi" : "Cử đạo này"}</button>
          </div>
        ))}
        {full ?? <button className="fresh-army" disabled={busy} onClick={openFresh}>Cử đạo quân mới</button>}
      </div>}
      {fresh && field.length > 0 && <button className="fresh-back" onClick={() => setFresh(false)}>Quay lại đạo đang ở ngoài</button>}
      {!listing && (full ?? (choosing ? <ChiefStep run={run} freeOnly={fresh} company={company} lead={leaders} onChange={setLeaders} calm={calm} onNext={() => setChoosing(false)} /> : <>
      {(raid || site?.kind === "beast") && !inReach(x, y, bases) && <p className="warn">{OUT_OF_REACH}</p>}
      {canFly && <div className="tabs">{[false, true].map((air) => (
        <button key={String(air)} className={air === flying ? "on" : ""} onClick={() => {
          if (air === flying) return;
          const next = suggest(camp, site, ground, (key) => forceOfRole(BRANCH[parseTroop(key).branch].role) === (air ? "khong" : sail ? "thuy" : "bo"));
          setFlying(air);
          setTroops(next);
          setLeaders(suggestLead(next));
        }}>{air ? "Quân bay" : sail ? "Thuyền" : "Quân bộ"}</button>
      ))}</div>}
      {home.length === 0 && !(canSolo && leaders) ? (
        <><p>{shelling ? "Chỉ Bè Lao và Bè Đá ném được vào bờ, mà bến chưa có bè nào." : volley ? "Chỉ Cung Búp, Lao Dây và Quăng Lửa bắn xuống thuyền được, mà trại chưa có." : fleet ? "Bến chưa có thuyền nào." : canSolo ? "Trong trại không còn lính và không có tướng nào rảnh." : "Trong trại không còn lính nào."}</p><button className="primary" onClick={onTrain}>{fleet ? "Tới Bến Thuyền" : "Tới Bãi Tập Giáo"}</button></>
      ) : (
        <>
          <div className="dispatch-briefing">
            <div>
              <Icon name="hanh_quan" size={28} />
              <div><h3>{flying ? "Quân bay" : fleet ? "Thủy quân" : "Quân bộ"}</h3>{ground && <p>Địa hình · {GROUND_NAME[ground]}</p>}</div>
            </div>
            {outlook && <p className="dispatch-verdict" data-tone={outlook.tone}>{outlook.text}</p>}
          </div>
          <nav className="dispatch-navigation" aria-label="Chuẩn bị đội hình">
            <button type="button" aria-pressed={section === "quân"} onClick={() => setSection("quân")}>Chọn quân</button>
            <button type="button" aria-pressed={section === "tướng"} onClick={() => setSection("tướng")}>Tướng và dự báo</button>
          </nav>
          <div className="march-troops" data-active={section === "quân"}>
            <div className="dispatch-panel-head">
              <h3 className="dispatch-section-title">Đội hình</h3>
              {home.length > 0 && <div className="quick-fill">
                <button onClick={() => setTroops(suggest(camp, site, ground, fits))}>Xếp đầy đạo</button>
                <button disabled={count === 0} onClick={() => setTroops({})}>Bỏ chọn hết</button>
              </div>}
            </div>
            {stepped && ownedLeaders(camp).length > 0 && <ChiefChosen camp={camp} lead={leaders} onBack={() => setChoosing(true)} />}
            {selectedUnit && (
              <section className="dispatch-unit-detail" aria-label="Chỉnh số quân">
                <div className="dispatch-table">
                  <img className="dispatch-table-art" src="/web/sa_ban_dieu_binh.webp" alt="" width={1200} height={800} />
                  <img key={selectedUnit} className="dispatch-unit-portrait" src={figure(parseTroop(selectedUnit).branch)} alt="" />
                  <div className="dispatch-table-caption">
                    <h4>{troopName(selectedUnit)}</h4>
                    <span>{num(picked[selectedUnit] ?? 0)} / {num(camp.troops[selectedUnit] ?? 0)} lính</span>
                  </div>
                </div>
                <div className="dispatch-unit-controls">
                  {gathering && <p>Sức chở mỗi lính {num(loadOf(parseTroop(selectedUnit).branch))}</p>}
                  <Slider value={picked[selectedUnit] ?? 0} label={troopName(selectedUnit)}
                    max={Math.min(camp.troops[selectedUnit] ?? 0, capacity - count + (picked[selectedUnit] ?? 0))}
                    onChange={(n) => setTroops({ ...picked, [selectedUnit]: n })} />
                </div>
              </section>
            )}
            {home.length > 0 && <div className="dispatch-roster" role="group" aria-label="Các loại quân trong trại">
              {home.map((key) => {
                const { branch } = parseTroop(key);
                return (
                  <button key={key} type="button" aria-pressed={selectedUnit === key} onClick={() => focusUnit(key)}>
                    <img src={thumb(branch)} alt="" loading="lazy" />
                    <span>{troopName(key)}</span>
                    <strong data-in-formation={Boolean(picked[key])}>{num(picked[key] ?? 0)} / {num(camp.troops[key] ?? 0)}</strong>
                  </button>
                );
              })}
            </div>}
          </div>
          <div className="march-side" data-active={section === "tướng"}>
            <h3 className="dispatch-section-title">Chỉ huy</h3>
            {!stepped && <LeadPicker run={run} company={company} troops={picked} lead={leaders} onChange={setLeaders} calm={calm} />}
            {canSolo && leaders && (solo
              ? <p className="muted">{GENERAL[leaders.chief].name} đi một mình, nhanh hơn dẫn quân. Tướng tự chịu đòn nên mất máu theo trận.</p>
              : <button onClick={() => setTroops({})}><Icon name="tuong" />Để {GENERAL[leaders.chief].name} đi một mình</button>)}
            {(gathering || haul || raid || shelling || volley || preview || boss || warning || tooFar || problem) && <section className="dispatch-brief" aria-label="Kế hoạch hành quân">
            <h3 className="dispatch-section-title">Kế hoạch hành quân</h3>
            {gathering && <p className="gain"><span>Sức chở</span><span>{num(Math.floor(loadPower(picked)))} / {num(capacity)} một chuyến đầy</span></p>}
            {haul && <p className="gain"><span>Mang về</span><span>{num(haul.amount)} {GOOD_NAME[site!.kind === "node" ? site!.resource : "go"].toLowerCase()}{haul.gems > 0 && ` và ${haul.gems} Ngọc Triều`}, nhặt trong {duration(haul.seconds)}</span></p>}
            {raid && <p className="muted">{site?.kind === "node" && site.mine ? "Thắng đội đang khai thác thì lấy hết phần họ đã đào và ở lại khai thác tiếp. Đội không khai thác thì mất một nửa hàng." : "Thắng thì lấy được một nửa số hàng họ đang giữ, lính của bạn khiêng về."}</p>}
            {haul && foodCut > 0 && site?.kind === "node" && site.resource === "luong" && <p className="warn">Vùng này đang thiếu lương nên hái được ít hơn {Math.round(foodCut * 100)}%.</p>}
            {(shelling || volley) && <p className="muted">{shelling ? SHORE_HINT.sea : SHORE_HINT.land}</p>}
            {preview && <details className="dispatch-extra">
              <summary>Thương vong và phần thưởng</summary>
              <p className="muted">{preview}</p>
            </details>}
            {boss && <p className="muted">Quân đánh trùm không chết, chỉ bị thương nhẹ.</p>}
            {warning && <p className="warn">{warning}</p>}
            {tooFar && <p className="warn">Quân bay chỉ đi được trong vòng {num(range)} ô quanh trại hoặc doanh trại của bạn.</p>}
            {problem && <p className="warn">{problem}</p>}
            </section>}
          </div>
        </>
      )}
      </>))}
    </Sheet>
  );
}
