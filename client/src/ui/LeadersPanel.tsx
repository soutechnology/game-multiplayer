import { useState } from "react";
import {
  BATTLE, BOND, FACTION_NAME, GENERAL, GENERALS, GROUNDS, GROUND_NAME, RARITY_NAME, SHARDS, SKILLS,
  bondOf, countTroops, expToNext, favourName, isGrave, leaderBusy, leaderHp, leaderCap, levelForSkill, orderText, ownedLeaders, skillBlocked, skillCost, skillText, unlockBlocked, unlockCost,
  FORCE_NAME, forceOf,
  type CampState, type General, type Ground, type Lead, type Troops,
} from "@game/shared";
import { leaderLine } from "../fx/lines.ts";
import { hpText, hpWait } from "./OutpostCards.tsx";
import { GearRoom, GearStrip } from "./Gear.tsx";
import { Icon, Progress, Sheet, duration, num, type Run } from "./common.tsx";

const portrait = (general: General) => `/tuong/${general}.webp`;
export const Portrait = ({ general, size = 56 }: { general: General; size?: number }) => <img className="portrait" src={portrait(general)} alt="" width={size} height={size} loading="lazy" />;
/** Tranh lớn trong thẻ tướng: chân dung cử động và hình cả người. Máy tắt chuyển động thì hiện ảnh đứng yên. */
const Showcase = ({ general }: { general: General }) => (
  <div className="showcase">
    <picture>
      <source media="(prefers-reduced-motion: reduce)" srcSet={portrait(general)} />
      <img src={`/tuong_dong/${general}.webp`} alt="" width={512} height={512} />
    </picture>
    <img src={`/tuong_toan_than/${general}.webp`} alt="" width={880} height={1165} />
  </div>
);
/** Lệnh tướng ở cấp kỹ năng đang có. */
const orderScale = (level: number) => 0.5 + (level - 1) / 8;

export function LeadersPanel({ camp, busy, now, pace, run, onBuild, onClose }: { camp: CampState; busy: readonly General[]; now: number; pace: number; run: Run; onBuild: () => void; onClose: () => void }) {
  const [open, setOpen] = useState<General>(() => ownedLeaders(camp)[0] ?? "kieu_thanh_moc");
  /** Đang ở phòng trang bị. Đóng phòng thì về lại đúng thẻ tướng đang xem. */
  const [gear, setGear] = useState(false);
  const { owned, fallen, shards } = camp.leaders;
  const mine = GENERALS.filter((g) => owned[g]);
  const others = GENERALS.filter((g) => !owned[g]);
  const toCard = () => requestAnimationFrame(() => document.querySelector(".leader-card")?.scrollIntoView({ block: "start" }));
  if (gear) return <GearRoom camp={camp} general={open} busy={busy} now={now} run={run} onGeneral={setOpen} onClose={() => { setGear(false); toCard(); }} />;
  return (
    <Sheet title="Tướng" icon={<img className="sheet-icon" src="/cong_trinh/icon_dai_tuong.webp" alt="" />} onClose={onClose} wide>
      <ul className="shards"><li>Mảnh sử thi <b>{num(shards.su_thi)}</b></li><li className="gold">Mảnh huyền thoại <b>{num(shards.huyen_thoai)}</b></li></ul>
      <p className="muted">Trận thắng thú đầu tiên mỗi ngày được {SHARDS.daily.su_thi} mảnh sử thi và {SHARDS.daily.huyen_thoai} mảnh huyền thoại. Cứ {SHARDS.winsPerEpic} trận thắng thú lại được thêm một mảnh sử thi.</p>
      {camp.buildings.dai_tuong.level < 1 && <><p className="warn">Dựng Đá Khắc Tên thì mới chiêu mộ và rèn kỹ năng được. Tướng đang có vẫn dẫn quân bình thường.</p><button onClick={onBuild}>Xem Đá Khắc Tên</button></>}
      <div className="choices leaders">
        {[...mine, ...others].map((g) => (
          <button key={g} className={`${g === open ? "on" : ""} ${owned[g] ? "" : "locked"} ${GENERAL[g].rarity}`} onClick={() => { setOpen(g); toCard(); }}>
            <Portrait general={g} size={96} /><span>{GENERAL[g].name}</span><small>{owned[g] ? `Cấp ${owned[g].level}${isGrave(leaderHp(camp, g, now, pace)) ? ", trọng thương" : ""}` : fallen[g] ? "Đã tử trận" : "Chưa có"}</small>
          </button>
        ))}
      </div>
      <LeaderCard key={open} general={open} camp={camp} busy={busy} now={now} pace={pace} run={run} onGear={() => setGear(true)} />
    </Sheet>
  );
}

function LeaderCard({ general, camp, busy, now, pace, run, onGear }: { general: General; camp: CampState; busy: readonly General[]; now: number; pace: number; run: Run; onGear: () => void }) {
  const { name, faction, branch, pair, rarity } = GENERAL[general];
  const own = camp.leaders.owned[general];
  const blocked = own ? null : unlockBlocked(camp, general);
  const away = own && leaderBusy(camp, general, busy, now, pace);
  const [greeting] = useState(() => leaderLine(general, "chon"));
  const hp = leaderHp(camp, general, now, pace);
  /** Còn bao lâu nữa thì ra trận được. Đang ở ngoài thì không đoán, vì tùy nơi đạo quân đứng. */
  const wait = !own || busy.includes(general) ? 0 : own.heldUntil > now ? (own.heldUntil - now) / 1000 : isGrave(hp) ? hpWait(hp, pace) : 0;
  const lost = camp.leaders.fallen[general];
  return (
    <div className="block leader-card">
      <Showcase general={general} />
      <div className="hero">
        <div><h2>{name}</h2><p>Tướng {RARITY_NAME[rarity]}{faction && ` phe ${FACTION_NAME[faction]}`}.</p></div>
      </div>
      {branch && <p><strong>Quân ruột:</strong> {favourName(general)}. Quân ruột chiếm từ {num(BOND.share * 100)}% đạo thì lệnh mạnh thêm {num(BOND.order * 100)}% và tướng mất máu ít hơn {num(BOND.hurt * 100)}%.</p>}
      {pair && <p><strong>Tài cặp ruột:</strong> {pair}</p>}
      <blockquote className="quote">{greeting.text}</blockquote>
      {away && <p className="warn">{away}{wait > 0 && ` Còn ${duration(wait)}.`}</p>}
      {lost && <p className="warn">{name} đã tử trận lúc cấp {lost.level}. Tuyển lại thì bắt đầu từ cấp 1 và rèn lại kỹ năng.</p>}
      {own ? (
        <>
          <GearStrip camp={camp} general={general} onOpen={onGear} />
          <p className="gain"><span>Máu tướng</span><span>{hpText(hp)}</span></p>
          <Progress share={hp / 100} />
          <p className="muted">Nghỉ ở trại hoặc trong doanh trại thì hồi. Đã trọng thương mà đánh tiếp ở vùng giữa thì có thể mất tướng.</p>
          <p className="gain"><span>Cấp {own.level}, cao nhất lúc này là {leaderCap(camp)}</span><span>{num(own.exp)} / {num(expToNext(own.level))} kinh nghiệm</span></p>
          <Progress share={own.exp / expToNext(own.level)} />
          <p className="muted">Dẫn quân thắng thú thì lên cấp. Phó tướng được một nửa.</p>
          {SKILLS.map((title, i) => {
            const level = own.skills[i]!;
            const cost = skillCost(general, i, level);
            const stop = skillBlocked(camp, general, i);
            return (
              <div key={title} className="skill">
                <div><strong>{title} cấp {level}</strong><p>{skillText(general, i, level)}</p>{cost !== null && own.level < levelForSkill(level + 1) && <small>Lên cấp {level + 1} cần tướng cấp {levelForSkill(level + 1)}.</small>}</div>
                {cost === null ? <small>Cao nhất</small> : <button disabled={stop !== null} title={stop ?? ""} onClick={() => run({ t: "leaderSkill", general, skill: i })}><Icon name="nang_cap" />Rèn, {cost} mảnh</button>}
              </div>
            );
          })}
          <label className="field">Loại đất quen đánh
            <select value={own.ground ?? ""} onChange={(e) => { if (e.target.value) void run({ t: "leaderGround", general, ground: e.target.value as Ground }); }}>
              <option value="">Chưa chọn</option>{GROUNDS.map((g) => <option key={g} value={g}>{GROUND_NAME[g]}</option>)}
            </select>
          </label>
        </>
      ) : (
        <>
          {SKILLS.map((title, i) => <p key={title}><strong>{title}:</strong> {skillText(general, i, 1)}</p>)}
          {blocked && <p className="warn">{blocked}</p>}
          {(!GENERAL[general].seasonal || lost) && <button className="primary" disabled={blocked !== null} onClick={() => run({ t: "leaderUnlock", general })}><Icon name="kinh_nghiem" />{lost ? "Tuyển lại" : "Chiêu mộ"}, {unlockCost(general)} mảnh</button>}
        </>
      )}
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

/** Chọn tướng chính, phó tướng và nhịp ra lệnh cho đạo quân sắp đi. */
export function LeadPicker({ camp, troops, busy, now, pace, lead, onChange }: { camp: CampState; troops: Troops; busy: readonly General[]; now: number; pace: number; lead: Lead | null; onChange: (lead: Lead | null) => void }) {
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
          <select value={chief ?? ""} onChange={(e) => {
            const next = e.target.value as General | "";
            onChange(next ? { chief: next, beat: lead?.beat ?? 1, ...(lead?.deputy && lead.deputy !== next && { deputy: lead.deputy }) } : null);
          }}><option value="">Không có tướng</option>{free.map(option)}</select>
        </label>
        {chief && lead && (
          <>
            {free.length > 1 && <label className="field">Phó tướng
              <select value={lead.deputy ?? ""} onChange={(e) => onChange({ chief, beat: lead.beat, ...(e.target.value && { deputy: e.target.value as General }) })}><option value="">Không có</option>{free.filter((g) => g !== chief).map(option)}</select>
            </label>}
            {beats > 0 && <label className="field">Ra lệnh {GENERAL[chief].order} ở
              <select value={lead.beat} onChange={(e) => onChange({ ...lead, beat: Number(e.target.value) })}>{Array.from({ length: BATTLE.maxBeats }, (_, i) => <option key={i} value={i + 1}>nhịp {i + 1}</option>)}</select>
            </label>}
            <Fit general={chief} troops={troops} />
            <p className="muted">{GENERAL[chief].order}: {orderText(chief, orderScale(camp.leaders.owned[chief]!.skills[0]))}</p>
          </>
        )}
      </div>
    </div>
  );
}
