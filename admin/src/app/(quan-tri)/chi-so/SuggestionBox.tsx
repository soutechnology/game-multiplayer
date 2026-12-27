import { Text, Title } from "@mantine/core";
import { BATTLE_STATS, STAT_NAME, type StatKey, type SuggestTarget, type Suggestion } from "@game/shared";
import { num } from "../../../lib/format.ts";
import { Panel, Say } from "../../../lib/ui.tsx";
import { inCell } from "./draft.ts";
import { nameOf } from "./names.ts";

const of100 = (n: number) => num(n * 100 + 0.5);
const cell = (path: string, value: number) => Number(inCell(path, value)).toLocaleString("vi-VN");

/** Lời giải thích cho số đã điền sẵn ở dưới, hoặc vì sao không có gợi ý. */
export function SuggestionBox({ theo, ma, suggestion: s }: { theo: SuggestTarget["theo"]; ma: string; suggestion: Suggestion }) {
  const name = nameOf(theo, ma);
  if (s.state === "it") {
    return <Say tone="warn">Chưa gợi ý được cho {name}: bản chỉ số đang dùng mới có {num(s.even)} trận ngang sức dùng được, cần từ {BATTLE_STATS.fights} trận của ít nhất {BATTLE_STATS.players} người. Nếu bạn vừa áp dụng số mới thì đợi vài ngày cho có trận thật rồi xem lại.</Say>;
  }
  if (s.state === "can_bang") return <Say tone="good">{name} đang cân bằng, không cần chỉnh.</Say>;
  if (s.state !== "goi_y") {
    return <Say tone="warn">Đã thử đổi chỉ số của {name} trong mức {num(BATTLE_STATS.step * 100)}% mà tỉ lệ thắng không khá hơn, nên chưa cần đổi số này.{theo === "tuong" && " Có thể do loại quân tướng hay dẫn, hãy chỉnh các loại quân trước."}</Say>;
  }
  const stat = theo === "tuong" ? "sức lệnh (%)" : STAT_NAME[s.path.split(".").at(-1) as StatKey].toLowerCase();
  const off = Math.abs(s.after - 0.5) >= BATTLE_STATS.gap;
  return (
    <Panel pad>
      <Title order={2}>Gợi ý: {s.to < s.from ? "giảm" : "tăng"} {stat} của {name} từ {cell(s.path, s.from)} {s.to < s.from ? "xuống" : "lên"} {cell(s.path, s.to)}</Title>
      <Text>Đánh lại {num(s.even)} trận ngang sức gần đây với số mới thì {name} thắng khoảng <strong>{of100(s.after)}</strong> trên 100 trận, hiện là {of100(s.before)}. Cân bằng là 50.</Text>
      {s.others.length > 0 && <Text>Bên khác đổi theo: {s.others.map((o) => `${nameOf(theo, o.key)} từ ${of100(o.before)} thành ${of100(o.after)}`).join("; ")}.</Text>}
      {off && <Text>Mỗi lần chỉ đổi nhiều nhất {num(BATTLE_STATS.step * 100)}%, nên lần này chưa cân bằng hẳn. Áp dụng xong, đợi vài ngày có trận mới rồi xem gợi ý tiếp.</Text>}
      <Text c="dimmed">Số mới đã điền sẵn ở dưới nhưng game chưa đổi. Đồng ý thì bấm Áp dụng vào game. Đây là dự kiến, người chơi có thể đổi cách xếp quân.</Text>
    </Panel>
  );
}
