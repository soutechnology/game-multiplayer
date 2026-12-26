import { useEffect, useRef, useState } from "react";
import {
  BOSS, BOSSES, BOSS_GEAR, GEAR, GEAR_KINDS, GEAR_RULE, GRADES, GRADE_NAME, TRADE_GRADES, gearLocked, gearName, gearShare,
  type CampState, type GearKind, type General, type Grade, type TradeGrade,
} from "@game/shared";
import { Icon, num, type Run } from "./common.tsx";

const short = new Intl.NumberFormat("vi-VN", { maximumFractionDigits: 1 });
const share = (kind: GearKind, grade: Grade) => `${short.format(gearShare({ [kind]: grade }, kind) * 100)}%`;
/** Từ cao xuống thấp, món quý nằm đầu túi. */
const BEST = GRADES.toReversed();
/** Túi luôn hiện ít nhất chừng này ô, để túi trống vẫn ra cái túi. */
const CELLS = 10;

/** Hình của một món. Chưa có món nào hoặc chưa chọn loại thì hiện biểu tượng chung. */
export const GearImage = ({ kind, grade, size = 52 }: { kind: GearKind | null; grade?: Grade | undefined; size?: number }) => (
  kind && grade ? <img src={`/trang_bi/${kind}_${grade}.webp`} alt="" width={size} height={size} loading="lazy" /> : <Icon name={kind ? GEAR[kind].icon : "kho_do"} size={size} />
);

/** Một ô đồ khoét vào đá. Bậc món hiện bằng màu viền và số viên đá nhỏ dưới đáy ô. */
export function Cell({ kind, grade, count, label, on, dim, disabled, onClick }: {
  kind: GearKind | null; grade?: Grade | undefined; count?: number | undefined; label: string; on?: boolean; dim?: boolean; disabled?: boolean; onClick: () => void;
}) {
  return (
    <button className={`cell ${grade ?? "empty"} ${dim ? "dim" : ""}`} aria-label={label} aria-pressed={on ?? false} disabled={disabled} onClick={onClick}>
      <GearImage kind={kind} grade={grade} size={64} />
      {grade && <i className="gems">{GRADES.slice(0, GRADES.indexOf(grade) + 1).map((g) => <i key={g} />)}</i>}
      {count !== undefined && count > 1 && <b>{count}</b>}
    </button>
  );
}

/** Thứ đang bấm vào: ô trên người, món trong túi, rương tự chọn, hoặc chỗ đổi mảnh. */
export type Pick = { at: "worn"; kind: GearKind } | { at: "bag"; kind: GearKind; grade: Grade } | { at: "choice"; grade: Grade } | { at: "trade"; grade: TradeGrade };
export const samePick = (a: Pick, b: Pick) => JSON.stringify(a) === JSON.stringify(b);

/** Món vừa hết trong túi thì quay về ô đang đeo cùng loại. */
export function livePick(camp: CampState, pick: Pick): Pick {
  const { bag, choice } = camp.leaders.gear;
  if (pick.at === "bag" && !bag[`${pick.kind}:${pick.grade}`]) return { at: "worn", kind: pick.kind };
  return pick.at === "choice" && !choice[pick.grade] ? { at: "worn", kind: "vu_khi" } : pick;
}

/** Ba ô đồ đứng cạnh tướng. */
export const WornCells = ({ camp, general, pick, onPick }: { camp: CampState; general: General; pick: Pick | null; onPick: (pick: Pick) => void }) => GEAR_KINDS.map((kind) => {
  const grade = camp.leaders.gear.worn[general]?.[kind];
  return (
    <div key={kind} className={`worn ${kind}`}>
      <Cell kind={kind} grade={grade} label={grade ? gearName(kind, grade) : `${GEAR[kind].name}, chưa đeo`} on={pick !== null && samePick(pick, { at: "worn", kind })} onClick={() => onPick({ at: "worn", kind })} />
      <span>{GEAR[kind].name}</span>
    </div>
  );
});

/** Trang bị trong phòng tướng: món đang bấm, túi đồ và chỗ đổi mảnh. */
export function GearTab({ camp, general, busy, now, run, pick, onPick }: { camp: CampState; general: General; busy: readonly General[]; now: number; run: Run; pick: Pick; onPick: (pick: Pick) => void }) {
  const { bag, choice, pieces, worn } = camp.leaders.gear;
  const seeking = pick.at === "worn" && !worn[general]?.[pick.kind] ? pick.kind : null;
  const items = [
    ...BEST.flatMap((grade) => (choice[grade] ? [{ pick: { at: "choice", grade } as Pick, kind: null, grade, count: choice[grade] }] : [])),
    ...BEST.flatMap((grade) => GEAR_KINDS.flatMap((kind) => { const count = bag[`${kind}:${grade}`]; return count ? [{ pick: { at: "bag", kind, grade } as Pick, kind, grade, count }] : []; })),
  ];
  return (
    <>
      <Detail key={`${general}${JSON.stringify(pick)}`} pick={pick} camp={camp} general={general} locked={gearLocked(camp, general, busy, now)} run={run} onPick={onPick} />
      <h3>Túi đồ <span><b>{num(pieces)}</b> mảnh trang bị</span></h3>
      <div className="gear-bag">
        {items.map((it) => (
          <Cell key={`${it.kind}${it.grade}`} kind={it.kind} grade={it.grade} count={it.count} label={`${gearName(it.kind, it.grade)}, có ${it.count}`}
            on={samePick(pick, it.pick)} dim={seeking !== null && it.kind !== null && it.kind !== seeking} onClick={() => onPick(it.pick)} />
        ))}
        {Array.from({ length: Math.max(CELLS, Math.ceil(items.length / 5) * 5) - items.length }, (_, i) => <span key={i} className="cell empty" />)}
      </div>
      <div className="gear-forge">
        {TRADE_GRADES.map((grade) => (
          <button key={grade} className="stone quiet" aria-pressed={samePick(pick, { at: "trade", grade })} onClick={() => onPick({ at: "trade", grade })}>Đổi món {GRADE_NAME[grade]}</button>
        ))}
      </div>
    </>
  );
}

/** Tấm bảng nói về món đang bấm và việc làm được với nó. */
function Detail({ pick, camp, general, locked, run, onPick }: { pick: Pick; camp: CampState; general: General; locked: string | null; run: Run; onPick: (pick: Pick) => void }) {
  const { gear } = camp.leaders;
  const [want, setWant] = useState<GearKind>("vu_khi");
  /** Tách rồi không lấy lại được, nên bấm hai lần mới tách. */
  const [sure, setSure] = useState(false);
  /** Màn hình thấp phải cuộn mới tới túi, nên bấm món nào thì kéo bảng này ra lại. */
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => { void box.current?.scrollIntoView({ block: "nearest" }); }, []);
  if (pick.at === "choice" || pick.at === "trade") {
    const { grade } = pick;
    const price = pick.at === "trade" ? GEAR_RULE.price[pick.grade] : 0;
    const lack = price - gear.pieces;
    return (
      <div ref={box} className="gear-detail pickable">
        <div className="trio">{GEAR_KINDS.map((kind) => <Cell key={kind} kind={kind} grade={grade} label={gearName(kind, grade)} on={kind === want} onClick={() => setWant(kind)} />)}</div>
        <div><strong className={`grade ${grade}`}>{gearName(want, grade)}</strong><p>{GEAR[want].effect} {share(want, grade)}.</p></div>
        <div className="acts">
          {pick.at === "trade"
            ? <button className="stone" disabled={lack > 0} onClick={() => void run({ t: "gearTrade", kind: want, grade: pick.grade })}>{lack > 0 ? `Thiếu ${lack} mảnh` : `Đổi ${price} mảnh`}</button>
            : <button className="stone" onClick={async () => { if (await run({ t: "gearPick", kind: want, grade })) onPick({ at: "bag", kind: want, grade }); }}>Nhận món này</button>}
        </div>
      </div>
    );
  }
  const { kind } = pick;
  const own = gear.worn[general]?.[kind];
  const grade = pick.at === "bag" ? pick.grade : own;
  if (!grade) {
    const ready = GRADES.some((g) => gear.bag[`${kind}:${g}`]);
    const from = BOSSES.filter((b) => BOSS_GEAR[b] === kind).map((b) => BOSS[b].name).join(", ");
    return (
      <div ref={box} className="gear-detail">
        <Cell kind={kind} label={GEAR[kind].name} disabled onClick={() => undefined} />
        <div><strong>Chưa đeo {GEAR[kind].name.toLowerCase()}</strong><p>{locked ?? (ready ? "Chọn một món đang sáng trong túi." : `Thứ Bảy đánh ${from} để lấy.`)}</p></div>
      </div>
    );
  }
  return (
    <div ref={box} className="gear-detail">
      <span className={`cell ${grade}`}><GearImage kind={kind} grade={grade} size={72} /></span>
      <div>
        <strong className={`grade ${grade}`}>{gearName(kind, grade)}</strong>
        <p>{GEAR[kind].effect} {share(kind, grade)}.</p>
        {locked ? <small className="stop">{locked}</small> : pick.at === "bag" && own ? <small>Đang đeo bậc {GRADE_NAME[own]}, {share(kind, own)}.</small> : pick.at === "worn" && <small>Có tác dụng khi làm tướng chính.</small>}
      </div>
      <div className="acts">
        {pick.at === "worn"
          ? <button className="stone quiet" disabled={locked !== null} onClick={() => void run({ t: "gearWear", general, kind, grade: null })}>Tháo ra</button>
          : <>
            <button className="stone quiet" onClick={() => { if (sure) void run({ t: "gearBreak", kind, grade }); setSure(!sure); }}>{sure ? "Chắc chắn tách" : `Tách lấy ${GEAR_RULE.pieces[grade]} mảnh`}</button>
            <button className="stone" disabled={locked !== null || own === grade} onClick={async () => { if (await run({ t: "gearWear", general, kind, grade })) onPick({ at: "worn", kind }); }}>{own === grade ? "Đang đeo" : own ? "Đổi món" : "Đeo"}</button>
          </>}
      </div>
    </div>
  );
}
