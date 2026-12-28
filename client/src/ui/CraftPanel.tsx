import { useState, type ReactNode } from "react";
import {
  AIR, ALLIANCE, BRANCH, BRANCHES, BRANCH_UNLOCK, BUILDING, BUILDINGS, CHAT, CRAFT, CRAFTS, NAVY, PRODUCER, QUIRK, QUIRKS, QUIRK_MARKS, RANK_MAX, REGIONAL_TRAINING, SCALE_MARKS, SIZE, TIER, TIERS, TRADE,
  branchesOf, openQuirks, FLAME_NAME, flameRules, resetBlocked, NEED_DEED, campRow, campScale, carveBlocked, craftRules, doneToday, untidyYards, yardReady, housing, levelRow, markPrice, marksOf, pointsToday, quirkAt, quirkBlocked,
  type CampState, type Craft,
} from "@game/shared";
import { Cost, Icon, Lack, Progress, Tabs, duration, num, type Run } from "./common.tsx";

interface Props { camp: CampState; now: number; pace: number; /** Ngày thứ mấy của thế giới. */ day: number; run: Run }

const CRAFT_ICON: Record<Craft, string> = { hai_luom: "nghe_hai_luom", san_danh: "nghe_san_danh", che_tac: "nghe_che_tac", do_duong: "nghe_do_duong", quay_quan: "nghe_quay_quan" };
const share = (n: number) => `${(n * 100).toLocaleString("vi-VN", { maximumFractionDigits: 1 })}%`;

/** Những thứ mở ra ở từng Bậc Trại, xếp từ thấp tới cao. */
const MILESTONES: [marks: number, text: string][] = (() => {
  const out: [number, string][] = [
    [CHAT.worldMarks, "Nói ở kênh thế giới"], [TRADE.marks, "Đổi hàng với người khác"], [ALLIANCE.create.marks, "Lập liên minh"], [NAVY.marks, "Đóng thuyền"], [AIR.marks, "Luyện quân bay"], [REGIONAL_TRAINING.marks, "Luyện quân vùng"],
    ...SCALE_MARKS.flatMap((marks, i): [number, string][] => (i && levelRow(i + 1).armies > levelRow(i).armies ? [[marks, `Thêm đạo quân thứ ${levelRow(i + 1).armies}`]] : [])),
    ...BUILDINGS.filter((b) => BUILDING[b].marks).map((b): [number, string] => [BUILDING[b].marks!, `Dựng được ${BUILDING[b].name}`]),
    ...TIERS.filter((t) => TIER[t].marks).map((t): [number, string] => [TIER[t].marks, `Học được ${TIER[t].name} để mở lính bậc ${t}`]),
    ...BRANCH_UNLOCK.filter((m) => m > 0).map((m): [number, string] => [m, `Luyện được ${BRANCHES.filter((b) => branchesOf(BRANCH[b].at).some((x) => x.branch === b && x.marks === m)).map((b) => BRANCH[b].name).join(", ")}`]),
    ...QUIRK_MARKS.map((m): [number, string] => [m, "Chọn thêm một nét riêng"]),
    [SIZE[2]!.marks, "Mọi nhà nới được lên cỡ vừa"], [SIZE[3]!.marks, "Mọi nhà nới được lên cỡ lớn"],
  ];
  return out.sort((a, b) => a[0] - b[0]);
})();

/** Bảng của Lều Thủ Lĩnh, ba trang: lên Bậc Trại bằng năm nghề, nét riêng, và trại (children thêm phần dân). */
export function CraftPanel(props: Props & { children?: ReactNode }) {
  const { camp, now, day } = props;
  const marks = marksOf(camp);
  const price = markPrice(marks, day);
  const next = MILESTONES.filter(([m]) => m > marks);
  const soon = next.filter(([m]) => m === next[0]?.[0]);
  const { doubleUntil } = camp.craft;
  const [page, setPage] = useState<"len" | "net" | "trai">("len");
  return (
    <>
      {camp.craft.resplit && <Resplit {...props} />}
      <Tabs value={page} options={[["len", "Lên bậc"], ["net", "Nét riêng", openQuirks(camp).length > 0], ["trai", "Trại"]]} onChange={setPage} />
      {page === "len" && (
        <div className="cols">
          <div className="study">
            <h3>Lên Bậc Trại {marks + 1}</h3>
            <p className="muted">Một nghề bất kỳ đủ {num(price.points)} điểm, cộng giá:</p>
            <Cost cost={price.cost} camp={camp} />
            {soon.length > 0 && <p>Mở ở Bậc Trại {soon[0]![0]}: {soon.map(([, text]) => text).join(". ")}.</p>}
            {camp.craft.resting && <p className="warn">{NEED_DEED}</p>}
            {price.off > 0 && <p className="outlook good">Đuổi Kịp: thế giới đã đi trước, nên bậc này được giảm {share(price.off)} cả điểm lẫn tài nguyên.</p>}
            {doubleUntil > now && <p className="outlook good">Trại mới được điểm gấp đôi, còn {duration((doubleUntil - now) / 1000)}.</p>}
            <Lack camp={camp} cost={price.cost} />
          </div>
          <div className="block craft-list">
            <h3>Năm nghề</h3>
            {CRAFTS.map((id) => <CraftRow key={id} id={id} points={price.points} {...props} />)}
          </div>
        </div>
      )}
      {page === "net" && <Quirks {...props} />}
      {page === "trai" && (
        <div className="cols">
          <div className="col">
            <Size camp={camp} />
            {props.children}
          </div>
          <details>
            <summary>Mỗi Bậc Trại mở ra những gì</summary>
            {MILESTONES.map(([m, text]) => <p key={`${m}${text}`} className={`gain ${m <= marks ? "muted" : ""}`}><span>Bậc Trại {m}</span><span>{text}{m <= marks && ", đã có"}</span></p>)}
          </details>
        </div>
      )}
    </>
  );
}

/** Trại đang to chừng nào và mốc kế tiếp được thêm gì. */
function Size({ camp }: { camp: CampState }) {
  const scale = campScale(camp);
  const [own, bigger] = [campRow(camp), scale < SCALE_MARKS.length ? levelRow(scale + 1) : null];
  const room = housing(camp);
  const rows: [string, number, number | null][] = [
    ["Đạo quân", own.armies, bigger && bigger.armies], ["Lính mỗi đạo", own.capacity, bigger && bigger.capacity],
    ["Chỗ ở", room, bigger && (room * bigger.armies * bigger.capacity) / (own.armies * own.capacity)],
  ];
  return (
    <div className="block">
      {bigger && <h3>Trại to thêm ở Bậc Trại {SCALE_MARKS[scale]}</h3>}
      {rows.map(([name, value, after]) => (
        <p key={name} className="gain"><span>{name}</span>{after !== null && Math.floor(after) > Math.floor(value) ? <span>{num(value)} → <b>{num(after)}</b></span> : <span>{num(value)}</span>}</p>
      ))}
    </div>
  );
}

function CraftRow({ id, points, camp, pace, day, run }: Props & { id: Craft; points: number }) {
  const { name, step, gain, how } = CRAFT[id];
  const rank = camp.craft.ranks[id];
  const have = camp.craft.points[id];
  const { daily } = craftRules();
  const today = pointsToday(camp, id, pace);
  const blocked = carveBlocked(camp, id, day);
  const full = rank >= RANK_MAX;
  return (
    <article className={`craft ${blocked ? "" : "ready"}`}>
      <Icon name={CRAFT_ICON[id]} size={34} />
      <div>
        <p className="gain"><strong>{name} cấp {rank}</strong><span>{gain} {share(rank * step)}</span></p>
        {full ? <p className="muted">Nghề này đã ở cấp cao nhất. Lên Bậc Trại tiếp bằng nghề khác nhé.</p> : (
          <>
            <Progress share={have / points} />
            <small>{have >= points ? `Đủ điểm${have - points >= 1 ? `, dư ${num(have - points)}` : ""}.` : `${num(have)} / ${num(points)} điểm.`} {today >= 2 * daily ? "Hôm nay đã hết điểm nghề này." : today >= daily ? "Hôm nay làm tiếp chỉ được nửa điểm." : `Hôm nay còn ${num(daily - today)} điểm tính đủ.`}</small>
          </>
        )}
        <small className="muted">{how}</small>
      </div>
      {!full && have >= points && <button className="primary" disabled={blocked !== null} onClick={() => run({ t: "carve", craft: id })}><Icon name="nang_cap" />Lên Bậc Trại</button>}
    </article>
  );
}

function Quirks({ camp, run }: Props) {
  const marks = marksOf(camp);
  const open = QUIRK_MARKS.filter((m) => marks >= m);
  const later = QUIRK_MARKS.find((m) => marks < m);
  const [changing, setChanging] = useState<number | null>(null);
  return (
    <div className="block luoi">
      <h3>Nét riêng của trại</h3>
      {open.length === 0 && <p className="muted">Tới Bậc Trại {QUIRK_MARKS[0]} thì chọn nét riêng đầu tiên, một trong ba.</p>}
      {open.map((m) => {
        const own = quirkAt(camp, m);
        if (own && changing !== m) {
          return (
            <div key={m} className="skill">
              <div><strong>{QUIRK[own].name}</strong><p>{QUIRK[own].use}.</p></div>
              {!camp.craft.swapped && <button onClick={() => setChanging(m)}>Đổi</button>}
            </div>
          );
        }
        return (
          <div key={m} className="study luoi">
            <p>{own ? "Đổi sang nét khác. Mỗi mùa chỉ đổi được một lần, cho cả trại." : `Bậc Trại ${m}: chọn một nét, có ngay lập tức.`}</p>
            {QUIRKS.filter((q) => QUIRK[q].marks === m && q !== own).map((q) => (
              <div key={q} className="skill">
                <div><strong>{QUIRK[q].name}</strong><p>{QUIRK[q].use}.</p></div>
                <button className="primary" disabled={quirkBlocked(camp, q) !== null} onClick={async () => { if (await run({ t: "quirk", quirk: q })) setChanging(null); }}>Chọn</button>
              </div>
            ))}
            {own && <button onClick={() => setChanging(null)}>Giữ nét cũ</button>}
          </div>
        );
      })}
      {open.length > 0 && later && <p className="muted">Nét kế tiếp ở Bậc Trại {later}.</p>}
      <ResetQuirks camp={camp} run={run} onDone={() => setChanging(null)} />
    </div>
  );
}

/** Đặt lại toàn bộ nét riêng bằng Lửa Thiêng. Chỉ hiện khi máy chủ đang bật quảng cáo hoặc trại đã đủ Lửa. */
function ResetQuirks({ camp, run, onDone }: Pick<Props, "camp" | "run"> & { onDone: () => void }) {
  const rules = flameRules();
  const [asking, setAsking] = useState(false);
  const { held } = camp.flames;
  const blocked = resetBlocked(camp);
  if (!camp.craft.quirks.length || (!rules.bat && held < rules.gia_dat_lai)) return null;
  return (
    <div className="study">
      <h3>Đặt lại nét riêng</h3>
      <p>Bỏ hết {camp.craft.quirks.length} nét đang có để chọn lại từ đầu, được trả cả lượt đổi của mùa này. Tốn {num(rules.gia_dat_lai)} {FLAME_NAME}, đang có {num(held)}.</p>
      {blocked && <p className="muted">{blocked}{rules.bat && rules.lua > 0 && ` Mỗi lượt xem quảng cáo ở nút Thưởng được ${num(rules.lua)} ${FLAME_NAME}.`}</p>}
      {asking && !blocked ? (
        <>
          <p className="warn">Bỏ xong thì các nét mất tác dụng cho tới khi bạn chọn lại.</p>
          <div className="row">
            <button className="primary" onClick={async () => { if (await run({ t: "quirkReset" })) { setAsking(false); onDone(); } }}>Đặt lại ngay</button>
            <button onClick={() => setAsking(false)}>Để sau</button>
          </div>
        </>
      ) : <button disabled={blocked !== null} onClick={() => setAsking(true)}>Đặt lại toàn bộ</button>}
    </div>
  );
}

/** Trại có từ trước khi có nghề: chia lại cấp nghề cho đúng cách mình chơi, một lần. */
function Resplit({ camp, run }: Props) {
  const total = marksOf(camp);
  const [ranks, setRanks] = useState(camp.craft.ranks);
  const [open, setOpen] = useState(false);
  const left = total - CRAFTS.reduce((n, c) => n + ranks[c], 0);
  if (!open) {
    return (
      <div className="job">
        <strong>Trại của bạn được đổi sang Bậc Trại {total}</strong>
        <p>Trại không còn lên cấp bằng cách nâng lều nữa. {total} cấp nghề đang chia đều, bạn được chia lại một lần cho hợp cách chơi của mình.</p>
        <button className="primary" onClick={() => setOpen(true)}>Chia lại cấp nghề</button>
      </div>
    );
  }
  return (
    <div className="job">
      <strong>Chia {total} cấp cho năm nghề</strong>
      {CRAFTS.map((c) => (
        <div key={c} className="split">
          <span><b>{CRAFT[c].name}</b><small>{CRAFT[c].gain} {share(ranks[c] * CRAFT[c].step)}</small></span>
          <button disabled={ranks[c] <= 0} onClick={() => setRanks({ ...ranks, [c]: ranks[c] - 1 })} aria-label={`Bớt ${CRAFT[c].name}`}>−</button>
          <b>{ranks[c]}</b>
          <button disabled={left <= 0 || ranks[c] >= RANK_MAX} onClick={() => setRanks({ ...ranks, [c]: ranks[c] + 1 })} aria-label={`Thêm ${CRAFT[c].name}`}>+</button>
        </div>
      ))}
      <p className={left ? "warn" : "muted"}>{left ? `Còn ${left} cấp chưa chia.` : "Đã chia hết. Chốt rồi thì không đổi lại được."}</p>
      <div className="row">
        <button className="primary" disabled={left !== 0} onClick={() => run({ t: "resplit", ranks })}>Chốt cách chia này</button>
        <button onClick={() => { setRanks(camp.craft.ranks); setOpen(false); }}>Để sau</button>
      </div>
    </div>
  );
}

/** Dọn mọi bãi trong trại, mỗi bãi mỗi ngày được điểm một lần. */
export function Tidy({ camp, pace, run }: Pick<Props, "camp" | "pace" | "run">) {
  const waiting = untidyYards(camp, pace).length;
  const held = BUILDINGS.some((b) => yardReady(camp, b) > 0);
  return (
    <div className="block">
      <button className={waiting || held ? "primary" : ""} disabled={!waiting && !held} onClick={() => run({ t: "tidy" })}>{waiting ? `Thu tài nguyên và dọn ${waiting} bãi` : held ? "Thu tài nguyên các bãi" : "Hôm nay đã thu và dọn xong các bãi"}</button>
      {waiting > 0 && <p className="muted">Mỗi bãi được {num(craftRules().points.don_bai)} điểm Hái lượm, mỗi ngày một lần.</p>}
    </div>
  );
}
