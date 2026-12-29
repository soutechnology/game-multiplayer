import { useContext, useEffect, useRef, useState, type ReactNode } from "react";
import {
  BOND, FACTION_NAME, GENERAL, GENERALS, GROUNDS, GROUND_NAME, RAGE_BEATS, RARITY_NAME, SHARDS, SKILLS, SKILL_MAX,
  FLAME_NAME, leaderAid,
  bondOf, countTroops, expToNext, favourName, isGrave, leaderBusy, leaderHp, leaderCap, levelForSkill, nextSkillText, orderText, ownedLeaders, skillBlocked, skillCost, skillText, unlockBlocked, unlockCost,
  tuning, FORCE_NAME, forceOf,
  type CampState, type General, type Ground, type Lead, type OwnedLeader, type Troops, flameRules
} from "@game/shared";
import { leaderLine } from "../fx/lines.ts";
import { hpWait } from "./OutpostCards.tsx";
import { GearTab, WornCells, livePick, type Pick } from "./Gear.tsx";
import { CloseButton, Icon, Progress, SheetPhaseContext, duration, num, type Run } from "./common.tsx";
import { Select } from "./Select.tsx";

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
export function LeadersPanel({ camp, busy, now, pace, run, onBuild, onClose }: { camp: CampState; busy: readonly General[]; now: number; pace: number; run: Run; onBuild: () => void; onClose: () => void }) {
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
  const scrollTeam = (way: 1 | -1) => team.current?.scrollBy({ left: way * team.current.clientWidth * 0.8, behavior: "smooth" });
  const side = useRef<HTMLDivElement>(null);
  useEffect(() => { side.current?.scrollTo(0, 0); }, [open, tab]);
  return (
    <div className={`sheet-back ${phase}`} onPointerDown={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <section className="gear-room" role="dialog" aria-label="Tướng">
        <CloseButton onClick={onClose} />
        <div className={`gear-stage ${own ? "" : "locked"}`}>
          <h2>{GENERAL[open].name}<small>{own ? `Cấp ${own.level}` : camp.leaders.fallen[open] ? "Đã tử trận" : "Chưa có"}</small></h2>
          <img className="body" src={`/tuong_toan_than/${open}.webp`} alt="" width={880} height={1165} />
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
          {own ? (
            <>
              <div className="room-tabs" role="tablist">
                {(Object.keys(TABS) as Tab[]).map((t) => <button key={t} role="tab" className="stone quiet" aria-selected={t === tab} onClick={() => setTab(t)}>{TABS[t]}</button>)}
              </div>
              <div key={`${tab}${tab === "trang_bi" ? "" : open}`} className="room-page">
                {tab === "tuong" && <><FlameAid general={open} camp={camp} busy={busy} now={now} pace={pace} run={run} /><Person general={open} own={own} camp={camp} busy={busy} now={now} pace={pace} /></>}
                {tab === "ky_nang" && <Skills general={open} own={own} camp={camp} run={run} onBuild={onBuild} />}
                {tab === "trang_bi" && <GearTab camp={camp} general={open} busy={busy} now={now} run={run} pick={pick} onPick={setPicked} />}
              </div>
            </>
          ) : <Recruit key={open} general={open} camp={camp} busy={busy} now={now} pace={pace} run={run} onBuild={onBuild} />}
        </div>
      </section>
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

function Bond({ general }: { general: General }) {
  const { branch, pair } = GENERAL[general];
  return (
    <>
      {branch && <p><strong>Quân ruột:</strong> {favourName(general)}. Chiếm từ {num(BOND.share * 100)}% đạo thì lệnh mạnh thêm {num(BOND.order * 100)}% và tướng mất máu ít hơn {num(BOND.hurt * 100)}%.</p>}
      {pair && <p><strong>Tài cặp ruột:</strong> {pair}</p>}
    </>
  );
}

function Person({ general, own, camp, busy, now, pace }: { general: General; own: OwnedLeader; camp: CampState; busy: readonly General[]; now: number; pace: number }) {
  const away = leaderBusy(camp, general, busy, now, pace);
  const hp = leaderHp(camp, general, now, pace);
  /** Còn bao lâu nữa thì ra trận được. Đang ở ngoài thì không đoán, vì tùy nơi đạo quân đứng. */
  const wait = busy.includes(general) ? 0 : own.heldUntil > now ? (own.heldUntil - now) / 1000 : isGrave(hp) ? hpWait(hp, pace) : 0;
  const cap = leaderCap(camp);
  return (
    <>
      <Greeting general={general} />
      {away && <p className="stop">{away}{wait > 0 && ` Còn ${duration(wait)}.`}</p>}
      <div className="stat hp"><p><strong>Máu</strong><span>{Math.round(hp)}%{isGrave(hp) && ", đang trọng thương"}</span></p><Progress share={hp / 100} /><small>Nghỉ ở trại hoặc trong doanh trại thì hồi. Đã trọng thương mà đánh tiếp ở vùng giữa thì có thể mất tướng.</small></div>
      <div className="stat"><p><strong>Kinh nghiệm</strong><span>{num(own.exp)} / {num(expToNext(own.level))}</span></p><Progress share={own.exp / expToNext(own.level)} />
        <small>{own.level >= cap ? `Bậc Trại hiện cho tướng lên tới cấp ${cap}. ` : ""}Dẫn quân thắng thú thì lên cấp, phó tướng được một nửa.</small></div>
      <Bond general={general} />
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

function Skill({ general, index, level, children }: { general: General; index: number; level: number; children?: ReactNode }) {
  const next = nextSkillText(general, index, level);
  return (
    <div className="skill-stone">
      <span className="cell"><Icon name={SKILL_ICON[index]!} size={40} /></span>
      <div><strong>{SKILLS[index]}</strong><span className="skill-level">Cấp {level}/{SKILL_MAX}</span><i className="gems" role="img" aria-label={`Cấp ${level} trên ${SKILL_MAX}`}>{Array.from({ length: SKILL_MAX }, (_, i) => <i key={i} className={i < level ? "" : "off"} />)}</i></div>
      {children}
      <p>{skillText(general, index, level)}{index === 0 && orderMax(general, level)}</p>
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
          <Skill key={title} general={general} index={i} level={level}>
            {cost === null ? <small>Cao nhất</small> : early ? <small>Cần tướng cấp {levelForSkill(level + 1)}<br />và {cost} mảnh</small>
              : <button className="stone" disabled={skillBlocked(camp, general, i) !== null} onClick={() => void run({ t: "leaderSkill", general, skill: i })}>Rèn, {cost} mảnh</button>}
            {i === GROUND_SKILL && (
              <div className="grounds" role="group" aria-label="Loại đất quen đánh">
                {GROUNDS.map((g) => <button key={g} aria-pressed={own.ground === g} onClick={() => void run({ t: "leaderGround", general, ground: g })}>{GROUND_NAME[g].charAt(0).toUpperCase() + GROUND_NAME[g].slice(1)}</button>)}
                {!own.ground && <small>Chọn một loại đất thì kỹ năng này mới có tác dụng.</small>}
              </div>
            )}
          </Skill>
        );
      })}
      <ShardHelp />
    </>
  );
}
/** Kỹ năng Quen đất: người chơi chọn loại đất ngay trong thẻ của nó. */
const GROUND_SKILL = 2;

/** Nút dùng Lửa Thiêng cho tướng: hồi đầy máu, hoặc gọi lại sau khi tử trận. */
function FlameAid({ general, camp, busy, now, pace, run }: { general: General; camp: CampState; busy: readonly General[]; now: number; pace: number; run: Run }) {
  const aid = flameRules().dung_khac && camp.flames.held > 0 ? leaderAid(camp, general, now, pace) : null;
  if (!aid || busy.includes(general) || (camp.leaders.owned[general]?.heldUntil ?? 0) > now) return null;
  if (aid.kind === "revive" && camp.buildings.dai_tuong.level < 1) return null;
  return (
    <button className="stone" disabled={camp.flames.held < aid.cost} onClick={() => void run({ t: "flameLeader", general, count: aid.cost })}>
      {aid.kind === "heal" ? "Hồi đầy máu" : "Gọi lại ở cấp 1"}, {num(aid.cost)} {FLAME_NAME} (đang có {num(camp.flames.held)})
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
      <Bond general={general} />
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
const rageHint = `Vào trận là tướng tự ra lệnh, sau đó cứ ${RAGE_BEATS} nhịp đánh nộ lại đầy và ra lệnh tiếp.`;

/** Chọn tướng chính và phó tướng cho đạo quân sắp đi. */
export function LeadPicker({ camp, troops, busy, now, pace, lead, onChange, calm = false }: { /** Đi việc không đánh nhau thì không hỏi lệnh. */ calm?: boolean; camp: CampState; troops: Troops; busy: readonly General[]; now: number; pace: number; lead: Lead | null; onChange: (lead: Lead | null) => void }) {
  const free = ownedLeaders(camp).filter((g) => !leaderBusy(camp, g, busy, now, pace));
  if (!free.length) return <p className="muted">Không có tướng nào rảnh. Đạo này đi không có tướng.</p>;
  const chief = lead && camp.leaders.owned[lead.chief] ? lead.chief : null;
  const { beats } = GENERAL[chief ?? free[0]!];
  const option = (g: General) => <option key={g} value={g}>{GENERAL[g].name}, cấp {camp.leaders.owned[g]!.level}, {Math.round(leaderHp(camp, g, now, pace))}% máu</option>;
  return (
    <div className="lead">
      {chief && <Portrait general={chief} size={64} />}
      <div>
        <label className="field">Tướng dẫn quân
          <Select value={chief ?? ""} onChange={(v) => {
            const next = v as General | "";
            onChange(next ? { chief: next, ...(lead?.deputy && lead.deputy !== next && { deputy: lead.deputy }) } : null);
          }}><option value="">Không có tướng</option>{free.map(option)}</Select>
        </label>
        {chief && lead && (
          <>
            {free.length > 1 && <label className="field">Phó tướng
              <Select value={lead.deputy ?? ""} onChange={(v) => onChange({ chief, ...(v && { deputy: v as General }) })}><option value="">Không có</option>{free.filter((g) => g !== chief).map(option)}</Select>
            </label>}
            {!calm && <>
              <Fit general={chief} troops={troops} />
              <p className="muted">{GENERAL[chief].order}: {orderText(chief, orderScale(camp.leaders.owned[chief]!.skills[0]))}{orderMax(chief, camp.leaders.owned[chief]!.skills[0])}{beats > 0 && ` ${rageHint}`}</p>
            </>}
          </>
        )}
      </div>
    </div>
  );
}

/** Bước đầu của chuyến khai thác và của đạo mới khi đã có đạo ở ngoài: chọn tướng dẫn đạo, rồi mới tới danh sách lính. */
export function ChiefStep({ freeOnly, camp, busy, now, pace, lead, onChange, calm, onNext }: { /** Chỉ liệt kê tướng đang rảnh. */ freeOnly?: boolean; camp: CampState; busy: readonly General[]; now: number; pace: number; lead: Lead | null; onChange: (lead: Lead | null) => void; /** Việc không đánh nhau thì không hỏi lệnh. */ calm: boolean; onNext: () => void }) {
  const owned = ownedLeaders(camp);
  const free = owned.filter((g) => !leaderBusy(camp, g, busy, now, pace));
  const chief = lead && free.includes(lead.chief) ? lead.chief : null;
  const deputies = free.filter((g) => g !== chief);
  const beats = chief ? GENERAL[chief].beats : 0;
  return (
    <div className="chief-step">
      <div className="chiefs" role="group" aria-label="Tướng dẫn quân">
        {(freeOnly ? free : owned).map((g) => {
          const away = leaderBusy(camp, g, busy, now, pace);
          return (
            <button key={g} disabled={away !== null} aria-pressed={g === chief} title={away ?? undefined}
              onClick={() => onChange({ chief: g, ...(lead?.deputy && lead.deputy !== g && { deputy: lead.deputy }) })}>
              <Portrait general={g} size={72} />
              <b>{GENERAL[g].name}</b>
              <small>{away ? (busy.includes(g) ? "Đang đi vắng" : "Chưa đi được") : `Cấp ${camp.leaders.owned[g]!.level}, ${Math.round(leaderHp(camp, g, now, pace))}% máu`}</small>
            </button>
          );
        })}
      </div>
      {chief && lead && deputies.length > 0 && <label className="field">Phó tướng
        <Select value={lead.deputy ?? ""} onChange={(v) => onChange({ chief, ...(v && { deputy: v as General }) })}>
          <option value="">Không có</option>
          {deputies.map((g) => <option key={g} value={g}>{GENERAL[g].name}, cấp {camp.leaders.owned[g]!.level}</option>)}
        </Select>
      </label>}
      {!calm && chief && beats > 0 && <p className="muted">{GENERAL[chief].order}: {rageHint}</p>}
      <button className="primary" disabled={!chief} onClick={onNext}>Chọn lính đi theo</button>
      <button onClick={() => { onChange(null); onNext(); }}>Đi không có tướng</button>
    </div>
  );
}

/** Tướng đã chọn, nằm trên đầu danh sách lính. */
export function ChiefChosen({ camp, lead, onBack }: { camp: CampState; lead: Lead | null; onBack: () => void }) {
  return (
    <div className="chief-chosen">
      {lead && <Portrait general={lead.chief} size={56} />}
      <p>{lead ? <><b>{GENERAL[lead.chief].name}</b> <small>cấp {camp.leaders.owned[lead.chief]?.level}{lead.deputy && `, phó tướng ${GENERAL[lead.deputy].name}`}</small></> : "Đạo này đi không có tướng."}</p>
      <button onClick={onBack}>Đổi tướng</button>
    </div>
  );
}
