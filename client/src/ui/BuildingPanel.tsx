import { useContext, useState } from "react";
import {
  BRANCH, BUILDING, BUILDINGS, GROUND_NAME, MAIN_NEEDS, MAX_LEVEL, NEW_BUILDING, PEOPLE, PRODUCER, POINTS, RESOURCE_NAME, TIER, TIERS, TRAINING,
  atMaxLevel, batchLimit, branchesOf, branchUnlocked, buildJobs, canPay, countTroops, freeBuilders, healPrice, housing, inTraining, isBarracks, isStanding, jobTroops, levelRow, marchPace, parseTroop,
  NAVY, REGION, REGIONAL, REGIONAL_TRAINING, SHIP, TRAIT, isRegional, isShip, learnPrice, regionalBlocked, regionalsOf, specialsFor, specialsHeld, specialsNeeded, troopKey,
  recruitLimit, soldiersTotal, statsOf, studyPrice, trainPrice, tuning, upgradeNeeds, upgradePrice, wardCapacity,
  type Branch, type Building, type CampState, type Need, type Origin, type Study, type Tier, type Troop, type Troops, type Yard,
} from "@game/shared";
import { BoostContext, Cost, FactionContext, Icon, Lack, LoreContext, Sheet, Slider, StatRow, num, type Run } from "./common.tsx";
import { JobLine } from "./JobLine.tsx";

interface Props { building: Building; camp: CampState; origin: Origin; now: number; pace: number; run: Run; onOpen: (building: Building) => void; onPlace: (building: Building) => void; onLeaders: () => void; onClose: () => void }

/** Con số một nhà mang lại ở một cấp. */
function benefits(building: Building, level: number): [string, string][] {
  const row = levelRow(level);
  const produces = PRODUCER[building];
  if (produces) return [[`${RESOURCE_NAME[produces]} mỗi giờ`, num(row.output / POINTS[produces])]];
  if (isBarracks(building)) return [["Lính mỗi mẻ", num(row.capacity * TRAINING.batch)]];
  switch (building) {
    case "nha_chinh": return [["Đạo quân", String(row.armies)], ["Lính mỗi đạo", num(row.capacity)], ["Chỗ ở", num(housing(level))]];
    case "benh_xa": return [["Giường cho lính bị thương", num(row.capacity)]];
    case "kho": return [["Điểm giữ được mỗi loại", num(row.trip * 2)]];
    default: return [];
  }
}

/** Nâng xong thì mở thêm gì. */
function unlocks(building: Building, level: number): string | null {
  if (level > MAX_LEVEL) return null;
  if (building === "nha_chinh") {
    const opened = BUILDINGS.filter((b) => b !== "nha_chinh" && BUILDING[b].opens === level).map((b) => BUILDING[b].name);
    return opened.length ? `Dựng được ${opened.join(", ")}` : `Các nhà khác lên được cấp ${level}`;
  }
  if (isBarracks(building)) {
    const next = branchesOf(building).find((b) => b.level >= level);
    return next ? (next.level === level ? `Mở ${BRANCH[next.branch].name}` : `Cấp ${next.level} mở ${BRANCH[next.branch].name}`) : null;
  }
  if (building === "hoc_vien") {
    const tier = TIERS.find((t) => TIER[t].academy >= level);
    return tier ? `Cấp ${TIER[tier].academy} học được ${TIER[tier].name} để mở lính bậc ${tier}` : null;
  }
  const main = building === "tuong" ? level + 1 : Object.entries(MAIN_NEEDS).find(([, need]) => need![0] === building && need![1] >= level)?.[0];
  return main && Number(main) <= MAX_LEVEL ? `Cần cho Lều Thủ Lĩnh cấp ${main}` : null;
}

export function BuildingPanel(props: Props) {
  const { building, camp, now, run, onClose } = props;
  const info = BUILDING[building];
  const { level } = camp.buildings[building];
  if (level === 0) return <NewBuilding {...props} />;
  return (
    <Sheet title={`${info.name} · cấp ${level}`} icon={<img className="sheet-icon" src={`/svg/ct_${building}.svg`} alt="" />} onClose={onClose}>
      <p className="muted">{info.use}</p>
      {isBarracks(building) && <Training camp={camp} now={now} pace={props.pace} run={run} barracks={building} />}
      {building === "benh_xa" && <Ward {...props} />}
      {building === "hoc_vien" && <Academy {...props} />}
      {building === "dai_tuong" && <button className="primary" onClick={props.onLeaders}>Xem và rèn tướng</button>}
      {building === "nha_chinh" && <People camp={camp} run={run} />}
      <Upgrade {...props} now={now} />
    </Sheet>
  );
}

/** Nhà chưa có hoặc đang dựng. */
function NewBuilding({ building, camp, origin, now, pace, run, onOpen, onPlace, onClose }: Props) {
  const { name, use } = BUILDING[building];
  const job = buildJobs(camp).find((j) => j.kind === "build" && j.building === building);
  const price = upgradePrice(camp, building, origin);
  const [need] = upgradeNeeds(camp, building);
  const busy = freeBuilders(camp) <= 0;
  return (
    <Sheet title={name} icon={<img className="sheet-icon" src={`/svg/ct_${building}.svg`} alt="" />} onClose={onClose}>
      <p className="muted">{use}</p>
      {job ? <JobLine job={job} title="Đang dựng" camp={camp} now={now} run={run} /> : (
        <div className="block">
          {benefits(building, 1).map(([label, value]) => <p key={label} className="gain"><span>{label}</span><b>{value}</b></p>)}
          <Cost cost={price.cost} camp={camp} seconds={price.seconds / pace} />
          {need ? (
            <>
              <p className="warn">{needText(need)}</p>
              <button className="primary" onClick={() => onOpen(need.building)}>Đi tới {BUILDING[need.building].name}</button>
            </>
          ) : (
            <>
              {busy ? <p className="warn">Cả hai đội xây đều đang bận.</p> : <Lack camp={camp} cost={price.cost} />}
              <button className="primary" disabled={busy || !canPay(camp, price.cost)} onClick={() => onPlace(building)}><Icon name="xay_dung" />Chọn chỗ dựng</button>
            </>
          )}
        </div>
      )}
    </Sheet>
  );
}

const needText = ({ building, level }: Need) => (level === 1 ? `Cần dựng ${BUILDING[building].name} trước.` : `Cần ${BUILDING[building].name} cấp ${level} trước.`);

/** Danh sách nhà chưa dựng. Nhà chưa mở thì hiện mờ và ghi còn thiếu gì. */
export function BuildMenu({ camp, onOpen, onPlace, onClose }: Pick<Props, "camp" | "onOpen" | "onPlace" | "onClose">) {
  const waiting = BUILDINGS.filter((b) => !isStanding(camp, b))
    .sort((a, b) => Math.sign(upgradeNeeds(camp, a).length) - Math.sign(upgradeNeeds(camp, b).length) || BUILDING[a].opens - BUILDING[b].opens);
  const ready = freeBuilders(camp) > 0 && canPay(camp, NEW_BUILDING.cost);
  return (
    <Sheet title="Dựng nhà" icon={<img className="sheet-icon" src="/svg/icon_xay_dung.svg" alt="" />} onClose={onClose} wide>
      {waiting.length > 0 && <Cost cost={NEW_BUILDING.cost} camp={camp} />}
      {freeBuilders(camp) <= 0 && <p className="warn">Cả hai đội xây đều đang bận.</p>}
      {waiting.map((b) => {
        const [need] = upgradeNeeds(camp, b);
        return (
          <article key={b} className={`plan ${need ? "locked" : ""}`}>
            <span className="plan-pic"><img src={`/svg/ct_${b}.svg`} alt="" />{need && <Icon name="khoa" size={24} />}</span>
            <div><strong>{BUILDING[b].name}</strong><p className="muted">{BUILDING[b].use}</p>{need && <p className="warn">{needText(need)}</p>}</div>
            {need ? <button onClick={() => onOpen(need.building)}>Xem</button> : <button className="primary" disabled={!ready} onClick={() => onPlace(b)}>Dựng</button>}
          </article>
        );
      })}
      {waiting.length === 0 && <p>Bạn đã dựng đủ mọi loại nhà.</p>}
    </Sheet>
  );
}

function Upgrade({ building, camp, origin, now, pace, run, onOpen }: Props) {
  const { level } = camp.buildings[building];
  const job = buildJobs(camp).find((j) => j.kind === "build" && j.building === building);
  if (job) return <JobLine job={job} title={`Đang nâng lên cấp ${level + 1}`} camp={camp} now={now} run={run} />;
  if (atMaxLevel(camp, building)) return <p className="muted">Đã ở cấp cao nhất.</p>;
  const price = upgradePrice(camp, building, origin);
  const [need] = upgradeNeeds(camp, building);
  const next = benefits(building, level + 1);
  const opens = unlocks(building, level + 1);
  const busy = freeBuilders(camp) <= 0;
  return (
    <div className="block">
      <h3>Nâng lên cấp {level + 1}</h3>
      {benefits(building, level).map(([name, value], i) => (
        <p key={name} className="gain"><span>{name}</span><span>{value} → <b>{next[i]![1]}</b></span></p>
      ))}
      {opens && <p className="gain"><span>Mở tiếp</span><span>{opens}</span></p>}
      <Cost cost={price.cost} camp={camp} seconds={price.seconds / pace} />
      {need ? (
        <>
          <p className="warn">{needText(need)}</p>
          <button className="primary" onClick={() => onOpen(need.building)}>Đi tới {BUILDING[need.building].name}</button>
        </>
      ) : (
        <>
          {busy ? <p className="warn">Cả hai đội xây đều đang bận.</p> : <Lack camp={camp} cost={price.cost} />}
          <button className="primary" disabled={busy || !canPay(camp, price.cost)} onClick={() => run({ t: "upgrade", building })}><Icon name="nang_cap" />Nâng cấp</button>
        </>
      )}
    </div>
  );
}

/** Luyện quân ở một trại hoặc đóng thuyền ở bến, và học lên quân vùng. */
export function Training({ barracks, camp, now, pace, run }: Pick<Props, "camp" | "now" | "pace" | "run"> & { barracks: Yard }) {
  const faster = 1 + useContext(BoostContext)("luyen_binh");
  const lore = useContext(LoreContext);
  const options = [...branchesOf(barracks), ...regionalsOf(barracks).map((branch) => ({ branch, level: REGIONAL_TRAINING.level }))];
  const [branch, setBranch] = useState<Troop>(options[0]!.branch);
  const [learning, setLearning] = useState(true);
  const [tier, setTier] = useState<Tier>(camp.tier);
  const jobs = camp.jobs.filter((j) => (j.kind === "train" || j.kind === "learn") && j.barracks === barracks).sort((a, b) => a.startAt - b.startAt);
  const regional = isRegional(branch) ? branch : null;
  const blocked = regional ? regionalBlocked(camp, regional, { ...lore, now, pace })
    : isShip(branch) && !branchUnlocked(camp, branch) ? `Cần Lều Thủ Lĩnh cấp ${NAVY.level} để đóng thuyền.`
    : isShip(branch) && lore.seaOpensAt > now ? "Biên viễn chưa mở nên chưa tới được Bến Thuyền." : null;
  /** Học lên từ lính chung cùng vai, rẻ hơn luyện mới. */
  const teach = regional !== null && learning;
  const role = BRANCH[branch].role as Branch;
  const priceOf = (n: number) => (teach ? learnPrice(tier, n) : trainPrice(tier, n));
  const one = priceOf(1).cost;
  const affordable = Math.min(...(["luong", "go", "quang"] as const).filter((r) => one[r]).map((r) => Math.floor(camp.resources[r] / one[r]!)));
  const special = regional ? specialsHeld(camp, regional) : Infinity;
  const students = camp.troops[troopKey(role, tier)] ?? 0;
  const max = Math.max(0, Math.min(batchLimit(camp, barracks), teach ? students : recruitLimit(camp), affordable, Math.floor(special / REGIONAL_TRAINING.special)));
  const [wanted, setCount] = useState(20);
  const count = Math.min(wanted, max);
  const price = priceOf(count);
  const info = BRANCH[branch];
  return (
    <div className="block">
      {jobs.map((job) => (job.kind === "train" || job.kind === "learn") && (
        <JobLine key={job.id} job={job} title={`${job.count} ${BRANCH[job.branch].name} bậc ${job.tier}${job.kind === "learn" ? " đang học" : ""}`} camp={camp} now={now} run={run} />
      ))}
      <h3>{barracks === "ben" ? "Đóng thuyền" : "Luyện lính"}</h3>
      <div className="choices">
        {options.map(({ branch: b, level }) => (
          <button key={b} className={b === branch ? "on" : ""} disabled={!isRegional(b) && !isShip(b) && !branchUnlocked(camp, b)} onClick={() => setBranch(b)}>
            <BranchIcon branch={b} /><span>{BRANCH[b].name}</span>{!branchUnlocked(camp, b) ? <small className="with-icon"><Icon name="khoa" size={16} />{isShip(b) ? "Lều" : "Trại"} cấp {level}</small> : isRegional(b) && <small>Quân vùng</small>}
          </button>
        ))}
      </div>
      <StatRow stats={statsOf(tuning().branch[branch], tier)} />
      <p className="muted">
        Đi {(info.speed * marchPace(pace)).toLocaleString("vi-VN", { maximumFractionDigits: 1 })} ô mỗi giây. Khắc {info.beats.map((b) => BRANCH[b].name).join(", ")}.{info.strong.length > 0 && ` Mạnh ở ${info.strong.map((g) => GROUND_NAME[g]).join(", ")}.`}
      </p>
      {isShip(branch) && <p className="muted">{SHIP[branch].use} Thuyền chỉ đánh với thuyền, đi trên Biển Sâu và các con lạch.</p>}
      {regional && (
        <>
          <p>{REGIONAL[regional].who}. {REGIONAL[regional].trait}</p>
          <p className="muted">
            Cùng vai với {BRANCH[role].name}. Đánh trên đất {GROUND_NAME[REGIONAL[regional].land]} mạnh hơn {num(tuning().land.home * 100)}%, ở nơi khác yếu đi {num(tuning().land.away * 100)}%. Tài riêng của cả đạo cần quân này chiếm ít nhất {num(TRAIT.minShare * 100)}%. Mỗi đạo chỉ mang được một loại quân vùng.
          </p>
          {blocked === null && <div className="tabs">
            <button className={learning ? "on" : ""} onClick={() => setLearning(true)}>Cho {BRANCH[role].name} học lên</button>
            <button className={learning ? "" : "on"} onClick={() => setLearning(false)}>Luyện từ đầu</button>
          </div>}
        </>
      )}
      {camp.tier > 1 && (
        <div className="tabs">{TIERS.filter((t) => t <= camp.tier).map((t) => <button key={t} className={t === tier ? "on" : ""} onClick={() => setTier(t)}>Bậc {t}</button>)}</div>
      )}
      {blocked ? <p className="warn">{blocked}</p> : jobs.length >= TRAINING.queue ? <p className="warn">Đã có một mẻ đang luyện và một mẻ chờ.</p> : (
        <>
          <Slider value={count} max={max} onChange={setCount} label="Số lính muốn luyện" />
          <Cost cost={price.cost} camp={camp} seconds={price.seconds / pace / faster} />
          {regional && <p className="gain"><span>Đặc sản cần, 10 lính một phần</span><b>{num(specialsNeeded(count))} / {num(special)}</b></p>}
          {regional && special < 1 && <p className="warn">Đặc sản có thêm khi trại nằm trong vùng, hoặc khi thu thập ở {specialsFor(regional, REGIONAL[regional].land).map((r) => REGION[r].name).join(", ")}.</p>}
          <p className="muted">
            {teach ? `Có ${num(students)} ${BRANCH[role].name} bậc ${tier} ở trong trại. Đang học thì chưa ra trận được, hủy giữa chừng lấy lại được một nửa chi phí.` : recruitLimit(camp) === 0
              ? "Lính đã bằng số dân. Hãy nâng Lều Thủ Lĩnh để có thêm dân."
              : `Lấy ${count} người từ dân, còn ${num(camp.people - inTraining(camp) - count)} dân. Ăn thêm ${num(count * PEOPLE.soldierEatsPerDay)} thức ăn mỗi ngày.`}
          </p>
          <Lack camp={camp} cost={one} />
          <button className="primary" disabled={count < 1} onClick={() => run(teach ? { t: "learn", branch: regional, tier, count } : { t: "train", barracks, branch, tier, count })}>
            {max < 1 ? (teach && !students ? `Chưa có ${BRANCH[role].name} bậc ${tier}` : special < 1 ? "Chưa đủ đặc sản" : "Chưa đủ tài nguyên") : `${teach ? "Cho học" : barracks === "ben" ? "Đóng thuyền cho" : "Luyện"} ${count} lính`}
          </button>
        </>
      )}
    </div>
  );
}
export function BranchIcon({ branch }: { branch: Troop }) {
  return (
    <span className="branch">
      <img src={`/svg/${branch}_${useContext(FactionContext)}.svg`} alt="" height={44} />
      {!isShip(branch) && <Icon name={`vai_${BRANCH[branch].role}`} size={22} />}
    </span>
  );
}

export const troopName = (key: string) => {
  const { branch, tier } = parseTroop(key);
  return `${BRANCH[branch].name}${tier > 1 ? ` bậc ${tier}` : ""}`;
};
export const listTroops = (troops: Troops) => Object.entries(troops).map(([k, n]) => `${num(n)} ${troopName(k)}`).join(", ");

function Ward({ camp, origin, now, pace, run }: Props) {
  const job = camp.jobs.find((j) => j.kind === "heal");
  const hurt = countTroops(camp.wounded);
  const price = healPrice(camp, camp.wounded, origin);
  return (
    <div className="block">
      <p className="gain"><span>Giường đang dùng</span><span>{num(hurt + jobTroops(camp))} / {num(wardCapacity(camp))}</span></p>
      {job?.kind === "heal" && <JobLine job={job} title={`Đang chữa ${listTroops(job.troops)}`} camp={camp} now={now} run={run} />}
      {hurt === 0 ? !job && <p className="muted">Không có ai bị thương. Sau mỗi trận, lính gục được đưa về đây.</p> : (
        <>
          <p>{listTroops(camp.wounded)} đang chờ chữa.</p>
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

function Academy({ camp, now, pace, run }: Props) {
  const faster = 1 + useContext(BoostContext)("nghien_cuu");
  const job = camp.jobs.find((j) => j.kind === "study");
  const row = (study: Study, heading: string) => {
    const price = studyPrice(camp, study);
    if (!price) return <div className="study"><h3>{heading}</h3><p className="muted">Đã học hết.</p></div>;
    const need = camp.buildings.hoc_vien.level < price.academy ? `Cần Vòng Kể Chuyện cấp ${price.academy}.`
      : camp.buildings.nha_chinh.level < price.main ? `Cần Lều Thủ Lĩnh cấp ${price.main}.` : null;
    return (
      <div className="study">
        <h3>{heading}</h3>
        <p>{price.name}</p>
        <Cost cost={price.cost} camp={camp} seconds={price.seconds / pace / faster} />
        {need ? <p className="warn">{need}</p> : <Lack camp={camp} cost={price.cost} />}
        <button className="primary" disabled={Boolean(need) || !canPay(camp, price.cost) || Boolean(job)} onClick={() => run({ t: "study", study })}>{job ? "Đang học thứ khác" : "Học"}</button>
      </div>
    );
  };
  return (
    <div className="block">
      {job?.kind === "study" && <JobLine job={job} title={job.study === "bac_linh" ? `Đang học ${TIER[(camp.tier + 1) as Tier].name}` : "Đang học chuyện đời sống"} camp={camp} now={now} run={run} />}
      {row("bac_linh", "Săn và chiến")}
      {row("doi_song", "Đời sống")}
    </div>
  );
}

function People({ camp, run }: { camp: CampState; run: Run }) {
  const [picked, setPicked] = useState<Troops>({});
  const total = countTroops(picked);
  return (
    <div className="block">
      <p className="gain"><span>Dân</span><span>{num(camp.people)}</span></p>
      <p className="gain"><span>Lính, kể cả ở ngoài trại</span><span>{num(soldiersTotal(camp))}</span></p>
      <p className="gain"><span>Chỗ ở</span><span>{num(housing(camp.buildings.nha_chinh.level))}</span></p>
      <details>
        <summary>Cho lính về làm dân</summary>
        <p className="muted">Mỗi lính về làm dân bớt ăn {PEOPLE.soldierEatsPerDay} và làm thêm {PEOPLE.workPerDay} điểm mỗi ngày.</p>
        {Object.entries(camp.troops).map(([key, have]) => (
          <div key={key}><p>{troopName(key)}</p><Slider value={Math.min(picked[key] ?? 0, have)} max={have} label={troopName(key)} onChange={(n) => setPicked({ ...picked, [key]: n })} /></div>
        ))}
        <button disabled={total === 0} onClick={async () => {
          const troops = Object.fromEntries(Object.entries(picked).filter(([, n]) => n > 0));
          if (await run({ t: "dismiss", troops })) setPicked({});
        }}>Cho {num(total)} lính về làm dân</button>
      </details>
    </div>
  );
}
