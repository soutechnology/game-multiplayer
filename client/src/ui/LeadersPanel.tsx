import { Fragment, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import {
  BOND, FACTION_NAME, GENERAL, GENERALS, GROUNDS, GROUND_NAME, REGION, REGIONS, RARITY_NAME, SHARDS, SKILLS, SKILL_MAX,
  FLAME_NAME, leaderAid, viewBlocked,
  bondOf, countTroops, nenText, expToNext, favourName, isGrave, leaderBusy, leaderHp, leaderCap, levelForSkill, nextSkillText, orderText, ownedLeaders, skillBlocked, skillCost, skillText, unlockBlocked, unlockCost,
  tuning, FORCE_NAME, forceOf,
  type CampState, type General, type Ground, type Lead, type OwnedLeader, type Troops, flameRules
} from "@game/shared";
import { figure } from "../site/pictures.ts";
import { leaderLine } from "../fx/lines.ts";
import { hpWait } from "./OutpostCards.tsx";
import { GearTab, WornCells, livePick, type Pick } from "./Gear.tsx";
import { CloseButton, Icon, Progress, SheetPhaseContext, duration, num, type Run } from "./common.tsx";
import { OfficerRoster, OfficerSlots, type Company } from "./LeaderCards.tsx";
import { chooseChief } from "./officers.ts";
import { PairBar, PairBook } from "./PairCards.tsx";

const portrait = (general: General) => `/tuong/${general}.webp`;
export const Portrait = ({ general, size = 56 }: { general: General; size?: number }) => <img className="portrait" src={portrait(general)} alt="" width={size} height={size} loading="lazy" />;
/** Lệnh tướng ở cấp kỹ năng đang có. */
const orderScale = (level: number) => 0.5 + (level - 1) / 8;
/** Mức của lệnh khi kỹ năng đạt cấp cao nhất. Lệnh không tính theo phần trăm thì bỏ trống. */
const orderMax = (general: General, level: number) => {
  const pct = GENERAL[general].text.includes("{p}") && level < SKILL_MAX ? Math.round(tuning().leader[general].power * 100) : 0;
  return pct ? ` Tối đa ${pct}% khi kỹ năng cấp ${SKILL_MAX}.` : "";
};

const TABS = { tuong: "Tướng", ky_nang: "Kỹ năng", trang_bi: "Trang bị" } as const;
type Tab = keyof typeof TABS;
/** Biểu tượng của bốn kỹ năng, theo thứ tự SKILLS. */
const SKILL_ICON = ["tuong", "tan_cong", "ban_do", "lien_minh"] as const;

/** Phòng tướng: tướng đứng trong khung đá cùng ba ô đồ, hàng chân dung để đổi tướng, và ba trang việc bên cạnh. */
export function LeadersPanel({ camp, busy, now, pace, run, adRef, onBuild, onClose }: { adRef: string; camp: CampState; busy: readonly General[]; now: number; pace: number; run: Run; onBuild: () => void; onClose: () => void }) {
  const phase = useContext(SheetPhaseContext);
  const [open, setOpen] = useState<General>(() => ownedLeaders(camp)[0] ?? "kieu_thanh_moc");
  const [tab, setTab] = useState<Tab>("tuong");
  const [picked, setPicked] = useState<Pick>({ at: "worn", kind: "vu_khi" });
  const pick = livePick(camp, picked);
  const own = camp.leaders.owned[open];
  useEffect(() => {
    const close = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    addEventListener("keydown", close);
    return () => removeEventListener("keydown", close);
  }, [onClose]);
  /** Hàng tướng dài hơn khung thì kéo tới tướng đang xem. */
  const team = useRef<HTMLDivElement>(null);
  useEffect(() => { void team.current?.querySelector('[aria-pressed="true"]')?.scrollIntoView({ block: "nearest", inline: "nearest" }); }, [open]);
  const [pairing, setPairing] = useState(false);
  const scrollTeam = (way: 1 | -1) => team.current?.scrollBy({ left: way * team.current.clientWidth * 0.8, behavior: "smooth" });
  const side = useRef<HTMLDivElement>(null);
  useEffect(() => { side.current?.scrollTo(0, 0); }, [open, tab]);
  return (
    <div className={`sheet-back ${phase}`} onPointerDown={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <section className="gear-room" role="dialog" aria-label="Tướng">
        <CloseButton onClick={onClose} />
        <div className={`gear-stage ${own ? "" : "locked"}`}>
          <h2>{GENERAL[open].name}<small>{own ? `Cấp ${own.level}` : camp.leaders.fallen[open] ? "Đã tử trận" : "Chưa có"}</small></h2>
          <img className="body" src={figure(open)} alt="" />
          {own && <WornCells camp={camp} general={open} pick={tab === "trang_bi" ? pick : null} onPick={(next) => { setPicked(next); setTab("trang_bi"); }} />}
        </div>
        <div className="gear-strip">
        <button className="strip-arrow" aria-label="Xem tướng trước" onClick={() => scrollTeam(-1)}>‹</button>
        <div ref={team} className="gear-team">
          {[...ownedLeaders(camp), ...GENERALS.filter((g) => !camp.leaders.owned[g])].map((g) => (
            <button key={g} className={`mate ${camp.leaders.owned[g] ? "" : "locked"}`} aria-label={`${GENERAL[g].name}${camp.leaders.owned[g] ? "" : ", chưa có"}`} aria-pressed={g === open} onClick={() => setOpen(g)}>
              <img src={portrait(g)} alt="" width={44} height={44} loading="lazy" />
            </button>
          ))}
        </div>
        <button className="strip-arrow" aria-label="Xem tướng sau" onClick={() => scrollTeam(1)}>›</button>
        </div>
        <div ref={side} className="gear-side">
          <button className="stone quiet" onClick={() => setPairing(true)}>Cài cặp tướng</button>
          {own ? (
            <>
              <div className="room-tabs" role="tablist">
                {(Object.keys(TABS) as Tab[]).map((t) => <button key={t} role="tab" className="stone quiet" aria-selected={t === tab} onClick={() => setTab(t)}>{TABS[t]}</button>)}
              </div>
              <div key={`${tab}${tab === "trang_bi" ? "" : open}`} className="room-page">
                {tab === "tuong" && <Person adRef={adRef} run={run} general={open} own={own} camp={camp} busy={busy} now={now} pace={pace} onSkills={() => setTab("ky_nang")} />}
                {tab === "ky_nang" && <Skills general={open} own={own} camp={camp} run={run} onBuild={onBuild} />}
                {tab === "trang_bi" && <GearTab camp={camp} general={open} busy={busy} now={now} run={run} pick={pick} onPick={setPicked} />}
              </div>
            </>
          ) : <Recruit key={open} general={open} camp={camp} busy={busy} now={now} pace={pace} run={run} onBuild={onBuild} />}
        </div>
      </section>
      {pairing && <PairBook company={{ camp, busy, now, pace, free: ownedLeaders(camp) }} run={run} onClose={() => setPairing(false)} />}
    </div>
  );
}

/** Chân dung cử động bên câu nói của tướng. Máy tắt chuyển động thì hiện ảnh đứng yên. */
function Greeting({ general }: { general: General }) {
  const [line] = useState(() => leaderLine(general, "chon"));
  const { faction, rarity } = GENERAL[general];
  return (
    <div className="greeting">
      <picture>
        <source media="(prefers-reduced-motion: reduce)" srcSet={portrait(general)} />
        <img src={`/tuong_dong/${general}.webp`} alt="" width={512} height={512} />
      </picture>
      <div><strong className={rarity}>Tướng {RARITY_NAME[rarity]}{faction && ` phe ${FACTION_NAME[faction]}`}</strong><p>{line.text}</p></div>
    </div>
  );
}

/** Tuyệt chiêu của tướng, đứng đầu trang khi mở tướng: tên, tác dụng ở cấp đang có, và có tung trong trận không. */
export function OrderCard({ general, level, children }: { general: General; level: number; children?: ReactNode }) {
  const { order, beats } = GENERAL[general];
  return (
    <div className="order-card">
      <p className="order-name"><small>Tuyệt chiêu</small><strong>{order}</strong><span className="skill-level">Cấp {level}/{SKILL_MAX}</span></p>
      <p>{orderText(general, orderScale(level))}{orderMax(general, level)}</p>
      <p className="order-rage">Tung trong trận khi đầy nộ, kéo dài {beats} nhịp. {rageHint}</p>
      {children}
    </div>
  );
}

function Bond({ general, level }: { general: General; level: number }) {
  const { branch, pair } = GENERAL[general];
  return (
    <>
      {GENERAL[general].nen && <p><strong>Kỹ năng nền riêng, {GENERAL[general].nen.name}:</strong> {nenText(general, level)}</p>}
      {branch && <p><strong>Quân ruột:</strong> {favourName(general)}. Chiếm từ {num(BOND.share * 100)}% đạo thì lệnh mạnh thêm {num(BOND.order * 100)}% và tướng mất máu ít hơn {num(BOND.hurt * 100)}%.</p>}
      {pair && <p><strong>Tài cặp ruột:</strong> {pair}</p>}
    </>
  );
}

function Person({ general, own, camp, busy, now, pace, run, adRef, onSkills }: { run: Run; adRef: string; general: General; own: OwnedLeader; camp: CampState; busy: readonly General[]; now: number; pace: number; onSkills: () => void }) {
  const away = leaderBusy(camp, general, busy, now, pace);
  const hp = leaderHp(camp, general, now, pace);
  /** Còn bao lâu nữa thì ra trận được. Đang ở ngoài thì không đoán, vì tùy nơi đạo quân đứng. */
  const wait = busy.includes(general) ? 0 : own.heldUntil > now ? (own.heldUntil - now) / 1000 : isGrave(hp) ? hpWait(hp, pace) : 0;
  const cap = leaderCap(camp);
  return (
    <>
      <OrderCard general={general} level={own.skills[0]!}><button className="stone quiet" onClick={onSkills}>Xem và rèn 4 kỹ năng</button></OrderCard>
      <Greeting general={general} />
      {away && <p className="stop">{away}{wait > 0 && ` Còn ${duration(wait)}.`}</p>}
      <div className="stat hp"><p><strong>Máu</strong><span>{Math.round(hp)}%{isGrave(hp) && ", đang trọng thương"}</span></p><Progress share={hp / 100} /><small>Nghỉ ở trại hoặc trong doanh trại thì hồi. Đã trọng thương mà đánh tiếp ở vùng giữa thì có thể mất tướng.</small></div>
      {isGrave(hp) && !busy.includes(general) && own.heldUntil <= now && <HealAid general={general} camp={camp} now={now} pace={pace} run={run} adRef={adRef} />}
      <div className="stat"><p><strong>Kinh nghiệm</strong><span>{num(own.exp)} / {num(expToNext(own.level))}</span></p><Progress share={own.exp / expToNext(own.level)} />
        <small>{own.level >= cap ? `Bậc Trại hiện cho tướng lên tới cấp ${cap}. ` : ""}Dẫn quân thắng thú thì lên cấp, phó tướng được một nửa.</small></div>
      <Bond general={general} level={own.skills[0]!} />
    </>
  );
}

/** Số mảnh cùng loại với tướng này, và cách kiếm thêm. */
const Shards = ({ general, camp }: { general: General; camp: CampState }) => {
  const { rarity } = GENERAL[general];
  return <h3>Kỹ năng <span><b>{num(camp.leaders.shards[rarity])}</b> mảnh {RARITY_NAME[rarity]}</span></h3>;
};
const ShardHelp = () => <small className="help">Trận thắng thú đầu tiên mỗi ngày được {SHARDS.daily.su_thi} mảnh sử thi và {SHARDS.daily.huyen_thoai} mảnh huyền thoại. Cứ {SHARDS.winsPerEpic} trận thắng bầy cấp 1 lại được thêm một mảnh sử thi, bầy cấp cao tính nhiều hơn một trận.</small>;
const NeedStone = ({ camp, onBuild }: { camp: CampState; onBuild: () => void }) => (camp.buildings.dai_tuong.level < 1
  ? <div className="need-stone"><p className="stop">Dựng Đá Khắc Tên thì mới chiêu mộ và rèn kỹ năng được.</p><button className="stone quiet" onClick={onBuild}>Xem Đá Khắc Tên</button></div> : null);

/** hideText: phần con đã tự nói tác dụng nên không lặp lại. */
function Skill({ general, index, level, hideText, children }: { general: General; index: number; level: number; hideText?: boolean; children?: ReactNode }) {
  const next = nextSkillText(general, index, level);
  return (
    <div className="skill-stone">
      <span className="cell"><Icon name={SKILL_ICON[index]!} size={40} /></span>
      <div><strong>{SKILLS[index]}</strong><span className="skill-level">Cấp {level}/{SKILL_MAX}</span><i className="gems" role="img" aria-label={`Cấp ${level} trên ${SKILL_MAX}`}>{Array.from({ length: SKILL_MAX }, (_, i) => <i key={i} className={i < level ? "" : "off"} />)}</i></div>
      {children}
      {!hideText && <p>{skillText(general, index, level)}{index === 0 && orderMax(general, level)}</p>}
      {next !== null && <p className="skill-next">{next ? <><b>Cấp {level + 1}:</b> {next}</> : "Kỹ năng này lên cấp không mạnh thêm."}</p>}
    </div>
  );
}

function Skills({ general, own, camp, run, onBuild }: { general: General; own: OwnedLeader; camp: CampState; run: Run; onBuild: () => void }) {
  return (
    <>
      <Shards general={general} camp={camp} />
      <NeedStone camp={camp} onBuild={onBuild} />
      {SKILLS.map((title, i) => {
        const level = own.skills[i]!;
        const cost = skillCost(general, i, level);
        const early = cost !== null && own.level < levelForSkill(level + 1);
        return (
          <Fragment key={title}>{i === 1 && <h3>Kỹ năng nền</h3>}<Skill general={general} index={i} level={level} hideText={i === GROUND_SKILL}>
            {cost === null ? <small>Cao nhất</small> : early ? <small>Cần tướng cấp {levelForSkill(level + 1)}<br />và {cost} mảnh</small>
              : <button className="stone" disabled={skillBlocked(camp, general, i) !== null} onClick={() => void run({ t: "leaderSkill", general, skill: i })}>Rèn, {cost} mảnh</button>}
            {i === GROUND_SKILL && (
              <GroundPick ground={own.ground} level={level} onPick={(ground) => void run({ t: "leaderGround", general, ground })} />
            )}
          </Skill></Fragment>
        );
      })}
      <ShardHelp />
    </>
  );
}
/** Ô địa hình trên bản đồ ứng với từng loại đất. Đất mới lộ ra khi nước rút thì tính theo loại đất của vùng. */
const GROUND_TILE: Record<Ground, string> = {
  rung: "ô có cây rừng", doi_nui: "ô đá", ven_nuoc: "ô bờ nước", dong_co: "ô cỏ", cat: "ô cát", dam_bun: "đáy bùn đã rút nước ở giữa bản đồ", san_ho: "", ron: "lòng chảo giữa bản đồ",
};
const groundWhere = (ground: Ground) => {
  const regions = REGIONS.filter((r) => REGION[r].land === ground).map((r) => REGION[r].name).join(", ");
  return [GROUND_TILE[ground], regions && `đất trống ở vùng ${regions}`].filter(Boolean).join(", và ");
};
const capital = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);

/** Chọn đất quen: nói để làm gì, đang chọn gì, đổi có mất gì và đất đó ở đâu. */
export function GroundPick({ ground, level, onPick }: { ground: Ground | null | undefined; level: number; onPick: (ground: Ground) => void }) {
  const { land, cap } = tuning().lead;
  const bonus = `${num(Math.round((land * level * 1000) / SKILL_MAX) / 10)}%`;
  return (
    <div className="grounds">
      <p><strong>Chọn một loại đất.</strong> Khi tướng này làm chủ tướng và trận đánh diễn ra trên đất đó, cả đạo đánh mạnh hơn {bonus}.</p>
      <div role="group" aria-label="Loại đất quen đánh">
        {GROUNDS.map((g) => <button key={g} aria-pressed={ground === g} onClick={() => onPick(g)}>{ground === g ? "✓ " : ""}{capital(GROUND_NAME[g])}</button>)}
      </div>
      {ground ? <p className="ground-where"><b>Tìm ở đâu:</b> {groundWhere(ground)}. Lúc gửi quân, dòng "Đất ở đây" cho biết chỗ đánh là đất gì.</p>
        : <p className="stop">Bạn chưa chọn nên kỹ năng này chưa có tác dụng.</p>}
      <small>Đổi lúc nào cũng được, không mất gì, tính từ trận kế tiếp. Không tính khi đánh trùm và đánh cửa ải. Cộng chung với Sở trường và Phối hợp tối đa {num(cap * 100)}%.</small>
    </div>
  );
}
/** Kỹ năng Quen đất: người chơi chọn loại đất ngay trong thẻ của nó. */
const GROUND_SKILL = 2;

/** Hai cách chữa ngay một tướng trọng thương, đặt sát thanh máu: xem quảng cáo, hoặc dùng Lửa Thiêng. */
function HealAid({ general, camp, now, pace, run, adRef }: { general: General; camp: CampState; now: number; pace: number; run: Run; adRef: string }) {
  const [watching, setWatching] = useState(false);
  const [failed, setFailed] = useState(false);
  const blocked = window.gameAds ? viewBlocked(camp, now, pace) : "Bản này chưa nối mạng quảng cáo nên chưa xem được.";
  const aid = leaderAid(camp, general, now, pace);
  const watch = async () => {
    setWatching(true);
    setFailed(false);
    try { await window.gameAds!.show(`${adRef}.${general}`); } catch { setFailed(true); }
    setWatching(false);
  };
  return (
    <div className="heal-aid">
      <button className="stone" disabled={watching || blocked !== null} onClick={() => void watch()}>{watching ? "Đang mở quảng cáo" : "Xem quảng cáo để hồi đầy máu"}</button>
      {blocked && <small>{blocked}</small>}
      {failed && <small>Quảng cáo chưa mở được. Bạn thử lại sau.</small>}
      {aid && (
        <button className="stone" aria-label={`${aid.kind === "heal" ? "Chữa" : "Gọi lại ở cấp 1"} bằng ${aid.cost} ${FLAME_NAME}`} disabled={camp.flames.held < aid.cost} onClick={() => void run({ t: "flameLeader", general, count: aid.cost })}>
          Chữa bằng {num(aid.cost)} <Icon name="lua_thieng" size={24} />
        </button>
      )}
    </div>
  );
}

/** Nút dùng Lửa Thiêng gọi lại tướng đã tử trận. */
function FlameAid({ general, camp, busy, now, pace, run }: { general: General; camp: CampState; busy: readonly General[]; now: number; pace: number; run: Run }) {
  const aid = flameRules().dung_khac && camp.flames.held > 0 ? leaderAid(camp, general, now, pace) : null;
  if (aid?.kind !== "revive" || busy.includes(general) || (camp.leaders.owned[general]?.heldUntil ?? 0) > now) return null;
  if (camp.buildings.dai_tuong.level < 1) return null;
  return (
    <button className="stone" aria-label={`${aid.kind === "heal" ? "Chữa" : "Gọi lại ở cấp 1"} bằng ${aid.cost} ${FLAME_NAME}`} disabled={camp.flames.held < aid.cost} onClick={() => void run({ t: "flameLeader", general, count: aid.cost })}>
      Gọi lại ở cấp 1, {num(aid.cost)} <Icon name="lua_thieng" size={24} />
    </button>
  );
}

function Recruit({ general, camp, busy, now, pace, run, onBuild }: { general: General; camp: CampState; busy: readonly General[]; now: number; pace: number; run: Run; onBuild: () => void }) {
  const lost = camp.leaders.fallen[general];
  const blocked = unlockBlocked(camp, general);
  const { name, rarity, seasonal } = GENERAL[general];
  const cost = unlockCost(general);
  const have = camp.leaders.shards[rarity];
  const stone = camp.buildings.dai_tuong.level >= 1;
  return (
    <div className="room-page">
      <OrderCard general={general} level={1} />
      <Greeting general={general} />
      {lost && <p className="stop">{name} đã tử trận lúc cấp {lost.level}. Tuyển lại thì bắt đầu từ cấp 1 và rèn lại kỹ năng.</p>}
      <FlameAid general={general} camp={camp} busy={busy} now={now} pace={pace} run={run} />
      {seasonal && !lost ? <p className="stop">{blocked}</p> : (
        <>
          <div className="stat"><p><strong>Mảnh {RARITY_NAME[rarity]}</strong><span>{num(have)} / {num(cost)}</span></p><Progress share={have / cost} /></div>
          <NeedStone camp={camp} onBuild={onBuild} />
          {stone && <button className="stone" disabled={blocked !== null} onClick={() => void run({ t: "leaderUnlock", general })}>{have < cost ? `Thiếu ${num(cost - have)} mảnh` : `${lost ? "Tuyển lại" : "Chiêu mộ"}, ${num(cost)} mảnh`}</button>}
        </>
      )}
      <Bond general={general} level={1} />
      <p className="help">Chiêu mộ xong mới rèn được. Kỹ năng bắt đầu ở cấp 1, rèn bằng mảnh tướng, và cần tướng cấp {levelForSkill(2)}, {levelForSkill(3)}, {levelForSkill(4)}, {levelForSkill(5)} để lên cấp 2, 3, 4, 5.</p>
      {SKILLS.map((title, i) => <Skill key={title} general={general} index={i} level={1} />)}
      <ShardHelp />
    </div>
  );
}

/** Tướng này hợp với đạo đang chọn tới đâu. */
function Fit({ general, troops }: { general: General; troops: Troops }) {
  if (!countTroops(troops) || !GENERAL[general].branch) return null;
  switch (bondOf(general, troops)) {
    case "ruot": return <p className="good">Hợp quân ruột: lệnh mạnh thêm {num(BOND.order * 100)}%. {GENERAL[general].pair}</p>;
    case "khac": return <p className="warn">Tướng này không quen dẫn {FORCE_NAME[forceOf(troops)]}, lệnh chỉ còn {num(BOND.foreign * 100)}% sức.</p>;
    default: return <p className="muted">Chưa đủ quân ruột. Quân ruột của tướng này: {favourName(general)}.</p>;
  }
}

/** Lệnh tướng tự ra khi nộ đầy, nên chỉ cần nói cho người chơi biết. */
const rageHint = "Nộ tăng dần khi đánh: hạ địch và chịu đòn càng nhiều càng nhanh đầy. Đầy thì tướng tự ra chiêu.";

/** Chọn tướng chính và phó tướng cho đạo quân sắp đi. */
interface LeaderChoice {
  company: Company;
  lead: Lead | null;
  onChange: (lead: Lead | null) => void;
  /** Việc không đánh nhau thì không hỏi lệnh. */
  calm: boolean;
  run: Run;
}

export function LeadPicker({ company, troops, lead, onChange, calm, run }: LeaderChoice & { troops: Troops }) {
  const chief = lead?.chief;
  const { camp } = company;
  const skill = chief && camp.leaders.owned[chief]?.skills[0];
  return (
    <div className="lead">
      <PairBar company={company} lead={lead} onPick={onChange} run={run} />
      <OfficerSlots company={company} lead={lead} onChange={onChange} pairs={camp.leaders.pairs} />
      {!calm && chief && skill != null && <div className="lead-order">
        <Fit general={chief} troops={troops} />
        <details className="dispatch-extra">
          <summary>Tuyệt chiêu {GENERAL[chief].order}</summary>
          <p>{orderText(chief, orderScale(skill))}{orderMax(chief, skill)}{GENERAL[chief].beats > 0 && ` ${rageHint}`}</p>
        </details>
      </div>}
    </div>
  );
}

/** Bước đầu của chuyến khai thác và của đạo mới khi đã có đạo ở ngoài: chọn tướng dẫn đạo, rồi mới tới danh sách lính. */
export function ChiefStep({ freeOnly, company, lead, onChange, calm, onNext, run }: LeaderChoice & { freeOnly: boolean; onNext: () => void }) {
  const chief = lead?.chief ?? null;
  return (
    <div className="chief-step">
      <PairBar company={company} lead={lead} run={run} onPick={(pair) => { onChange(pair); onNext(); }} />
      <h3>Tướng dẫn quân</h3>
      <OfficerRoster company={company} choices={freeOnly ? company.free : ownedLeaders(company.camp)} current={chief}
        onPick={g => onChange(chooseChief(lead, g, company.camp.leaders.pairs))} />
      {chief && <OfficerSlots deputyOnly company={company} lead={lead} onChange={onChange} />}
      {chief && <OrderCard general={chief} level={company.camp.leaders.owned[chief]?.skills[0] ?? 1} />}
      <button className="primary" disabled={!chief} onClick={onNext}>Chọn lính đi theo</button>
      <button onClick={() => { onChange(null); onNext(); }}>Đi không có tướng</button>
    </div>
  );
}

/** Tướng đã chọn, nằm trên đầu danh sách lính. */
export function ChiefChosen({ camp, lead, onBack }: { camp: CampState; lead: Lead | null; onBack: () => void }) {
  return (
    <div className="chief-chosen">
      {lead ? <div>
        {[lead.chief, lead.deputy].map(g => g && <p key={g}><Portrait general={g} size={38} />
          <span><small>{g === lead.chief ? "Tướng dẫn quân" : "Phó tướng"} · Cấp {camp.leaders.owned[g]?.level}</small><b>{GENERAL[g].name}</b></span>
        </p>)}
      </div> : <p>Đạo này đi không có tướng.</p>}
      <button onClick={onBack}>Đổi tướng</button>
    </div>
  );
}
