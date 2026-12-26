"use client";

import { GIFT } from "@game/shared";

const TERMS: readonly [value: string, label: string][] = [["1", "1 ngày"], ["3", "3 ngày"], ["7", "7 ngày"], ["30", "30 ngày"], ["", "Không có hạn"]];
export const daysOf = (term: string) => (term ? Number(term) : null);

/** Thời hạn và lý do của một hình phạt. */
export function PenaltyFields({ term, reason, onTerm, onReason }: { term: string; reason: string; onTerm: (term: string) => void; onReason: (reason: string) => void }) {
  return (
    <div className="term">
      <label>Thời hạn<select value={term} onChange={(e) => onTerm(e.target.value)}>{TERMS.map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></label>
      <label>Lý do (người chơi đọc được)<input value={reason} maxLength={GIFT.noteLength} onChange={(e) => onReason(e.target.value)} placeholder="Nói tục ở kênh thế giới" /></label>
    </div>
  );
}
