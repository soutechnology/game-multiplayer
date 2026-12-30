import { useState } from "react";
import {
  BARRACKS, BRANCH, BUILDING, PEOPLE, countTroops, housing, inTraining, isStanding, jobTroops, learners, parseTroop, ratesPerHour, recruitLimit, sickCount, soldiersTotal,
  type Building, type CampState, type Troops,
} from "@game/shared";
import { Sheet, Slider, num, type Run } from "./common.tsx";

export const troopName = (key: string) => {
  const { branch, tier } = parseTroop(key);
  return `${BRANCH[branch].name}${tier > 1 ? ` bậc ${tier}` : ""}`;
};
export const listTroops = (troops: Troops) => Object.entries(troops).map(([k, n]) => `${num(n)} ${troopName(k)}`).join(", ");

const Row = ({ name, value }: { name: string; value: number }) => <p className="gain"><span>{name}</span><span>{num(value)}</span></p>;

/** Bảng mở từ ô Dân và Lính trên thanh đầu: đang có bao nhiêu, lính đang ở đâu, và hai cách chỉnh. */
export function PeoplePanel({ camp, run, onOpen, onBuild, onClose }: { camp: CampState; run: Run; onOpen: (building: Building) => void; onBuild: () => void; onClose: () => void }) {
  const { eaten, income } = ratesPerHour(camp);
  const yards = BARRACKS.filter((b) => isStanding(camp, b));
  // Chỗ nào không có lính thì khỏi kê, riêng lính đang rảnh luôn hiện để biết còn đem đi được bao nhiêu.
  const places: [string, number][] = [
    ["Bị thương hoặc đang chữa", countTroops(camp.wounded) + jobTroops(camp)],
    ["Đang ốm", sickCount(camp)],
    ["Đang đổi loại hoặc lên bậc", learners(camp)],
    ["Đang ở ngoài trại", camp.away],
  ];
  const free = recruitLimit(camp);
  const home = countTroops(camp.troops);
  return (
    <Sheet title="Dân và lính" tone="rollcall" onClose={onClose}>
      <div className="cols">
      <div className="col">
      <div className="block">
        <Row name="Dân" value={camp.people} />
        <Row name="Lính" value={soldiersTotal(camp)} />
        <Row name="Chỗ ở cho cả dân và lính" value={housing(camp)} />
        <p className="muted">Dân đi làm ra tài nguyên và tự sinh thêm khi còn chỗ ở. Lính đánh trận và ăn nhiều hơn dân. Cả trại đang ăn {num(eaten)} thức ăn mỗi giờ, làm ra {num(income.luong)}.</p>
      </div>
      <div className="block">
        <h3>Lính đang ở đâu</h3>
        <Row name="Rảnh ở trại" value={home} />
        {home > 0 && <p className="muted">{listTroops(camp.troops)}.</p>}
        {places.filter(([, n]) => n > 0).map(([name, n]) => <Row key={name} name={name} value={n} />)}
        {inTraining(camp) > 0 && <p className="gain"><span>Đang luyện, chưa tính là lính</span><span>{num(inTraining(camp))}</span></p>}
      </div>
      </div>
      <div className="col">
      <div className="block">
        <h3>Thêm lính</h3>
        <p className="muted">{free > 0 ? `Còn luyện thêm được ${num(free)} lính. Mỗi lính mới lấy một người từ dân.` : "Lính đã bằng số dân, chưa luyện thêm được."}</p>
        {yards.length
          ? <div className="row">{yards.map((b) => <button key={b} className="primary" onClick={() => onOpen(b)}>{BUILDING[b].name}</button>)}</div>
          : <button className="primary" onClick={onBuild}>Dựng trại lính</button>}
      </div>
      <div className="block">
        <h3>Cho lính về làm dân</h3>
        <Dismiss camp={camp} run={run} />
      </div>
      </div>
      </div>
    </Sheet>
  );
}

/** Phần dân trong trang Trại của Lều Thủ Lĩnh. */
export function People({ camp, run }: { camp: CampState; run: Run }) {
  return (
    <div className="block">
      <Row name="Dân" value={camp.people} />
      <Row name="Lính, kể cả ở ngoài trại" value={soldiersTotal(camp)} />
      <Row name="Chỗ ở" value={housing(camp)} />
      <details>
        <summary>Cho lính về làm dân</summary>
        <Dismiss camp={camp} run={run} />
      </details>
    </div>
  );
}

/** Chọn bao nhiêu lính rảnh ở trại thì cho về làm dân. */
function Dismiss({ camp, run }: { camp: CampState; run: Run }) {
  const [picked, setPicked] = useState<Troops>({});
  const troops = Object.fromEntries(Object.entries(picked).map(([k, n]) => [k, Math.min(n, camp.troops[k] ?? 0)]).filter(([, n]) => (n as number) > 0)) as Troops;
  const total = countTroops(troops);
  const idle = Object.entries(camp.troops).filter(([, have]) => have > 0);
  if (!idle.length) return <p className="muted">Không có lính rảnh ở trại. Lính đi ngoài thì gọi về trại trước.</p>;
  return (
    <>
      <p className="muted">Mỗi lính về làm dân bớt ăn {PEOPLE.soldierEatsPerDay} và làm thêm {PEOPLE.workPerDay} điểm mỗi ngày.</p>
      {idle.map(([key, have]) => (
        <div key={key}><p>{troopName(key)}</p><Slider value={troops[key] ?? 0} max={have} label={troopName(key)} onChange={(n) => setPicked({ ...picked, [key]: n })} /></div>
      ))}
      <button disabled={total === 0} onClick={async () => { if (await run({ t: "dismiss", troops })) setPicked({}); }}>Cho {num(total)} lính về làm dân</button>
    </>
  );
}
