import { BATTLE_STATS, STAT_NAME, type StatKey, type SuggestTarget, type Suggestion } from "@game/shared";
import { num } from "../../../lib/format.ts";
import { inCell } from "./draft.ts";
import { nameOf } from "./names.ts";

const of100 = (n: number) => num(n * 100 + 0.5);
const cell = (path: string, value: number) => Number(inCell(path, value)).toLocaleString("vi-VN");

/** Lời giải thích cho số đã điền sẵn ở dưới, hoặc vì sao không có gợi ý. */
export function SuggestionBox({ theo, ma, suggestion: s }: { theo: SuggestTarget["theo"]; ma: string; suggestion: Suggestion }) {
  const name = nameOf(theo, ma);
  if (s.state === "it") {
    return <p className="warn">Chưa gợi ý được cho {name}: bản chỉ số đang dùng mới có {num(s.even)} trận ngang sức dùng được, cần từ {BATTLE_STATS.fights} trận của ít nhất {BATTLE_STATS.players} người. Nếu bạn vừa áp dụng số mới thì đợi vài ngày cho có trận thật rồi xem lại.</p>;
  }
  if (s.state === "can_bang") return <p className="good">{name} đang cân bằng, không cần chỉnh.</p>;
  if (s.state !== "goi_y") {
    return <p className="warn">Đã thử đổi chỉ số của {name} trong mức {num(BATTLE_STATS.step * 100)}% mà tỉ lệ thắng không khá hơn, nên chưa cần đổi số này.{theo === "tuong" && " Có thể do loại quân tướng hay dẫn, hãy chỉnh các loại quân trước."}</p>;
  }
  const stat = theo === "tuong" ? "sức lệnh (%)" : STAT_NAME[s.path.split(".").at(-1) as StatKey].toLowerCase();
  const off = Math.abs(s.after - 0.5) >= BATTLE_STATS.gap;
  return (
    <section className="panel pad suggestion">
      <h2>Gợi ý: {s.to < s.from ? "giảm" : "tăng"} {stat} của {name} từ {cell(s.path, s.from)} {s.to < s.from ? "xuống" : "lên"} {cell(s.path, s.to)}</h2>
      <p>Đánh lại {num(s.even)} trận ngang sức gần đây với số mới thì {name} thắng khoảng <strong>{of100(s.after)}</strong> trên 100 trận, hiện là {of100(s.before)}. Cân bằng là 50.</p>
      {s.others.length > 0 && <p>Bên khác đổi theo: {s.others.map((o) => `${nameOf(theo, o.key)} từ ${of100(o.before)} thành ${of100(o.after)}`).join("; ")}.</p>}
      {off && <p>Mỗi lần chỉ đổi nhiều nhất {num(BATTLE_STATS.step * 100)}%, nên lần này chưa cân bằng hẳn. Áp dụng xong, đợi vài ngày có trận mới rồi xem gợi ý tiếp.</p>}
      <p className="muted">Số mới đã điền sẵn ở dưới nhưng game chưa đổi. Đồng ý thì bấm Áp dụng vào game. Đây là dự kiến, người chơi có thể đổi cách xếp quân.</p>
    </section>
  );
}
