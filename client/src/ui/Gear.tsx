import { useContext, useEffect, useRef, useState } from "react";
import {
  BOSS, BOSSES, BOSS_GEAR, GEAR, GEAR_KINDS, GEAR_RULE, GENERAL, GRADES, GRADE_NAME, TRADE_GRADES, gearLocked, gearName, gearShare, ownedLeaders,
  type CampState, type GearKind, type General, type Grade, type TradeGrade,
} from "@game/shared";
import { CloseButton, Icon, SheetPhaseContext, num, type Run } from "./common.tsx";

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
function Cell({ kind, grade, count, label, on, dim, disabled, onClick }: {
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

/** Ba ô đồ trong thẻ tướng, bấm vào thì mở phòng trang bị. */
export function GearStrip({ camp, general, onOpen }: { camp: CampState; general: General; onOpen: () => void }) {
  const worn = camp.leaders.gear.worn[general];
  return (
    <button className="gear-strip" onClick={onOpen} aria-label={`Trang bị của ${GENERAL[general].name}`}>
      {GEAR_KINDS.map((kind) => (
        <span key={kind} className={`cell ${worn?.[kind] ?? "empty"}`}><GearImage kind={kind} grade={worn?.[kind]} size={48} /></span>
      ))}
      <strong>Trang bị</strong>
    </button>
  );
}

/** Thứ đang bấm vào: ô trên người, món trong túi, rương tự chọn, hoặc chỗ đổi mảnh. */
type Pick = { at: "worn"; kind: GearKind } | { at: "bag"; kind: GearKind; grade: Grade } | { at: "choice"; grade: Grade } | { at: "trade"; grade: TradeGrade };
const same = (a: Pick, b: Pick) => JSON.stringify(a) === JSON.stringify(b);

/** Phòng trang bị: tướng đứng giữa ba ô đồ, bên cạnh là túi. Bấm một món để xem, rồi đeo, tháo hoặc tách. */
export function GearRoom({ camp, general, busy, now, run, onGeneral, onClose }: {
  camp: CampState; general: General; busy: readonly General[]; now: number; run: Run; onGeneral: (general: General) => void; onClose: () => void;
}) {
  const phase = useContext(SheetPhaseContext);
  const { bag, choice, pieces, worn } = camp.leaders.gear;
  const on = worn[general] ?? {};
  const [picked, setPicked] = useState<Pick>({ at: "worn", kind: "vu_khi" });
  useEffect(() => {
    const close = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    addEventListener("keydown", close);
    return () => removeEventListener("keydown", close);
  }, [onClose]);
  /** Hàng tướng dài hơn khung thì kéo tới tướng đang xem. */
  const team = useRef<HTMLDivElement>(null);
  useEffect(() => { void team.current?.querySelector('[aria-pressed="true"]')?.scrollIntoView({ block: "nearest", inline: "nearest" }); }, [general]);
  /** Món vừa hết trong túi thì quay về ô đang đeo cùng loại. */
  const pick: Pick = picked.at === "bag" && !bag[`${picked.kind}:${picked.grade}`] ? { at: "worn", kind: picked.kind }
    : picked.at === "choice" && !choice[picked.grade] ? { at: "worn", kind: "vu_khi" } : picked;
  const seeking = pick.at === "worn" && !on[pick.kind] ? pick.kind : null;
  const items = [
    ...BEST.flatMap((grade) => (choice[grade] ? [{ pick: { at: "choice", grade } as Pick, kind: null, grade, count: choice[grade] }] : [])),
    ...BEST.flatMap((grade) => GEAR_KINDS.flatMap((kind) => { const count = bag[`${kind}:${grade}`]; return count ? [{ pick: { at: "bag", kind, grade } as Pick, kind, grade, count }] : []; })),
  ];
  const mine = ownedLeaders(camp);
  return (
    <div className={`sheet-back ${phase}`} onPointerDown={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <section className={`gear-room ${mine.length > 1 ? "team" : ""}`} role="dialog" aria-label="Trang bị">
        <CloseButton onClick={onClose} />
        <div className="gear-stage">
          <h2>{GENERAL[general].name}</h2>
          <img className="body" src={`/tuong_toan_than/${general}.webp`} alt="" width={880} height={1165} />
          {GEAR_KINDS.map((kind) => {
            const grade = on[kind];
            return (
              <div key={kind} className={`worn ${kind}`}>
                <Cell kind={kind} grade={grade} label={grade ? gearName(kind, grade) : `${GEAR[kind].name}, chưa đeo`} on={same(pick, { at: "worn", kind })} onClick={() => setPicked({ at: "worn", kind })} />
                <span>{GEAR[kind].name}</span>
              </div>
            );
          })}
        </div>
        {mine.length > 1 && (
          <div ref={team} className="gear-team">{mine.map((g) => (
            <button key={g} className="mate" aria-label={GENERAL[g].name} aria-pressed={g === general} onClick={() => onGeneral(g)}><img src={`/tuong/${g}.webp`} alt="" width={44} height={44} loading="lazy" /></button>
          ))}</div>
        )}
        <div className="gear-side">
          <Detail key={`${general}${JSON.stringify(pick)}`} pick={pick} camp={camp} general={general} locked={gearLocked(camp, general, busy, now)} run={run} onPick={setPicked} />
          <h3>Túi đồ <span><b>{num(pieces)}</b> mảnh trang bị</span></h3>
          <div className="gear-bag">
            {items.map((it) => (
              <Cell key={`${it.kind}${it.grade}`} kind={it.kind} grade={it.grade} count={it.count} label={`${gearName(it.kind, it.grade)}, có ${it.count}`}
                on={same(pick, it.pick)} dim={seeking !== null && it.kind !== null && it.kind !== seeking} onClick={() => setPicked(it.pick)} />
            ))}
            {Array.from({ length: Math.max(CELLS, Math.ceil(items.length / 5) * 5) - items.length }, (_, i) => <span key={i} className="cell empty" />)}
          </div>
          <div className="gear-forge">
            {TRADE_GRADES.map((grade) => (
              <button key={grade} className="stone quiet" aria-pressed={same(pick, { at: "trade", grade })} onClick={() => setPicked({ at: "trade", grade })}>Đổi món {GRADE_NAME[grade]}</button>
            ))}
          </div>
        </div>
      </section>
    </div>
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
