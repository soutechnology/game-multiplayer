import { QUIRK_MARKS, campRow, levelRow, marksOf, type CampState } from "@game/shared";
import { Icon, Sheet, num } from "./common.tsx";

/** Giới thiệu những gì vừa mở khi trại lên bậc, để người chơi dừng lại xem thay vì bấm lướt qua nhiều bậc. */
export function RankUp({ camp, before, onClose }: { camp: CampState; /** Cỡ trại trước khi lên bậc. */ before: ReturnType<typeof levelRow>; onClose: () => void }) {
  const marks = marksOf(camp);
  const now = campRow(camp);
  const rows = ([
    ["Số đạo ra ngoài cùng lúc", before.armies, now.armies],
    ["Lính mỗi đạo", before.capacity, now.capacity],
    ["Một chuyến thu thập, tính bằng điểm", before.trip, now.trip],
  ] as const).filter(([, from, to]) => to > from);
  return (
    <Sheet title={`Trại lên Bậc Trại ${marks}`} icon={<Icon name="nang_cap" size={52} />} onClose={onClose}>
      {rows.map(([name, from, to]) => <p key={name} className="gain"><span>{name}</span><span>{num(from)} → <b>{num(to)}</b></span></p>)}
      {(QUIRK_MARKS as readonly number[]).includes(marks) && <p>Được chọn thêm một nét riêng cho trại ở Lều Thủ Lĩnh.</p>}
      <p>Tướng của bạn được lên cấp cao hơn, và giá bậc kế đã đổi. Làm thêm một việc rồi mới lên tiếp được.</p>
      <button className="primary" onClick={onClose}>Tiếp tục</button>
    </Sheet>
  );
}
