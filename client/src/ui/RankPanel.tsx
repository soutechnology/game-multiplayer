import { useEffect, useState } from "react";
import { CRAFT, CRAFTS, FACTIONS, FACTION_NAME, RANKS, isWeekBoard, type Faction, type RankBoard, type RankRow, type ServerMessage } from "@game/shared";
import { Icon, duration, num } from "./common.tsx";
import { SceneStage } from "./SceneStage.tsx";
import { Select } from "./Select.tsx";
import { magnified } from "../show.ts";

const BOARDS: Record<RankBoard, string> = { nguoi: "Lực chiến", lien_minh: "Liên minh", quan: "Quân số", nghe: "Nghề", tang_truong: "Tăng trưởng tuần", tho_san: "Thợ săn tuần" };
const BOARD_ICON: Record<RankBoard, string> = { nguoi: "tan_cong", lien_minh: "lien_minh", quan: "tuong", nghe: "nghe_che_tac", tang_truong: "nang_cap", tho_san: "trum" };
const percent = new Intl.NumberFormat("vi-VN", { maximumFractionDigits: 1 });
const scoreText = (board: RankBoard, score: number) => (board === "tang_truong" ? `+${percent.format(score)}%` : board === "tho_san" || board === "nghe" ? `Cấp ${score}` : board === "nguoi" || board === "lien_minh" ? magnified(score) : num(score));
const NOTE: Record<RankBoard, string> = {
  nguoi: "Lực chiến tính từ lính, nhà và nghiên cứu.",
  lien_minh: `Cộng lực chiến của ${RANKS.allyTop} người cao nhất trong liên minh.`,
  quan: "Đếm mọi lính, kể cả lính bị thương và đang ở ngoài trại.",
  nghe: "Xếp theo cấp của nghề đang chọn.",
  tang_truong: "Tính phần trăm lực chiến tăng thêm so với mức cao nhất từng đạt tới đầu tuần. Nhóm cố định từ đầu tuần.",
  tho_san: "Xếp theo bầy thú cấp cao nhất đã hạ trong tuần. Bằng nhau thì ai hạ trước đứng trên.",
};

export function RankPanel({ ranks, now, onAsk, onClose }: {
  ranks: Extract<ServerMessage, { t: "ranks" }> | null; now: number; onAsk: (board: RankBoard, faction: Faction | null, bracket: number | null) => void; onClose: () => void;
}) {
  const [board, setBoard] = useState<RankBoard>("nguoi");
  const [faction, setFaction] = useState<Faction | null>(null);
  const [bracket, setBracket] = useState<number | null>(null);
  useEffect(() => {
    onAsk(board, faction, bracket);
    const timer = setInterval(() => onAsk(board, faction, bracket), RANKS.seconds * 1_000);
    return () => clearInterval(timer);
  }, [board, faction, bracket, onAsk]);
  // Bảng vừa đổi mà máy chủ chưa trả lời thì chưa hiện số của bảng cũ.
  const shown = ranks?.board === board && ranks.faction === faction && (bracket === null || (board !== "tang_truong" && board !== "nghe") || ranks.bracket === bracket) ? ranks : null;
  const mine = shown?.mine;
  return (
    <SceneStage scene="arena" title="Bảng đua" icon="diem_trieu" onClose={onClose}>
      <div className="arena-boards" role="tablist">
        {(Object.keys(BOARDS) as RankBoard[]).map((b) => <button key={b} role="tab" aria-selected={b === board} className="dk" onClick={() => { setBoard(b); setBracket(null); }}><Icon name={BOARD_ICON[b]} size={36} /><span>{BOARDS[b]}</span></button>)}
      </div>
      <div className="arena-filters">
      <label className="field">Phe
        <Select value={faction ?? ""} onChange={(v) => setFaction((v || null) as Faction | null)}>
          <option value="">Tất cả các phe</option>
          {FACTIONS.map((f) => <option key={f} value={f}>{FACTION_NAME[f]}</option>)}
        </Select>
      </label>
      {board === "tang_truong" && (
        <label className="field">Nhóm Bậc Trại
          <Select value={bracket ?? shown?.bracket ?? 0} onChange={(v) => setBracket(Number(v))}>
            {RANKS.brackets.map(([from, to], i) => <option key={from} value={i}>Bậc Trại {from} đến {to}{shown?.own === i && ", nhóm của bạn"}</option>)}
          </Select>
        </label>
      )}
      {board === "nghe" && (
        <label className="field">Nghề
          <Select value={bracket ?? 0} onChange={(v) => setBracket(Number(v))}>
            {CRAFTS.map((c, i) => <option key={c} value={i}>{CRAFT[c].name}</option>)}
          </Select>
        </label>
      )}
      </div>
      {!shown ? <p className="muted">Đang tải…</p> : (
        <div key={`${board}:${faction}:${shown.bracket}`} className="tab-page">
          {!mine && <div className="mine"><p className="muted">{absence(board, shown.own, shown.bracket)}</p></div>}
          {shown.closedAt && <p><strong>Kết quả cuối mùa</strong>, chốt ngày {new Date(shown.closedAt).toLocaleDateString("vi-VN")}.</p>}
          {shown.closesAt && <p>Chốt sau {duration((shown.closesAt - now) / 1000)}. Người đứng đầu mang danh hiệu “{isWeekBoard(board) && RANKS.title[board]}” trong tuần kế tiếp.</p>}
          {shown.last && shown.last.length > 0 && <p className="muted">Tuần trước: {shown.last.map((w) => `${w.place}. ${w.name} (${scoreText(board, w.score)})`).join(", ")}.</p>}
          {shown.rows.length === 0 && <p className="muted">Chưa có {board === "lien_minh" ? "liên minh nào" : "ai"} trong bảng này.</p>}
          {shown.rows.length > 0 && <ol className="arena-podium">{shown.rows.slice(0, 3).map((r, i) => (
            <li key={r.id} className={`p${i + 1}${r.id === mine?.id ? " me" : ""}`}>
              <span className="arena-face" aria-hidden="true">{[...r.name][0]?.toUpperCase()}</span>
              <strong>{r.tag && `[${r.tag}] `}{r.name}</strong>
              <small><span className={`name ${r.faction}`}>{FACTION_NAME[r.faction]}</span>{r.gifted && <span className="gifted">quà</span>}{r.titles.map((t) => <span key={t} className="gifted title">{t}</span>)}</small>
              <div><b>{r.rank}</b><span>{scoreText(board, r.score)}</span><small>{board === "lien_minh" ? `${r.size} người` : `Bậc Trại ${r.size}`}</small></div>
            </li>
          ))}</ol>}
          {shown.rows.length > 3 && <ol className="ranks">{shown.rows.slice(3).map((r) => <li key={r.id}><Row row={r} board={board} mine={r.id === mine?.id} /></li>)}</ol>}
          {/* Chỉ ghim dòng của mình khi mình không nằm trong danh sách. */}
          {mine && !shown.rows.some((r) => r.id === mine.id) && <div className="mine"><Row row={mine} board={board} mine /></div>}
          <p className="muted">
            {shown.total > shown.rows.length && `Hiện ${shown.rows.length} trên ${num(shown.total)}. `}
            {NOTE[board]}{shown.rows.some((r) => r.gifted) && ` Dấu quà: ${board === "lien_minh" ? "có thành viên" : "người này"} từng được ban quản trị tặng quà.`}
          </p>
        </div>
      )}
    </SceneStage>
  );
}

/** Vì sao mình không có tên trong bảng đang xem. */
function absence(board: RankBoard, own: number | null, bracket: number): string {
  if (board === "lien_minh") return "Liên minh của bạn không có trong bảng này.";
  if (board === "tho_san") return "Bạn chưa có tên trong bảng này. Hạ một bầy thú trong tuần để vào bảng.";
  if (board === "nguoi") return "Bạn thuộc phe khác nên không có trong bảng này.";
  if (board === "quan") return "Bạn chưa có tên trong bảng này.";
  if (board === "nghe") return "Bạn chưa có tên trong bảng này. Lên cấp nghề này để vào bảng.";
  if (own === null) return `Bạn chưa vào bảng này. Đầu tuần cần từ Bậc Trại ${RANKS.brackets[0][0]} và đã chơi ít nhất ${RANKS.minDays} ngày.`;
  return own === bracket ? "Bạn chưa có tên trong bảng này. Lực chiến cần vượt mức cao nhất tới đầu tuần." : "Bạn ở nhóm khác.";
}

function Row({ row, board, mine }: { row: RankRow; board: RankBoard; mine: boolean }) {
  return (
    <div className={`line rank ${mine ? "me" : ""}`}>
      <b className={row.rank <= 3 ? "top3" : ""}>{num(row.rank)}</b>
      <div>
        <strong>{row.tag && `[${row.tag}] `}{row.name}{row.gifted && <span className="gifted" title="Từng được ban quản trị tặng quà">quà</span>}{row.titles.map((t) => <span key={t} className="gifted title">{t}</span>)}</strong>
        <small><span className={`name ${row.faction}`}>{FACTION_NAME[row.faction]}</span>, {board === "lien_minh" ? `${row.size} người` : `Bậc Trại ${row.size}`}</small>
      </div>
      <b className="power">{scoreText(board, row.score)}</b>
    </div>
  );
}
