import { useRef, useState, type KeyboardEvent } from "react";
import { GENERAL, RARITY_NAME, leaderBusy, leaderHp, type CampState, type General, type Lead } from "@game/shared";
import { CloseButton } from "./common.tsx";
import { assignOfficer, chooseChief } from "./officers.ts";
import "./leaderCards.css";

export interface Company {
  free: readonly General[];
  camp: CampState;
  busy: readonly General[];
  now: number;
  pace: number;
  /** Đang cài cặp, chưa xuất quân: tướng nào cũng chọn được. */
  planning?: boolean;
}
const roleName = { chief: "Tướng dẫn quân", deputy: "Phó tướng" };
type Role = keyof typeof roleName;

/** Cùng một chân dung và thanh máu cho đội hình lẫn danh sách chọn. */
function Face({ company, general, role, reason }: { company: Company; general: General; role?: Role; reason?: string | null }) {
  const { camp, now, pace } = company;
  const { name, rarity } = GENERAL[general];
  const hp = Math.round(leaderHp(camp, general, now, pace));
  return (
    <>
      <span className="officer-portrait">
        <img src={`/tuong/${general}.webp`} alt="" width={100} height={100} loading="lazy" />
      </span>
      <span className="officer-info">
        <span className="officer-title">
          <span className="officer-rank">{role ? roleName[role] : RARITY_NAME[rarity]}</span>
          <span className="officer-level">Cấp {camp.leaders.owned[general]!.level}</span>
        </span>
        <strong>{name}</strong>
        <small className="officer-order">Tuyệt chiêu: {GENERAL[general].order}</small>
        {reason ? <small>{reason}</small> :
          <span className="officer-hp" role="img" aria-label={`${hp}% máu`}>
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21 3 12C-3 5 6-1 12 6 18-1 27 5 21 12Z" /></svg>
            <span><i style={{ width: `${hp}%` }} /></span>{hp}%
          </span>}
      </span>
    </>
  );
}

interface RosterProps {
  company: Company;
  choices: readonly General[];
  current: General | null;
  onPick: (general: General) => void;
}

function moveFocus(event: KeyboardEvent<HTMLDivElement>) {
  const options = [...event.currentTarget.querySelectorAll<HTMLButtonElement>("button:enabled")];
  const here = options.indexOf(document.activeElement as HTMLButtonElement);
  const columns = getComputedStyle(event.currentTarget).gridTemplateColumns.split(" ").length;
  const next = { ArrowRight: here + 1, ArrowLeft: here - 1, ArrowDown: here + columns, ArrowUp: here - columns, Home: 0, End: options.length - 1 }[event.key];
  if (next === undefined) return;
  event.preventDefault();
  options[next]?.focus();
}

export function OfficerRoster({ company, choices, current, onPick }: RosterProps) {
  const { camp, busy, now, pace } = company;
  return (
    <div className="officer-roster" role="group" aria-label="Danh sách tướng" onKeyDown={moveFocus}>
      {choices.map(g => {
        const reason = company.planning ? null : leaderBusy(camp, g, busy, now, pace);
        return (
          <button key={g} type="button" className="officer" data-rarity={GENERAL[g].rarity}
            aria-pressed={g === current} title={reason ?? undefined} disabled={!!reason} onClick={() => onPick(g)}>
            <Face company={company} general={g} reason={reason && (busy.includes(g) ? "Đang đi vắng" : "Chưa đi được")} />
            {current === g && <span className="officer-mark" aria-hidden="true">✓</span>}
          </button>
        );
      })}
    </div>
  );
}

interface SlotProps {
  company: Company;
  lead: Lead | null;
  onChange: (lead: Lead | null) => void;
  deputyOnly?: boolean;
  /** Cặp đã cài, để đổi tướng chính thì phó tướng đi theo. */
  pairs?: readonly Lead[];
}

export function OfficerSlots({ company, lead, onChange, deputyOnly, pairs = [] }: SlotProps) {
  const dialog = useRef<HTMLDialogElement | null>(null);
  const [editing, setEditing] = useState<Role | null>(null);
  const { free } = company;
  if (!free.length) return <p className="muted">Không có tướng nào rảnh. Đạo này đi không có tướng.</p>;
  const chief = lead?.chief;
  const current = { chief: chief ?? null, deputy: lead?.deputy ?? null };
  const slot = (role: Role) => {
    const g = current[role];
    return (
      <button type="button" className={g ? "officer" : "officer vacant"} data-role={role}
        aria-haspopup="dialog" aria-expanded={editing === role} onClick={() => setEditing(role)}>
        {g ? <Face company={company} general={g} role={role} /> : <>
          <span className="officer-empty" aria-hidden="true">+</span>
          <span className="officer-info"><strong>{role === "chief" ? "Chọn tướng dẫn quân" : "Thêm phó tướng"}</strong>
            <small>{role === "deputy" ? "Bỏ trống là đi solo" : company.planning ? "Bắt buộc" : "Đang đi không có tướng"}</small>
          </span>
        </>}
        <svg className="officer-arrow" viewBox="0 0 20 24" aria-hidden="true"><path d="m5 4 8 8-8 8" /></svg>
      </button>
    );
  };
  const pick = (g: General | null) => {
    dialog.current?.close();
    if (editing) onChange(editing === "chief" ? chooseChief(lead, g, pairs) : assignOfficer(lead, editing, g));
  };
  const label = editing === "chief" ? "Chọn tướng dẫn quân" : "Chọn phó tướng";
  return (
    <>
      {!deputyOnly && slot("chief")}
      {chief && free.length > 1 && slot("deputy")}
      {editing && (editing === "chief" || chief) && <dialog className="officer-dialog" aria-label={label}
        ref={box => {
          dialog.current = box;
          if (!box || box.open) return;
          box.showModal();
          (box.querySelector<HTMLButtonElement>('[aria-pressed="true"]') ?? box.querySelector<HTMLButtonElement>(".officer"))?.focus();
        }}
        onKeyDown={e => e.stopPropagation()} onClose={() => setEditing(null)}
        onClick={e => { if (e.target === e.currentTarget) e.currentTarget.close(); }}>
        <div className="officer-book">
          <div className="officer-heading"><h2>{label}</h2><CloseButton label="Đóng danh sách" onClick={() => dialog.current?.close()} /></div>
          <OfficerRoster company={company} choices={editing === "chief" ? free : free.filter(g => g !== chief)}
            current={current[editing]} onPick={pick} />
          <button type="button" className="officer-clear" onClick={() => pick(null)}>
            {editing === "deputy" ? "Không dùng phó tướng" : company.planning ? "Bỏ chọn" : "Đi không có tướng"}
          </button>
        </div>
      </dialog>}
    </>
  );
}
