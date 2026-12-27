"use client";

import { Group, NativeSelect, TextInput } from "@mantine/core";
import { GIFT } from "@game/shared";

const TERMS = [["1", "1 ngày"], ["3", "3 ngày"], ["7", "7 ngày"], ["30", "30 ngày"], ["", "Không có hạn"]] as const;
export const daysOf = (term: string) => (term ? Number(term) : null);

/** Thời hạn và lý do của một hình phạt. */
export function PenaltyFields({ term, reason, onTerm, onReason }: { term: string; reason: string; onTerm: (term: string) => void; onReason: (reason: string) => void }) {
  return (
    <Group align="flex-end" gap="sm">
      <NativeSelect label="Thời hạn" w={150} value={term} onChange={(e) => onTerm(e.target.value)} data={TERMS.map(([value, label]) => ({ value, label }))} />
      <TextInput label="Lý do (người chơi đọc được)" flex="1 1 220px" value={reason} maxLength={GIFT.noteLength} onChange={(e) => onReason(e.target.value)} placeholder="Nói tục ở kênh thế giới" />
    </Group>
  );
}
