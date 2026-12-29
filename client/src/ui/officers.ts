import type { General, Lead } from "@game/shared";

/** Bỏ tướng chính thì phó tướng cũng rời đạo. Không thể kiêm cả hai vị trí. */
export function assignOfficer(lead: Lead | null, role: "chief" | "deputy", general: General | null): Lead | null {
  const chief = role === "chief" ? general : lead?.chief;
  const deputy = role === "deputy" ? general : lead?.deputy;
  if (!chief) return null;
  return deputy && deputy !== chief ? { chief, deputy } : { chief };
}

/** Trại có thể cập nhật lúc đang xếp quân. Thẻ tướng, dự báo và lệnh xuất phát phải cùng một đội hình. */
export function readyLead(lead: Lead | null, free: readonly General[]): Lead | null {
  if (!lead || !free.includes(lead.chief)) return null;
  return lead.deputy && !free.includes(lead.deputy) ? { chief: lead.chief } : lead;
}
