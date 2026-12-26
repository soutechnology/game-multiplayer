import { useEffect, useState } from "react";
import type { Faction, General, Leader } from "@game/shared";
import { loadImage, reducedMotion } from "./gl.ts";
import { LEADER_OF, LINE_UP } from "./lore.ts";

/** Hàng sau: các tướng không đứng đầu phe nào, chỉ hiện bóng trong khói. */
const REAR: readonly General[] = ["ho_ne_sinh", "mac_ung_phong", "bui_cu_moc", "lam_truc_vi", "cat_tham", "trinh_bach_lang"];

/**
 * Đội hình tướng của trang đầu. Phe đang chọn thì thủ lĩnh đứng chính giữa phía trước, bốn thủ lĩnh kia lùi sang hai cánh.
 * Ai cũng dùng ảnh tĩnh nhẹ; riêng người đứng trước được đổi sang hình động khi tải xong.
 */
export function Warband({ faction }: { faction: Faction }) {
  const chosen = LEADER_OF[faction];
  const [moving, setMoving] = useState<Leader | null>(null);
  useEffect(() => {
    if (reducedMotion()) return;
    let left = false;
    void loadImage(`/tuong_dung/${chosen}.webp`).then(() => { if (!left) setMoving(chosen); }, () => undefined);
    return () => { left = true; };
  }, [chosen]);
  const wings = LINE_UP.filter((f) => f !== faction);
  return (
    <div className="warband">
      {REAR.map((id, i) => <img key={id} className={`rear r${i}`} src={`/web/doi_${id}.webp`} alt="" width={720} height={953} />)}
      {LINE_UP.map((f) => {
        const id = LEADER_OF[f];
        return <img key={id} className={`${f} ${f === faction ? "front" : `wing w${wings.indexOf(f)}`}`} src={moving === id && f === faction ? `/tuong_dung/${id}.webp` : `/web/doi_${id}.webp`} alt="" width={720} height={953} />;
      })}
    </div>
  );
}
