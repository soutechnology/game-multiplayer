import { useEffect, useContext, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { ratesPerHour, stockWithYard,
  BRANCH, BUILDING, BUILDINGS, FACTION_NAME, GROUND_NAME, NEW_BUILDING, PEOPLE, PRODUCER, POINTS, RESOURCES, RESOURCE_NAME, SIZE, SIZE_NAME, TIER, TIERS, TRAINING, safeStock, vaultHold,
  FLAME_NAME, flamesToStudy,
  atMaxSize, batchLimit, branchesOf, branchUnlocked, buildJobs, campRow, canPay, countTroops, freeBuilders, healPrice, housing, inTraining, isBarracks, isStanding, jobTroops, levelRow, marchPace, marksOf, outpostBeds, parseTroop,
  REGIONAL, REGIONAL_TRAINING, AIR, SHIP, TRAIT, FLYER, isFlyer, isFlyerRole, roleName, isRegional, loadOf, isShip, isShipRole, learnPrice, regionalBlocked, regionalsOf, troopKey, MATERIALS, GOOD_NAME, REGION, regionsWith, materialsNeeded, troopMaterial, stockOf,
  recruitLimit, statsOf, studyPrice, perk, researchPrice, TECH, TECHS, TECH_MAX, trainPrice, tuning, upgradeBlocked, upgradePrice, wardCapacity,
  isPromotion, promotable, promoteFrom, promotePrice,
  type Price, type Branch, type Building, type CampState, type Goods, type Origin, type Tier, type Troop, type Troops, type Yard, flameRules
} from "@game/shared";
import { Tabs, duration, BoostContext, Cost, FactionContext, GatherContext, Icon, homeOf, Lack, LoreContext, Sheet, Slider, num, type Run } from "./common.tsx";
import { SkillHead, SkillStage } from "./SkillStage.tsx";
import { CraftPanel, Tidy } from "./CraftPanel.tsx";
import { JobClock, JobLine } from "./JobLine.tsx";
import { HouseStage } from "./HouseStage.tsx";
import { People, listTroops, troopName } from "./PeoplePanel.tsx";
import { TroopPicture } from "./TroopPicture.tsx";

export { listTroops, troopName };

interface Props { building: Building; camp: CampState; origin: Origin; now: number; pace: number; day: number; run: Run; onOpen: (building: Building) => void; onPlace: (building: Building) => void; onLeaders: () => void; onClose: () => void; /** Số doanh trại ngoài đã dựng xong. */ outposts: number; /** Mở từ nút nâng cấp trên bản đồ: bày sẵn phần nâng cấp. */ grow?: boolean }

/** Con số một nhà mang lại ở một cỡ, tính theo Bậc Trại đang có. */
function benefits(building: Building, camp: CampState, size: number): [string, string][] {
  const { share } = SIZE[size]!;
  const { output, capacity } = campRow(camp);
  const produces = PRODUCER[building];
  if (produces) return [[`${RESOURCE_NAME[produces]} mỗi giờ`, num((output * share) / POINTS[produces])]];
  if (isBarracks(building)) return [["Lính mỗi mẻ", num(capacity * share * TRAINING.batch)]];
  switch (building) {
    case "benh_xa": return [["Giường cho lính bị thương", num(Math.max(levelRow(1).capacity, capacity * share))]];
    case "kho": return RESOURCES.map((r) => [`${RESOURCE_NAME[r]} được giữ`, num(Math.floor(vaultHold(camp, r, share)))]);
    case "tuong": return [["Độ bền của rào", num(Math.max(levelRow(1).capacity, capacity * share))]];
    case "hoc_vien": return [["Tốc độ học", `${share * 100}%`]];
    default: return [];
  }
}

export function BuildingPanel(props: Props) {
  const { building, camp, now, run, onClose } = props;
  const reveal = useReveal(props.grow);
  const info = BUILDING[building];
  const resource = PRODUCER[building];
  const { level } = camp.buildings[building];
  if (level === 0) return <NewBuilding {...props} />;
  /** Việc chính làm ở nhà này, mỗi nhà một kiểu. */
  const main = building === "nha_chinh" ? <CraftPanel {...props}><People camp={camp} run={run} /></CraftPanel>
    : isBarracks(building) ? <Training key={building} camp={camp} now={now} pace={props.pace} run={run} barracks={building} onStudy={() => { openTiers = true; props.onOpen("hoc_vien"); }}>{!info.single && <Expand {...props} now={now} />}</Training>
    : building === "benh_xa" ? <><WardBeds camp={camp} outposts={props.outposts} /><Ward {...props} /></>
    : building === "hoc_vien" ? <Academy {...props} now={now} />
    : building === "dai_tuong" ? <Shrine use={info.use} onLeaders={props.onLeaders} />
    : building === "kho" ? <Store camp={camp} />
    : building === "tuong" ? <Rampart camp={camp} use={info.use} />
    : resource ? <Harvest {...props} resource={resource} />
    : <p className="house-lore">{info.use}</p>;
  return (
    <HouseStage
      building={building} onClose={onClose} size={info.single ? undefined : level}
      title={building === "nha_chinh" ? `${info.name}, Bậc Trại ${marksOf(camp)}` : info.name}
      plank={info.single || isBarracks(building) || building === "hoc_vien" ? null : <div ref={reveal}><Upgrade {...props} now={now} hideCurrent /></div>}
    >
      {main}
    </HouseStage>
  );
}

/** Lều thu hoạch: con số mỗi giờ thật to và một nút thu. */
function Harvest({ building, camp, pace, run, resource }: Props & { resource: (typeof RESOURCES)[number] }) {
  return (
    <div className="harvest">
      <p className="house-lore">{BUILDING[building].use}</p>
      <div className="harvest-orb" data-resource={resource}>
        <Icon name={resource} size={88} />
        <strong>{benefits(building, camp, camp.buildings[building].level)[0]?.[1]}</strong>
        <span>{RESOURCE_NAME[resource]} mỗi giờ</span>
      </div>
      <p className="harvest-have">Đang có <b>{num(Math.floor(stockWithYard(camp, resource)))}</b></p>
      <Tidy camp={camp} pace={pace} run={run} />
    </div>
  );
}

/** Hàng rào: tấm khiên ghi độ bền. */
function Rampart({ camp, use }: { camp: CampState; use: string }) {
  return (
    <div className="rampart">
      <div className="rampart-shield"><Icon name="phong_thu" size={72} /><strong>{benefits("tuong", camp, camp.buildings.tuong.level)[0]?.[1]}</strong><span>Độ bền của rào</span></div>
      <p className="house-lore">{use}</p>
    </div>
  );
}

/** Đá Khắc Tên: bia đá gọi các tướng. */
function Shrine({ use, onLeaders }: { use: string; onLeaders: () => void }) {
  return (
    <div className="rampart">
      <p className="house-lore">{use}</p>
      <button className="stone" onClick={onLeaders}><Icon name="tuong" size={30} />Xem và rèn tướng</button>
    </div>
  );
}

/** Cuộn một lần tới phần nâng cấp khi người chơi bấm nút nâng cấp. */
function useReveal(on?: boolean) {
  const ref = useRef<HTMLDivElement & HTMLDetailsElement>(null);
  useEffect(() => { if (on) ref.current?.scrollIntoView({ block: "nearest" }); }, []);
  return ref;
}

/** Hầm trữ: mỗi tài nguyên một chum, mực trong chum là phần đã được che, phần hở ghi trên thẻ đỏ. Vật liệu xếp trên kệ. */
function Store({ camp }: { camp: CampState }) {
  const gather = useContext(GatherContext);
  return (
    <div className="cellar">
      <ul className="jars">
        {RESOURCES.map((r) => {
          const [have, safe] = [Math.floor(stockWithYard(camp, r)), Math.floor(safeStock(camp, r))];
          return (
            <li key={r} data-resource={r}>
              <div className="jar" style={{ "--fill": `${Math.min(100, (have / Math.max(safe, 1)) * 100)}%` } as CSSProperties}><Icon name={r} size={54} /></div>
              <strong>{RESOURCE_NAME[r]}</strong>
              <span>Giữ {num(Math.min(have, safe))} / {num(safe)}</span>
              <b className={have > safe ? "open" : ""}>{have > safe ? `Hở ${num(have - safe)}` : "An toàn"}</b>
            </li>
          );
        })}
      </ul>
      <p className="house-lore">Phần trong chum không bị cướp và không bị thiên tai làm hỏng. Phần hở thì có thể mất.</p>
      <h3>Kệ vật liệu</h3>
      <div className="shelf">
        {MATERIALS.map((m) => <button key={m} className="dk" onClick={() => gather(m)}><Icon name={m} size={52} /><b>{num(Math.floor(stockOf(camp, m)))}</b><strong>{GOOD_NAME[m]}</strong><small>{homeOf(m)}</small></button>)}
      </div>
      <p className="house-lore">Vật liệu dùng luyện quân đặc biệt, không ai cướp được. Bấm vào một thứ để tìm mỏ gần nhất.</p>
    </div>
  );
}

/** Nhà chưa có hoặc đang dựng: bãi đất trống với bóng mờ của nhà sắp dựng. */
function NewBuilding(props: Props) {
  const { name, use } = BUILDING[props.building];
  return (
    <HouseStage building={props.building} title={name} size={0} onClose={props.onClose}>
      <div className="house-plank"><p>{use}</p><BuildSteps {...props} /></div>
    </HouseStage>
  );
}

/** Những gì cần để dựng một nhà: công dụng bằng số, giá và nút chọn chỗ. */
function BuildSteps({ building, camp, origin, now, pace, run, onOpen, onPlace }: Pick<Props, "building" | "camp" | "origin" | "now" | "pace" | "run" | "onOpen" | "onPlace">) {
  const job = buildJobs(camp).find((j) => j.kind === "build" && j.building === building);
  if (job) return <JobLine job={job} title="Đang dựng" camp={camp} now={now} run={run} />;
  const price = upgradePrice(camp, building, origin);
  const blocked = upgradeBlocked(camp, building);
  const busy = freeBuilders(camp) <= 0;
  return (
    <div className="block">
      {benefits(building, camp, 1).map(([label, value]) => <p key={label} className="gain"><span>{label}</span><b>{value}</b></p>)}
      <Cost cost={price.cost} camp={camp} seconds={price.seconds / pace} />
      {blocked ? (
        <>
          <p className="warn">{blocked}</p>
          <button className="primary" onClick={() => onOpen("nha_chinh")}>Xem các nghề</button>
        </>
      ) : (
        <>
          {busy ? <p className="warn">Cả hai đội xây đều đang bận.</p> : <Lack camp={camp} cost={price.cost} />}
          <button className="primary" disabled={busy || !canPay(camp, price.cost)} onClick={() => onPlace(building)}><Icon name="xay_dung" />Chọn chỗ dựng</button>
        </>
      )}
    </div>
  );
}

/** Nhà chưa dựng xếp thành lưới hình và tên, bấm vào nhà nào thì xem công dụng và giá của nhà đó. Nhà chưa mở thì hiện mờ, ghi Bậc Trại cần có và đứng sau theo thứ tự sẽ mở. */
export function BuildMenu(props: Pick<Props, "camp" | "origin" | "now" | "pace" | "run" | "onOpen" | "onPlace" | "onClose">) {
  const { camp, onClose } = props;
  const opensAt = (b: Building) => (upgradeBlocked(camp, b) === null ? 0 : BUILDING[b].marks ?? 0);
  const waiting = BUILDINGS.filter((b) => !isStanding(camp, b)).sort((a, b) => opensAt(a) - opensAt(b));
  const [picked, setPicked] = useState<Building | null>(null);
  const chosen = picked && waiting.includes(picked) ? picked : waiting[0];
  return (
    <Sheet title="Dựng nhà" icon={<Icon name="xay_dung" size={52} />} onClose={onClose} wide>
      {chosen ? (
        <div className="build">
          <div className="choices build-grid">
            {waiting.map((b) => {
              const locked = upgradeBlocked(camp, b) !== null;
              return (
                <button key={b} className={`${b === chosen ? "on" : ""} ${locked ? "locked" : ""}`} aria-pressed={b === chosen} onClick={() => setPicked(b)}>
                  <img src={`/cong_trinh/icon_${b}.webp`} alt="" />{BUILDING[b].name}{locked && <><small>Bậc Trại {BUILDING[b].marks}</small><Icon name="khoa" size={20} /></>}
                </button>
              );
            })}
          </div>
          <article className="build-info" aria-live="polite">
            <header><img src={`/cong_trinh/icon_${chosen}.webp`} alt="" /><h3>{BUILDING[chosen].name}</h3></header>
            <p>{BUILDING[chosen].use}</p>
            <BuildSteps {...props} building={chosen} />
          </article>
        </div>
      ) : <p>Bạn đã dựng đủ mọi loại nhà.</p>}
    </Sheet>
  );
}

function Upgrade({ building, camp, origin, now, pace, run, onOpen, hideCurrent }: Props & { hideCurrent?: boolean }) {
  const { level } = camp.buildings[building];
  const job = buildJobs(camp).find((j) => j.kind === "build" && j.building === building);
  if (job) return <JobLine job={job} title={`Đang nâng cấp lên cỡ ${SIZE_NAME[level + 1]}`} camp={camp} now={now} run={run} />;
  if (atMaxSize(camp, building)) return <>{!hideCurrent && <Now building={building} camp={camp} />}{hideCurrent && <h3>Đã đạt cỡ lớn nhất</h3>}<p className="muted">{!hideCurrent && "Nhà đã ở cỡ lớn nhất. "} Lên Bậc Trại thì các số này tăng theo.</p></>;
  const price = upgradePrice(camp, building, origin);
  const blocked = upgradeBlocked(camp, building);
  const next = benefits(building, camp, level + 1);
  const busy = freeBuilders(camp) <= 0;
  return (
    <div className="block">
      <h3>Nâng cấp lên cỡ {SIZE_NAME[level + 1]}</h3>
      {benefits(building, camp, level).map(([name, value], i) => (
        <p key={name} className="gain"><span>{name}</span><span>{value} → <b>{next[i]![1]}</b></span></p>
      ))}
      <Cost cost={price.cost} camp={camp} seconds={price.seconds / pace} />
      {blocked ? (
        <>
          <p className="warn">{blocked}</p>
          <button className="primary" onClick={() => onOpen("nha_chinh")}>Xem các nghề</button>
        </>
      ) : (
        <>
          {busy ? <p className="warn">Cả hai đội xây đều đang bận.</p> : <Lack camp={camp} cost={price.cost} />}
          <button className="primary" disabled={busy || !canPay(camp, price.cost)} onClick={() => run({ t: "upgrade", building })}><Icon name="nang_cap" />Nâng cấp nhà</button>
        </>
      )}
    </div>
  );
}

const Now = ({ building, camp }: Pick<Props, "building" | "camp">) => benefits(building, camp, camp.buildings[building].level).map(([name, value]) => <p key={name} className="gain"><span>{name}</span><b>{value}</b></p>);

/** Luyện quân ở một trại hoặc đóng thuyền ở bến, và học lên quân vùng. */
type Way = "train" | "promote" | "learn";
/** Lần trước chọn loại nào, bậc nào ở từng trại, để mở lại là bấm luyện tiếp được ngay. */
const lastPick = new Map<Yard, { branch: Troop; tier: Tier; top: Tier }>();
export function Training({ barracks, camp, now, pace, run, onStudy, children }: Pick<Props, "camp" | "now" | "pace" | "run"> & { barracks: Yard; /** Mở nơi học bậc lính mới. */ onStudy?: () => void; children?: ReactNode }) {
  const faster = (1 + useContext(BoostContext)("luyen_binh")) * (1 + perk(camp, "train"));
  const lore = useContext(LoreContext);
  const options = [...branchesOf(barracks), ...regionalsOf(barracks, lore.faction).map((branch) => ({ branch, marks: REGIONAL_TRAINING.marks }))];
  const [branch, setBranch] = useState<Troop>(options.find((o) => o.branch === lastPick.get(barracks)?.branch)?.branch ?? options[0]!.branch);
  /** null là chưa bấm chọn: lấy cách rẻ nhất đang làm được. */
  const [picked, setWay] = useState<Way | null>(null);
  // Vừa học xong bậc mới thì mở thẳng bậc đó.
  const [tier, setTier] = useState<Tier>(() => { const last = lastPick.get(barracks); return last && last.top === camp.tier ? last.tier : camp.tier; });
  const pick = (b: Troop, t: Tier) => { setBranch(b); setTier(t); setWay(null); setCount(Infinity); if (t <= camp.tier) lastPick.set(barracks, { branch: b, tier: t, top: camp.tier }); };
  /** Bậc chưa học vẫn bấm xem được hình và sức mạnh, chỉ chưa luyện được. */
  const unlearned = tier > camp.tier;
  const jobs = camp.jobs.filter((j) => (j.kind === "train" || j.kind === "learn") && j.barracks === barracks).sort((a, b) => a.startAt - b.startAt);
  const regional = isRegional(branch) ? branch : null;
  const blocked = regional ? regionalBlocked(camp, regional, { ...lore, now, pace })
    : isShip(branch) && !branchUnlocked(camp, branch) ? `Cần Bậc Trại ${SHIP[branch].marks} để đóng ${BRANCH[branch].name}.`
    : isFlyer(branch) && !branchUnlocked(camp, branch) ? `Cần Bậc Trại ${FLYER[branch].marks} để luyện ${BRANCH[branch].name}.`
    : isShip(branch) && lore.seaOpensAt > now ? "Biên viễn chưa mở nên chưa tới được Bến Thuyền." : null;
  const role = BRANCH[branch].role as Branch;
  const students = regional ? camp.troops[troopKey(role, tier)] ?? 0 : 0;
  const juniors = promotable(camp, branch, tier);
  const material = troopMaterial(branch);
  const held = material ? Math.floor(stockOf(camp, material)) : Infinity;
  const recruits = recruitLimit(camp);
  /** Mỗi cách luyện: có bao nhiêu người, và giá cho chừng ấy người. Nâng bậc không tốn vật liệu. */
  const sources: Record<Way, { people: number; price: (n: number) => Price }> = {
    promote: { people: juniors, price: (n) => promotePrice(tier, promoteFrom(camp, branch, tier, n)) },
    learn: { people: students, price: (n) => learnPrice(tier, n) },
    train: { people: recruits, price: (n) => trainPrice(tier, n) },
  };
  const ways: Way[] = [...(juniors > 0 ? ["promote" as const] : []), ...(regional ? ["learn" as const] : []), "train"];
  const way = picked && ways.includes(picked) ? picked : ways.find((w) => sources[w].people > 0) ?? "train";
  const source = sources[way];
  const costly = material !== null && way !== "promote";
  const priceOf = source.price;
  const cap = Math.max(0, Math.min(batchLimit(camp, barracks), source.people, costly ? Math.floor(held / REGIONAL_TRAINING.material + 1e-6) : Infinity));
  /** Trả nổi tối đa bao nhiêu. Giá nâng bậc không đều theo đầu người nên dò chia đôi. */
  let max = 0;
  for (let high = cap; max < high;) {
    const mid = Math.ceil((max + high) / 2);
    if (canPay(camp, priceOf(mid).cost)) max = mid; else high = mid - 1;
  }
  /** Mở ra là đầy một mẻ, chỉ còn bấm luyện. */
  const [wanted, setCount] = useState(Infinity);
  const count = Math.min(wanted, max);
  const price = priceOf(count);
  const one = source.people > 0 ? priceOf(1).cost : {};
  const withMaterial = (cost: Goods, n: number): Goods => (costly ? { ...cost, [material!]: materialsNeeded(n) } : cost);
  const info = BRANCH[branch];
  const tiers = TIERS.filter((t) => t <= camp.tier);
  const ratio = (tuning().tier[tier] / tuning().tier[1]).toLocaleString("vi-VN", { maximumFractionDigits: 1 });
  const faction = useContext(FactionContext);
  const tag = regional ? (REGIONAL[regional].faction ? "Lính riêng" : "Quân vùng") : roleName(info.role) && `Vai ${roleName(info.role)}`;
  const stats = statsOf(tuning().branch[branch], tier);
  /** Vạch so với loại lính đứng đầu chỉ số đó trong cùng trại, cùng bậc. */
  const old = way === "promote" ? statsOf(tuning().branch[branch], parseTroop(Object.keys(promoteFrom(camp, branch, tier, 1))[0]!).tier) : null;
  const best = options.map((o) => statsOf(tuning().branch[o.branch], tier));
  const bars = ([["Tấn công", "attack"], ["Máu", "hp"], ["Giáp", "armor"], ["Xuyên giáp", "pierce"], ["Tốc độ đánh", "rate"]] as const)
    .map(([label, key]) => [label, stats[key], stats[key] / Math.max(...best.map((b) => b[key]), 1e-9), old ? stats[key] - old[key] : 0] as const);
  return (
    <div className="drill">
      <div className="drill-rail">
        {options.map(({ branch: b, marks }) => {
          const locked = !branchUnlocked(camp, b);
          return (
            <button key={b} className={`dk ${b === branch ? "on" : ""} ${locked ? "locked" : ""}`} aria-pressed={b === branch} disabled={!isRegional(b) && !isShip(b) && !isFlyer(b) && locked} onClick={() => pick(b, tier)}>
              <TroopPicture troop={b} faction={faction} tier={tier} /><span>{BRANCH[b].name}</span>{locked && <small aria-label={`Cần Bậc Trại ${marks}`}><Icon name="khoa" size={13} />{marks}</small>}
            </button>
          );
        })}
      </div>

      <section className="drill-stage">
        <header><h3>{info.name}</h3>{tag && <span>{tag}</span>}</header>
        <div className={`drill-art ${branchUnlocked(camp, branch) ? "" : "locked"}`}><TroopPicture key={branch} troop={branch} faction={faction} tier={tier} eager /></div>
        <dl className="drill-stats">
          {bars.map(([label, value, share, more]) => <div key={label}><dt>{label}</dt><dd className="bar" aria-hidden="true"><i style={{ width: `${share * 100}%` }} /></dd><dd>{more > 0.05 && <em>+{more.toLocaleString("vi-VN", { maximumFractionDigits: 1 })}</em>}{value.toLocaleString("vi-VN", { maximumFractionDigits: 1 })}</dd></div>)}
        </dl>
        <details className="drill-more">
          <summary>Chi tiết</summary>
          {regional && <p>{REGIONAL[regional].who}. {REGIONAL[regional].trait}</p>}
          {isShip(branch) && <p>{SHIP[branch].who}. {SHIP[branch].use}</p>}
          {isFlyer(branch) && <p>{FLYER[branch].who}. {FLYER[branch].use}</p>}
          <dl className="facts">
            <div><dt>Khắc</dt><dd>{info.beats.map((b) => (isShipRole(b) ? `thuyền vai ${roleName(b)}` : isFlyerRole(b) ? `quân bay vai ${roleName(b)}` : BRANCH[b].name)).join(", ")}</dd></div>
            {info.strong.length > 0 && <div><dt>Mạnh ở</dt><dd>{info.strong.map((g) => GROUND_NAME[g]).join(", ")}</dd></div>}
            <div><dt>Đi mỗi giây</dt><dd>{(tuning().speed[branch] * marchPace(pace)).toLocaleString("vi-VN", { maximumFractionDigits: 1 })} ô</dd></div>
            {!isFlyer(branch) && <div><dt>Sức chở khi thu thập</dt><dd>{loadOf(branch).toLocaleString("vi-VN")}</dd></div>}
          </dl>
          {isShip(branch) && <p className="muted">Thuyền chỉ đánh với thuyền, đi trên Biển Sâu và các con lạch.</p>}
          {isFlyer(branch) && <p className="muted">Bay qua đất, nước và núi, trong vòng {AIR.range} ô quanh trại hoặc doanh trại của bạn. Quân đánh gần chỉ đánh được quân bay bằng {num(AIR.melee * 100)}% sức, quân bắn và ném thì đủ sức. {BRANCH.cung_bup.name}, {BRANCH.lao_day.name} và thuyền ném khắc quân bay. Quân bay không chiếm cờ, không vây trại và không khai thác.</p>}
          {regional && <p className="muted">Cùng vai với {BRANCH[role].name}. Đánh trên đất {GROUND_NAME[REGIONAL[regional].land]} mạnh hơn {num((REGIONAL[regional].faction ? tuning().land.own : tuning().land.home) * 100)}%{REGIONAL[regional].faction ? `. Chỉ người phe ${FACTION_NAME[REGIONAL[regional].faction]} luyện được, trại ở đâu cũng luyện được` : `, ở nơi khác yếu đi ${num(tuning().land.away * 100)}%`}. Tài riêng của cả đạo cần quân này chiếm ít nhất {num(TRAIT.minShare * 100)}%. Mỗi đạo chỉ mang được một loại quân vùng.</p>}
          {tiers.length > 1 && <p className="muted">{tier > 1 ? `Bậc ${tier} mạnh gấp ${ratio} bậc 1, ăn như nhau. ` : ""}Nâng lính cũ chỉ trả phần tài nguyên chênh giữa hai bậc và không lấy thêm dân.</p>}
          {regional && <p className="muted">Đổi từ {BRANCH[role].name} rẻ hơn luyện mới. Đang đổi thì chưa ra trận được, hủy giữa chừng lấy lại một nửa chi phí.</p>}
        </details>
      </section>

      <section className="drill-order">
        {jobs.map((job) => (job.kind === "train" || job.kind === "learn") && (
          <JobLine key={job.id} job={job} title={`${job.count} ${BRANCH[job.branch].name} bậc ${job.tier}${job.kind !== "learn" ? "" : isPromotion(job) ? " đang lên bậc" : " đang đổi"}`} camp={camp} now={now} run={run} />
        ))}
        <div className="drill-tiers">
          {TIERS.map((t) => <button key={t} className={`dk ${t === tier ? "on" : ""}`} aria-pressed={t === tier} onClick={() => pick(branch, t)}><b>Bậc {t}</b>{t > camp.tier ? <small>chưa học</small> : <small>có {num(camp.troops[troopKey(branch, t)] ?? 0)}</small>}</button>)}
        </div>
        {!blocked && !unlearned && ways.length > 1 && (
          <div className="drill-ways">
            {ways.map((w) => (
              <button key={w} className={`dk ${w === way ? "on" : ""}`} aria-pressed={w === way} onClick={() => { setWay(w); setCount(Infinity); }}>
                <b>{w === "promote" ? "Nâng lính cũ" : w === "learn" ? `Đổi ${BRANCH[role].name}` : "Luyện mới"}</b><small>{w === "train" ? "lấy từ dân" : `có ${num(sources[w].people)}`}</small>
              </button>
            ))}
          </div>
        )}
        {blocked ? <p className="warn">{blocked}</p> : unlearned ? (
          <>
            <p className="muted">{tier > camp.tier + 1 ? `Học xong bậc ${tier - 1} rồi mới học được bậc ${tier}.` : `Học bậc ${tier} ở ${BUILDING.hoc_vien.name} là luyện được loại lính này.`}</p>
            {onStudy && <button className="primary" onClick={onStudy}>Học bậc {camp.tier + 1}</button>}
          </>
        ) : jobs.length >= TRAINING.queue ? <p className="warn">Đã có một mẻ đang luyện và một mẻ chờ.</p> : (
          <>
            <Slider value={count} max={max} onChange={setCount} label="Số lính muốn luyện" />
            <Cost cost={withMaterial(price.cost, count)} camp={camp} seconds={price.seconds / pace / faster} />
            {material && costly && held < 1 && <p className="muted">{GOOD_NAME[material]} lấy ở đất {homeOf(material)}: {regionsWith(material).map((r) => REGION[r].name).join(", ")}.</p>}
            {way === "train" && recruits === 0 && <p className="warn">Lính đã bằng số dân. Hãy lên Bậc Trại để có thêm chỗ ở cho dân.</p>}
            {way === "train" && count > 0 && <FoodAfter camp={camp} more={count} quiet />}
            <Lack camp={camp} cost={withMaterial(one, 1)} />
            <button className="primary" disabled={count < 1} onClick={() => run(way === "promote" ? { t: "promote", branch, tier, count } : way === "learn" ? { t: "learn", branch: regional!, tier, count } : { t: "train", barracks, branch, tier, count })}>
              {max < 1 ? (way === "learn" && !students ? `Chưa có ${BRANCH[role].name} bậc ${tier}` : way === "train" && recruits === 0 ? "Chưa đủ dân" : costly && held < 1 ? `Chưa có ${GOOD_NAME[material!].toLowerCase()}` : "Chưa đủ tài nguyên")
                : way === "promote" ? `Nâng ${num(count)} lính lên bậc ${tier}` : `${way === "learn" ? "Đổi" : barracks === "ben" ? "Đóng thuyền cho" : "Luyện"} ${num(count)} lính${tiers.length > 1 ? ` bậc ${tier}` : ""}`}
            </button>
          </>
        )}
        {children}
      </section>
    </div>
  );
}

/** Phần nâng cấp trại gập lại dưới phần luyện, để không lẫn hai việc. Đang nâng cấp thì mở sẵn cho thấy đồng hồ. */
function Expand(props: Props) {
  const { building, camp } = props;
  const { level } = camp.buildings[building];
  const busy = buildJobs(camp).some((j) => j.kind === "build" && j.building === building);
  const [open, setOpen] = useState(Boolean(props.grow));
  const reveal = useReveal(props.grow);
  const top = atMaxSize(camp, building);
  const [now] = benefits(building, camp, level);
  const next = top ? undefined : benefits(building, camp, level + 1)[0];
  return (
    <details ref={reveal} className="expand" open={open || busy} onToggle={(e) => setOpen(e.currentTarget.open)}>
      <summary>{!top && <Icon name="nang_cap" size={28} />}<span>{top ? "Trại đã ở cỡ lớn nhất" : `Nâng cấp trại lên cỡ ${SIZE_NAME[level + 1]}`}</span>{now && <small>{now[0]} <b>{now[1]}{next && ` → ${next[1]}`}</b></small>}</summary>
      <Upgrade {...props} />
    </details>
  );
}
/** Đề xuất 4: thức ăn lên xuống mỗi giờ sau khi luyện xong mẻ đang chọn. */
function FoodAfter({ camp, more, quiet }: { camp: CampState; more: number; /** Chỉ lên tiếng khi thức ăn sẽ giảm. */ quiet?: boolean }) {
  const { income, eaten } = ratesPerHour(camp);
  const net = income.luong - eaten - (more * PEOPLE.soldierEatsPerDay) / 24;
  if (net >= 0) return quiet ? null : <p className="muted">Luyện xong, thức ăn vẫn tăng {num(Math.floor(net))} mỗi giờ.</p>;
  return <p className="warn">Luyện xong, thức ăn sẽ giảm {num(Math.ceil(-net))} mỗi giờ, kho đủ {duration((stockWithYard(camp, "luong") / -net) * 3600)}. Nhớ cho quân đi lấy thêm.</p>;
}

export function BranchIcon({ branch, tier }: { branch: Troop; tier: Tier }) {
  return (
    <span className="branch">
      <TroopPicture troop={branch} faction={useContext(FactionContext)} tier={tier} height={68} />
      {!isShip(branch) && !isFlyer(branch) && <Icon name={`vai_${BRANCH[branch].role}`} size={22} />}
    </span>
  );
}

/** Mỗi loại lính một dòng, khỏi phải đọc một câu dài. */
function WardRows({ troops, label }: { troops: Troops; label: string }) {
  return (
    <ul className="ward-list" aria-label={label}>
      {Object.entries(troops).filter(([, n]) => n > 0).map(([key, n]) => (
        <li key={key}><BranchIcon {...parseTroop(key)} /><span>{troopName(key)}</span><b>{num(n)}</b></li>
      ))}
    </ul>
  );
}

function WardBeds({ camp, outposts }: Pick<Props, "camp" | "outposts">) {
  const extra = outposts * outpostBeds(camp);
  const beds = wardCapacity(camp) + extra;
  const treating = jobTroops(camp);
  const hurt = countTroops(camp.wounded);
  const used = hurt + treating;
  return (
    <section className="ward-overview" aria-label="Tình hình thương binh">
      <img className="ward-scene" src={used > 0 ? "/web/leu_la_thuoc_dieu_tri.webp" : "/web/leu_la_thuoc.webp"} alt={used > 0 ? "Lính Sào Vót nằm nghỉ trên giường tre trong lều quân y" : ""} />
      <div className="ward-heading">
        <h2>Giường điều trị</h2>
        <p><strong>{num(used)}</strong> / {num(beds)} giường</p>
      </div>
      <meter min={0} max={Math.max(beds, 1)} value={Math.min(used, beds)} aria-label="Giường đang dùng" />
      <dl className="ward-stats">
        <div><dt>Đang chữa</dt><dd>{num(treating)}</dd></div>
        <div><dt>Chờ chữa</dt><dd>{num(hurt)}</dd></div>
        <div><dt>Giường trống</dt><dd>{num(Math.max(0, beds - used))}</dd></div>
      </dl>
      <p className="ward-bed-note">{extra > 0 && <>{num(extra)} giường do doanh trại hỗ trợ. </>}Lính về khi hết giường sẽ không qua khỏi.</p>
    </section>
  );
}

function Ward({ camp, origin, now, pace, run }: Props) {
  const job = camp.jobs.find((j) => j.kind === "heal");
  const hurt = countTroops(camp.wounded);
  const price = healPrice(camp, camp.wounded, origin);
  const treating = job?.kind === "heal" ? countTroops(job.troops) : 0;
  return (
    <div className="block ward">
      {job && <JobLine job={job} title={`Đang chữa ${num(treating)} lính`} camp={camp} now={now} run={run} />}
      {job?.kind === "heal" && <WardRows troops={job.troops} label="Đang chữa" />}
      {hurt === 0 ? !job && <p className="muted">Không có ai bị thương. Sau mỗi trận, lính gục được đưa về đây.</p> : (
        <>
          <h3 className="ward-roster-title">Thương binh chờ chữa</h3>
          <WardRows troops={camp.wounded} label="Đang chờ chữa" />
          <Cost cost={price.cost} camp={camp} seconds={price.seconds / pace} />
          <Lack camp={camp} cost={price.cost} />
          <button className="primary" disabled={Boolean(job) || !canPay(camp, price.cost)} onClick={() => run({ t: "heal" })}>
            {job ? "Đang chữa nhóm trước" : canPay(camp, price.cost) ? "Chữa hết" : "Chưa đủ tài nguyên"}
          </button>
        </>
      )}
    </div>
  );
}

/** Cây nghiên cứu của trại, mỗi lúc học một thứ, chạy song song với việc học bậc lính. */
function Research({ camp, now, pace, run, onClose, onTab }: Pick<Props, "camp" | "now" | "pace" | "run" | "onClose"> & { onTab: (tab: "bac_linh" | "noi") => void }) {
  const faster = 1 + useContext(BoostContext)("nghien_cuu");
  const job = camp.jobs.find((j) => j.kind === "research");
  const nodes = TECHS.map((tech) => {
    const price = researchPrice(camp, tech);
    const level = camp.tech?.[tech] ?? 0;
    return {
      id: tech, icon: `cn_${tech}`, name: TECH[tech].name, level, max: TECH_MAX, price,
      locked: level === 0 && price?.blocked !== null, busy: job?.kind === "research" && job.tech === tech,
      ready: !job && price !== null && price.blocked === null && canPay(camp, price.cost),
    };
  });
  return (
      <SkillStage
        title={BUILDING.hoc_vien.name} scene="hang" nodes={nodes} onClose={onClose}
        bar={<>
          <button className="stone quiet" onClick={() => onTab("bac_linh")}>Bậc lính</button>
          <button className="stone quiet" onClick={() => onTab("noi")}>Nâng cấp hang</button>
        </>}
        detail={(node) => {
          const { use, step } = TECH[node.id];
          const { price } = node;
          return (
            <>
              <SkillHead node={node} use={use} now={gain(node.level * step)} next={price && gain(price.level * step)} />
              {!price ? <p className="muted">Đã đạt cấp cao nhất.</p> : (
                <>
                  <Cost cost={price.cost} camp={camp} seconds={price.seconds / pace / faster} />
                  {price.blocked && <p className="warn">{price.blocked}</p>}
                  {node.busy && job ? <JobClock job={job} title={`nghiên cứu ${TECH[node.id].name}`} camp={camp} now={now} run={run} /> : (
                    <button className="stone" disabled={!node.ready} onClick={() => run({ t: "research", tech: node.id })}>
                      {job ? "Đang bận việc khác" : price.blocked ? "Chưa mở" : node.ready ? "Nghiên cứu" : "Thiếu tài nguyên"}
                    </button>
                  )}
                </>
              )}
            </>
          );
        }}
      />
  );
}
const gain = (share: number) => `${(share * 100).toLocaleString("vi-VN", { maximumFractionDigits: 1 })}%`;

/** Trại luyện bảo đi học bậc mới thì mở thẳng thẻ bậc lính. */
let openTiers = false;

/** Hang Bí Truyền chia ba thẻ: kỹ năng, bậc lính và nới hang. */
function Academy(props: Props) {
  const [tab, setTab] = useState<"ky_nang" | "bac_linh" | "noi">(() => (openTiers ? "bac_linh" : "ky_nang"));
  useEffect(() => { openTiers = false; }, []);
  return (
    <>
      <Tabs value={tab} onChange={setTab} options={[["ky_nang", "Kỹ năng"], ["bac_linh", "Bậc lính"], ["noi", "Nâng cấp hang"]]} />
      {tab === "ky_nang" ? <Research {...props} onTab={setTab} /> : tab === "bac_linh" ? <Tiers {...props} /> : <Upgrade {...props} />}
    </>
  );
}

function Tiers({ camp, now, pace, run }: Props) {
  const faster = 1 + useContext(BoostContext)("nghien_cuu");
  const job = camp.jobs.find((j) => j.kind === "study");
  const price = studyPrice(camp);
  const flames = flameRules().dung_khac && camp.flames.held > 0 ? flamesToStudy(camp) : null;
  return (
    <div className="block">
      {job && <JobLine job={job} title={`Đang học ${TIER[(camp.tier + 1) as Tier].name}`} camp={camp} now={now} run={run} />}
      {!price ? <p className="muted">Đã học hết các bậc lính.</p> : !job && (
        <div className="study">
          <h3>{price.name}</h3>
          <Cost cost={price.cost} camp={camp} seconds={price.seconds / pace / faster} />
          {price.blocked ? <p className="warn">{price.blocked}</p> : <Lack camp={camp} cost={price.cost} />}
          <button className="primary" disabled={price.blocked !== null || !canPay(camp, price.cost)} onClick={() => run({ t: "study" })}>Học</button>
          {flames !== null && !price.blocked && (
            <button disabled={camp.flames.held < flames} onClick={() => run({ t: "flameStudy", count: flames })}>Học bằng {num(flames)} {FLAME_NAME}, không tốn tài nguyên</button>
          )}
        </div>
      )}
    </div>
  );
}
