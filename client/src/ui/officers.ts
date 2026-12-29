import type { General, Lead } from "@game/shared";

/** Bỏ tướng chính thì phó tướng cũng rời đạo. Không thể kiêm cả hai vị trí. */
export function assignOfficer(lead: Lead | null, role: "chief" | "deputy", general: General | null): Lead | null {
  const chief = role === "chief" ? general : lead?.chief;
  const deputy = role === "deputy" ? general : lead?.deputy;
  if (!chief) return null;
  return deputy && deputy !== chief ? { chief, deputy } : { chief };
}

/** Đổi tướng chính thì phó tướng đi theo cặp đã cài. Chưa cài cặp cho tướng này thì giữ phó tướng đang chọn. */
export function chooseChief(lead: Lead | null, general: General | null, pairs: readonly Lead[]): Lead | null {
  return pairs.find((p) => p.chief === general) ?? assignOfficer(lead, "chief", general);
}

/** Đội hình gợi ý từ các cặp đã cài: cặp của tướng hợp đạo nhất, không có thì cặp đầu tiên còn đi được. */
export function firstPair(pairs: readonly Lead[], free: readonly General[], best: General | undefined): Lead | null {
  const ready = pairs.filter((p) => free.includes(p.chief));
  return readyLead(ready.find((p) => p.chief === best) ?? ready[0] ?? null, free);
}

/** Trại có thể cập nhật lúc đang xếp quân. Thẻ tướng, dự báo và lệnh xuất phát phải cùng một đội hình. */
export function readyLead(lead: Lead | null, free: readonly General[]): Lead | null {
  if (!lead || !free.includes(lead.chief)) return null;
  return lead.deputy && !free.includes(lead.deputy) ? { chief: lead.chief } : lead;
}
