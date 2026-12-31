import { useState } from "react";
import { GENERAL, PAIR_SLOT_MARKS, ownedLeaders, pairSlots, type General, type Lead } from "@game/shared";
import { CloseButton, type Run } from "./common.tsx";
import { OfficerSlots, type Company } from "./LeaderCards.tsx";
import { busyNote, readyLead } from "./officers.ts";
import "./pairCards.css";

const same = (a: Lead | null, b: Lead) => a?.chief === b.chief && a.deputy === b.deputy;
const pairName = ({ chief, deputy }: Lead) => (deputy ? `${GENERAL[chief].name} và ${GENERAL[deputy].name}` : `${GENERAL[chief].name} đi solo`);

/** Chân dung tướng chính, kèm phó tướng nép bên cạnh. */
function PairFaces({ pair }: { pair: Lead }) {
  return (
    <span className="pair-faces" aria-hidden="true">
      {[pair.chief, pair.deputy].map((g) => g && <img key={g} src={`/tuong/${g}.webp`} alt="" width={48} height={48} loading="lazy" data-rarity={GENERAL[g].rarity} />)}
    </span>
  );
}

const PairNames = ({ pair, note }: { pair: Lead; note?: string | null }) => (
  <span className="pair-names">
    <strong>{GENERAL[pair.chief].name}</strong>
    <small>{note ?? (pair.deputy ? `Phó: ${GENERAL[pair.deputy].name}` : "Đi solo")}</small>
  </span>
);

/** Vì sao cặp này chưa đi đủ người được. */
function pairNote(company: Company, { chief, deputy }: Lead): string | null {
  const { camp, busy, now, pace } = company;
  const away = (g: General) => busyNote(camp, g, busy, now, pace);
  const main = away(chief);
  if (main) return main;
  const second = deputy && away(deputy);
  return second ? `Phó: ${second.toLowerCase()}` : null;
}

interface BarProps {
  company: Company;
  lead: Lead | null;
  onPick: (lead: Lead) => void;
  run: Run;
}

/** Các cặp đã cài, bấm một cái là chọn cả tướng chính lẫn phó tướng. */
export function PairBar({ company, lead, onPick, run }: BarProps) {
  const { camp, free } = company;
  const { pairs } = camp.leaders;
  const [open, setOpen] = useState(false);
  const canSave = lead !== null && !pairs.some((p) => same(lead, p)) && pairs.length < pairSlots(camp);
  return (
    <div className="pair-bar">
      <div className="pair-head">
        <span>Cặp tướng cài sẵn</span>
        <button type="button" onClick={() => setOpen(true)}>Cài cặp</button>
      </div>
      {pairs.length > 0 && <div className="pair-list" role="group" aria-label="Cặp tướng cài sẵn">
        {pairs.map((pair) => {
          const ready = readyLead(pair, free);
          return (
            <button key={`${pair.chief}:${pair.deputy ?? ""}`} type="button" className="pair-chip" aria-label={pairName(pair)}
              aria-pressed={same(lead, pair)} disabled={!ready} onClick={() => ready && onPick(ready)}>
              <PairFaces pair={pair} />
              <PairNames pair={pair} note={pairNote(company, pair)} />
            </button>
          );
        })}
      </div>}
      {canSave && <button type="button" className="pair-save" onClick={() => void run({ t: "leaderPairs", pairs: [...pairs, lead] })}>Lưu {pairName(lead)} thành cặp</button>}
      {open && <PairBook company={company} run={run} onClose={() => setOpen(false)} />}
    </div>
  );
}

/** Sổ cài cặp: thêm, sửa, xóa. Số ô mở theo Bậc Trại. */
export function PairBook({ company, run, onClose }: { company: Company; run: Run; onClose: () => void }) {
  const { camp } = company;
  const { pairs } = camp.leaders;
  const slots = pairSlots(camp);
  /** Đang sửa ô nào. Ô ngay sau cặp cuối là thêm mới. */
  const [editing, setEditing] = useState<number | null>(null);
  const [draft, setDraft] = useState<Lead | null>(null);
  const [saving, setSaving] = useState(false);
  const owned = ownedLeaders(camp);
  const edit = (index: number) => {
    setEditing(index);
    setDraft(readyLead(pairs[index] ?? null, owned));
  };
  const save = async (next: Lead[]) => {
    setSaving(true);
    if (await run({ t: "leaderPairs", pairs: next })) setEditing(null);
    setSaving(false);
  };
  /** Cài trước thì tướng đang đi vắng vẫn chọn được. */
  const planning: Company = { ...company, free: owned, planning: true };
  const taken = draft !== null && pairs.some((p, i) => i !== editing && same(draft, p));
  const locked = PAIR_SLOT_MARKS.slice(slots);
  return (
    <dialog className="officer-dialog" aria-label="Cài cặp tướng"
      ref={(box) => { if (box && !box.open) box.showModal(); }}
      onKeyDown={(e) => e.stopPropagation()}
      // React cho sự kiện close của hộp chọn tướng bên trong nổi lên tới đây, phải lọc ra.
      onClose={(e) => { if (e.target === e.currentTarget) onClose(); }}
      onClick={(e) => { if (e.target === e.currentTarget) e.currentTarget.close(); }}>
      <div className="officer-book">
        <div className="officer-heading">
          <h2>{editing === null ? `Cặp tướng ${pairs.length}/${slots}` : editing < pairs.length ? "Sửa cặp" : "Thêm cặp"}</h2>
          <CloseButton label="Đóng" onClick={onClose} />
        </div>
        {editing === null ? (
          <div className="pair-rows">
            {pairs.map((pair, i) => (
              <div key={`${pair.chief}:${pair.deputy ?? ""}`} className="pair-row">
                <PairFaces pair={pair} />
                <PairNames pair={pair} />
                <button type="button" disabled={saving} onClick={() => edit(i)}>Sửa</button>
                <button type="button" disabled={saving} aria-label={`Xóa cặp ${pairName(pair)}`} onClick={() => void save(pairs.filter((_, j) => j !== i))}>Xóa</button>
              </div>
            ))}
            {pairs.length < slots && <button type="button" className="pair-add" onClick={() => edit(pairs.length)}>+ Thêm cặp</button>}
            {locked.map((marks) => <p key={marks} className="pair-locked">Ô khóa. Mở ở Bậc Trại {marks}.</p>)}
          </div>
        ) : (
          <div className="pair-edit">
            <OfficerSlots company={planning} lead={draft} onChange={setDraft} />
            {taken && <p className="warn">Cặp này đã có trong danh sách.</p>}
            <div className="pair-actions">
              <button type="button" onClick={() => setEditing(null)}>Quay lại</button>
              <button type="button" className="primary" disabled={!draft || taken || saving}
                onClick={() => draft && void save(editing < pairs.length ? pairs.map((p, i) => (i === editing ? draft : p)) : [...pairs, draft])}>Lưu cặp</button>
            </div>
          </div>
        )}
      </div>
    </dialog>
  );
}
