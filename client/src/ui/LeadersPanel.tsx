import { useState } from "react";
import {
  BATTLE, BRANCH, FACTION_NAME, GENERAL, GENERALS, GENERAL_LEVEL, GROUNDS, GROUND_NAME, RARITY_NAME, SHARDS, SKILLS,
  expToNext, leaderBusy, leaderCap, levelForSkill, orderText, ownedLeaders, skillBlocked, skillCost, skillText, unlockBlocked, unlockCost,
  type CampState, type General, type Ground, type Lead,
} from "@game/shared";
import { leaderLine } from "../fx/lines.ts";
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
    <img src={`/tuong_toan_than/${general}.webp`} alt="" width={720} height={953} />
  </div>
);
/** Lệnh tướng ở cấp kỹ năng đang có. */
const orderScale = (level: number) => 0.5 + (level - 1) / 8;

export function LeadersPanel({ camp, busy, now, run, onBuild, onClose }: { camp: CampState; busy: readonly General[]; now: number; run: Run; onBuild: () => void; onClose: () => void }) {
  const [open, setOpen] = useState<General>(() => ownedLeaders(camp)[0] ?? "kieu_thanh_moc");
  const { owned, shards } = camp.leaders;
  const mine = GENERALS.filter((g) => owned[g]);
  const others = GENERALS.filter((g) => !owned[g]);
  return (
    <Sheet title="Tướng" icon={<img className="sheet-icon" src="/cong_trinh/icon_dai_tuong.webp" alt="" />} onClose={onClose} wide>
      <ul className="shards"><li>Mảnh sử thi <b>{num(shards.su_thi)}</b></li><li className="gold">Mảnh huyền thoại <b>{num(shards.huyen_thoai)}</b></li></ul>
      <p className="muted">Trận thắng thú đầu tiên mỗi ngày được {SHARDS.daily.su_thi} mảnh sử thi và {SHARDS.daily.huyen_thoai} mảnh huyền thoại. Cứ {SHARDS.winsPerEpic} trận thắng thú lại được thêm một mảnh sử thi.</p>
      {camp.buildings.dai_tuong.level < 1 && <><p className="warn">Dựng Đá Khắc Tên thì mới chiêu mộ và rèn kỹ năng được. Tướng đang có vẫn dẫn quân bình thường.</p><button onClick={onBuild}>Xem Đá Khắc Tên</button></>}
      <div className="choices leaders">
        {[...mine, ...others].map((g) => (
          <button key={g} className={`${g === open ? "on" : ""} ${owned[g] ? "" : "locked"} ${GENERAL[g].rarity}`} onClick={() => { setOpen(g); requestAnimationFrame(() => document.querySelector(".leader-card")?.scrollIntoView({ block: "start" })); }}>
            <Portrait general={g} size={96} /><span>{GENERAL[g].name}</span><small>{owned[g] ? `Cấp ${owned[g].level}` : "Chưa có"}</small>
          </button>
        ))}
      </div>
      <LeaderCard key={open} general={open} camp={camp} busy={busy} now={now} run={run} />
    </Sheet>
  );
}

function LeaderCard({ general, camp, busy, now, run }: { general: General; camp: CampState; busy: readonly General[]; now: number; run: Run }) {
  const { name, faction, branch, rarity } = GENERAL[general];
  const own = camp.leaders.owned[general];
  const blocked = own ? null : unlockBlocked(camp, general);
  const away = own && leaderBusy(camp, general, busy, now);
  const [greeting] = useState(() => leaderLine(general, "chon"));
  const until = own ? Math.max(own.restUntil, own.heldUntil) : 0;
  return (
    <div className="block leader-card">
      <Showcase general={general} />
      <div className="hero">
        <div><h2>{name}</h2><p>Tướng {RARITY_NAME[rarity]}{faction && ` phe ${FACTION_NAME[faction]}`}{branch && `, giỏi dẫn ${BRANCH[branch].name}`}.</p></div>
      </div>
      <blockquote className="quote">{greeting.text}</blockquote>
      {away && <p className="warn">{away}{until > now && ` Còn ${duration((until - now) / 1000)}.`}</p>}
      {own ? (
        <>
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
          {!GENERAL[general].seasonal && <button className="primary" disabled={blocked !== null} onClick={() => run({ t: "leaderUnlock", general })}><Icon name="kinh_nghiem" />Chiêu mộ, {unlockCost(general)} mảnh</button>}
        </>
      )}
    </div>
  );
}

/** Chọn tướng chính, phó tướng và nhịp ra lệnh cho đạo quân sắp đi. */
export function LeadPicker({ camp, busy, now, lead, onChange }: { camp: CampState; busy: readonly General[]; now: number; lead: Lead | null; onChange: (lead: Lead | null) => void }) {
  const free = ownedLeaders(camp).filter((g) => !leaderBusy(camp, g, busy, now));
  if (!free.length) return <p className="muted">Không có tướng nào rảnh. Đạo này đi không có tướng.</p>;
  const chief = lead && camp.leaders.owned[lead.chief] ? lead.chief : null;
  const { beats } = GENERAL[chief ?? free[0]!];
  const option = (g: General) => <option key={g} value={g}>{GENERAL[g].name}, cấp {camp.leaders.owned[g]!.level}</option>;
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
            <p className="muted">{GENERAL[chief].order}: {orderText(chief, orderScale(camp.leaders.owned[chief]!.skills[0]))} Thua trận thì tướng nghỉ {GENERAL_LEVEL.restHours} giờ.</p>
          </>
        )}
      </div>
    </div>
  );
}
