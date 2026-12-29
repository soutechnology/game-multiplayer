import { useCallback, useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { CLUSTER_SIZE, FACTIONS, NEW_SERVER_DAYS, clusters, type ServerRow } from "@game/shared";
import { savedWorld, servers } from "../net.ts";
import "./servers.css";

const full = (row: ServerRow) => row.closed.length === FACTIONS.length;
const open = (row: ServerRow) => row.up && !full(row);
const badge = (row: ServerRow): [string, string] => (!row.up ? ["off", "Bảo trì"] : full(row) ? ["full", "Đầy"] : row.day <= NEW_SERVER_DAYS ? ["new", "Mới"] : ["old", "Đang mở"]);
const age = (row: ServerRow) => (!row.up ? "Đang khởi động lại" : row.day === 0 ? "Sắp mở" : `Ngày ${row.day}`);

/** Năm tranh đảo thay phiên theo số thế giới, nên một cụm không đảo nào trùng. */
const island = (world: number) => `/web/the_gioi_${((world - 1) % CLUSTER_SIZE) + 1}.webp`;

/** Danh sách thế giới và thế giới đang chọn. Chưa chọn, hoặc chỗ đã chọn không vào được, thì lấy thế giới mới nhất còn chỗ. */
export function useServers() {
  const [rows, setRows] = useState<readonly ServerRow[]>([]);
  const [picked, setPicked] = useState(savedWorld.get);
  const refresh = useCallback(() => { void servers().then((list) => { if (list) setRows(list.servers); }); }, []);
  useEffect(refresh, [refresh]);
  const current = rows.find((r) => r.world === picked && open(r)) ?? [...rows].sort((a, b) => b.world - a.world).find(open);
  const pick = (world: number) => { savedWorld.set(world); setPicked(world); };
  return { rows, current, pick, refresh };
}

/** Ô chọn thế giới: chỉ hiện khi có từ hai thế giới. Bấm thì mở bảng chia theo cụm, mới nhất đứng trên. */
export function ServerPicker({ rows, current, pick, refresh }: ReturnType<typeof useServers>) {
  const [shown, setShown] = useState(false);
  if (rows.length < 2) return null;
  return (
    <>
      <button type="button" className="server-pick" onClick={() => { refresh(); setShown(true); }}>
        {current && <img src={island(current.world)} alt="" width={640} height={400} />}
        <b>{current ? `Thế giới ${current.world}` : "Chưa có chỗ"}</b>
        {current && <small>{age(current)}</small>}
        <span>Đổi</span>
      </button>
      {shown && createPortal(
        <div className="server-sheet" role="dialog" aria-modal="true" aria-label="Chọn thế giới" onKeyDown={(e) => { if (e.key === "Escape") setShown(false); }}>
          <div className="server-board">
            <header>
              <h2>Chọn thế giới</h2>
              <p>Biển đã rút. Chọn vùng đất bạn sẽ dựng trại.</p>
              <button type="button" className="shut" autoFocus aria-label="Đóng" onClick={() => setShown(false)}>×</button>
            </header>
            <div className="server-list">
              {clusters(rows).map(({ cluster, servers: list }) => (
                <section key={cluster}>
                  <h3>Cụm {cluster}</h3>
                  <ul>
                    {list.map((row) => {
                      const [kind, word] = badge(row);
                      return (
                        <li key={row.world}>
                          <button type="button" className={kind} disabled={!open(row)} aria-pressed={row.world === current?.world} onClick={() => { pick(row.world); setShown(false); }}>
                            <img src={island(row.world)} alt="" width={640} height={400} loading="lazy" />
                            <em>{word}</em>
                            <b>Thế giới {row.world}</b><small>{age(row)}</small>
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                </section>
              ))}
            </div>
          </div>
        </div>, document.body)}
    </>
  );
}
