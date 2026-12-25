import { useEffect, useState } from "react";
import { FACTIONS, FACTION_NAME, RANKS, type Faction, type RankBoard, type RankRow, type ServerMessage } from "@game/shared";
import { Sheet, num } from "./common.tsx";

const BOARDS: Record<RankBoard, string> = { nguoi: "Người chơi", lien_minh: "Liên minh" };

export function RankPanel({ ranks, onAsk, onClose }: {
  ranks: Extract<ServerMessage, { t: "ranks" }> | null; onAsk: (board: RankBoard, faction: Faction | null) => void; onClose: () => void;
}) {
  const [board, setBoard] = useState<RankBoard>("nguoi");
  const [faction, setFaction] = useState<Faction | null>(null);
  useEffect(() => {
    onAsk(board, faction);
    const timer = setInterval(() => onAsk(board, faction), RANKS.seconds * 1_000);
    return () => clearInterval(timer);
  }, [board, faction, onAsk]);
  // Bảng vừa đổi mà máy chủ chưa trả lời thì chưa hiện số của bảng cũ.
  const shown = ranks?.board === board && ranks.faction === faction ? ranks : null;
  const mine = shown?.mine;
  return (
    <Sheet title="Bảng đua lực chiến" icon={<img className="sheet-icon" src="/svg/icon_diem_trieu.svg" alt="" />} onClose={onClose} wide>
      <div className="tabs" role="tablist">
        {(Object.keys(BOARDS) as RankBoard[]).map((b) => <button key={b} role="tab" aria-selected={b === board} className={b === board ? "on" : ""} onClick={() => setBoard(b)}>{BOARDS[b]}</button>)}
      </div>
      <label className="field">Phe
        <select value={faction ?? ""} onChange={(e) => setFaction((e.target.value || null) as Faction | null)}>
          <option value="">Tất cả các phe</option>
          {FACTIONS.map((f) => <option key={f} value={f}>{FACTION_NAME[f]}</option>)}
        </select>
      </label>
      {!shown ? <p className="muted">Đang tải…</p> : (
        <div key={`${board}:${faction}`} className="tab-page">
          <div className="mine">{mine ? <Row row={mine} board={board} mine /> : <p className="muted">{board === "lien_minh" ? "Liên minh của bạn không có trong bảng này." : "Bạn thuộc phe khác nên không có trong bảng này."}</p>}</div>
          {shown.rows.length === 0 && <p className="muted">Chưa có {board === "nguoi" ? "ai" : "liên minh nào"} trong bảng này.</p>}
          <ol className="ranks">{shown.rows.map((r) => <li key={r.id}><Row row={r} board={board} mine={r.id === mine?.id} /></li>)}</ol>
          <p className="muted">
            {shown.total > shown.rows.length && `Hiện ${shown.rows.length} trên ${num(shown.total)}. `}
            {board === "nguoi" ? "Lực chiến tính từ lính, nhà và nghiên cứu." : `Cộng lực chiến của ${RANKS.allyTop} người cao nhất trong liên minh.`}{shown.rows.some((r) => r.gifted) && ` Dấu quà: ${board === "nguoi" ? "người này" : "có thành viên"} từng được ban quản trị tặng quà.`}
          </p>
        </div>
      )}
    </Sheet>
  );
}

function Row({ row, board, mine }: { row: RankRow; board: RankBoard; mine: boolean }) {
  return (
    <div className={`line rank ${mine ? "me" : ""}`}>
      <b className={row.rank <= 3 ? "top3" : ""}>{num(row.rank)}</b>
      <div>
        <strong>{row.tag && `[${row.tag}] `}{row.name}{row.gifted && <span className="gifted" title="Từng được ban quản trị tặng quà">quà</span>}</strong>
        <small><span className={`name ${row.faction}`}>{FACTION_NAME[row.faction]}</span>, {board === "nguoi" ? `lều cấp ${row.size}` : `${row.size} người`}</small>
      </div>
      <b className="power">{num(row.power)}</b>
    </div>
  );
}
