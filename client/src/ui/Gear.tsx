import { useState } from "react";
import {
  GEAR, GEAR_KINDS, GEAR_RULE, GRADES, GRADE_NAME, TRADE_GRADES, gearLocked, gearName, gearShare,
  type CampState, type GearKind, type General, type Grade,
} from "@game/shared";
import { Icon, num, type Run } from "./common.tsx";

const short = new Intl.NumberFormat("vi-VN", { maximumFractionDigits: 1 });
const bonus = (kind: GearKind, grade: Grade) => `${GEAR[kind].effect} ${short.format(gearShare({ [kind]: grade }, kind) * 100)}%`;

/** Hình của một món. Chưa có món nào hoặc chưa chọn loại thì hiện biểu tượng chung. */
export const GearImage = ({ kind, grade, size = 52 }: { kind: GearKind | null; grade?: Grade | undefined; size?: number }) => (
  kind && grade ? <img src={`/trang_bi/${kind}_${grade}.webp`} alt="" width={size} height={size} loading="lazy" /> : <Icon name={kind ? GEAR[kind].icon : "kho_do"} size={size} />
);

/** Ba món một tướng đang đeo, chọn món khác trong kho ngay tại chỗ. */
export function GearSlots({ camp, general, busy, now, run }: { camp: CampState; general: General; busy: readonly General[]; now: number; run: Run }) {
  const { bag, worn } = camp.leaders.gear;
  const locked = gearLocked(camp, general, busy, now);
  return (
    <>
      <h3>Trang bị</h3>
      <p className="muted">Rớt từ trùm thứ Bảy. Chỉ đồ của tướng chính có tác dụng, phó tướng thì không.</p>
      {locked && <p className="warn">{locked}</p>}
      {GEAR_KINDS.map((kind) => {
        const on = worn[general]?.[kind];
        const choices = GRADES.filter((g) => g === on || bag[`${kind}:${g}`]);
        return (
          <div key={kind} className={`skill gear ${on ?? ""}`}>
            <GearImage kind={kind} grade={on} />
            <div><strong>{on ? gearName(kind, on) : GEAR[kind].name}</strong><p>{on ? `${bonus(kind, on)}.` : choices.length ? "Chưa đeo." : "Chưa có món nào."}</p></div>
            {choices.length > 0 && (
              <select aria-label={`${GEAR[kind].name} đang đeo`} disabled={locked !== null} value={on ?? ""} onChange={(e) => void run({ t: "gearWear", general, kind, grade: (e.target.value || null) as Grade | null })}>
                <option value="">Không đeo</option>{choices.map((g) => <option key={g} value={g}>{GRADE_NAME[g]}, {short.format(gearShare({ [kind]: g }, kind) * 100)}%</option>)}
              </select>
            )}
          </div>
        );
      })}
    </>
  );
}

/** Món chưa ai đeo, món chờ chọn loại, tách và đổi mảnh. */
export function GearStore({ camp, run }: { camp: CampState; run: Run }) {
  const { bag, choice, pieces } = camp.leaders.gear;
  /** Món Quý tách ra thì không lấy lại được, nên bấm hai lần mới tách. */
  const [sure, setSure] = useState<string | null>(null);
  const spare = GEAR_KINDS.flatMap((kind) => GRADES.toReversed().flatMap((grade) => { const count = bag[`${kind}:${grade}`]; return count ? [{ kind, grade, count, key: `${kind}:${grade}` }] : []; }));
  const waiting = GRADES.toReversed().filter((g) => choice[g]);
  return (
    <div className="block">
      <h3>Kho trang bị</h3>
      {!spare.length && !waiting.length && <p className="muted">Kho đang trống. Mỗi trùm thứ Bảy cho một món.</p>}
      {waiting.map((grade) => (
        <div key={grade} className={`skill gear ${grade}`}>
          <GearImage kind={null} />
          <div><strong>{gearName(null, grade)}{choice[grade]! > 1 && ` × ${choice[grade]}`}</strong><p>Chọn một loại để nhận.</p></div>
          <div className="row">{GEAR_KINDS.map((kind) => <button key={kind} className="primary" onClick={() => void run({ t: "gearPick", kind, grade })}>{GEAR[kind].name}</button>)}</div>
        </div>
      ))}
      {spare.map(({ kind, grade, count, key }) => (
        <div key={key} className={`skill gear ${grade}`}>
          <GearImage kind={kind} grade={grade} />
          <div><strong>{gearName(kind, grade)}{count > 1 && ` × ${count}`}</strong><p>{bonus(kind, grade)}.</p></div>
          <button onClick={() => { if (sure !== key) { setSure(key); return; } setSure(null); void run({ t: "gearBreak", kind, grade }); }}>{sure === key ? "Chắc chắn tách" : `Tách, được ${GEAR_RULE.pieces[grade]} mảnh`}</button>
        </div>
      ))}
      <p>Mảnh trang bị: <b>{num(pieces)}</b>. Món thừa thì tách ra mảnh, đủ mảnh thì đổi món tự chọn.</p>
      {TRADE_GRADES.map((grade) => (
        <div key={grade} className="skill">
          <div><strong>Đổi món {GRADE_NAME[grade]}</strong><p>{GEAR_RULE.price[grade]} mảnh một món.</p></div>
          <div className="row">{GEAR_KINDS.map((kind) => <button key={kind} disabled={pieces < GEAR_RULE.price[grade]} onClick={() => void run({ t: "gearTrade", kind, grade })}>{GEAR[kind].name}</button>)}</div>
        </div>
      ))}
    </div>
  );
}
