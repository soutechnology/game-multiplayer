import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { FACTION_NAME, UNIT_NAME, type OwnUnit } from "@game/shared";
import { MapView } from "./game/MapView.ts";
import { GameClient, logout } from "./net.ts";

interface Target { x: number; y: number; screenX: number; screenY: number }

export function GameScreen({ token, onSignedOut }: { token: string; onSignedOut: () => void }) {
  const [client, setClient] = useState<GameClient | null>(null);
  useEffect(() => {
    const next = new GameClient(token);
    setClient(next);
    return () => next.close();
  }, [token]);
  return client && <Connected client={client} token={token} onSignedOut={onSignedOut} />;
}

function Connected({ client, token, onSignedOut }: { client: GameClient; token: string; onSignedOut: () => void }) {
  const { status, player, units, devices } = useSyncExternalStore(client.subscribe, client.getSnapshot);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [target, setTarget] = useState<Target | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [mapError, setMapError] = useState(false);
  const host = useRef<HTMLDivElement>(null);
  const map = useRef<MapView | null>(null);
  const joined = player !== null;

  useEffect(() => { if (status === "signed-out") onSignedOut(); }, [status, onSignedOut]);

  useEffect(() => {
    if (!joined) return;
    const view = new MapView(client, {
      onUnit: (id) => { setSelectedId(id); setTarget(null); },
      onGround: (x, y, screenX, screenY) => setTarget((open) => (open ? null : { x, y, screenX, screenY })),
      onMove: () => setTarget(null),
    });
    map.current = view;
    view.mount(host.current!).catch((error) => { console.error(error); setMapError(true); });
    return () => { map.current = null; view.destroy(); };
  }, [client, joined]);

  useEffect(() => map.current?.select(selectedId), [selectedId]);
  useEffect(() => map.current?.showTarget(target), [target]);
  useEffect(() => {
    if (!notice) return;
    const timer = setTimeout(() => setNotice(null), 5_000);
    return () => clearTimeout(timer);
  }, [notice]);

  async function run(command: Promise<string | null>) {
    setTarget(null);
    const error = await command;
    if (error) setNotice(error);
  }

  if (!player) return <div className="loading">{status === "offline" ? "Chưa nối được máy chủ. Đang thử lại…" : "Đang vào thế giới…"}</div>;

  const army = units.find((u) => u.kind === "army");
  const scout = units.find((u) => u.kind === "scout");
  const targetHidden = target && client.tile(target.x, target.y) === undefined;

  return (
    <div className="game">
      <div ref={host} className="map" />
      {mapError && <div className="loading">Máy này không vẽ được bản đồ. Bạn thử cập nhật trình duyệt nhé.</div>}

      <header className="top">
        <div className={`who ${player.faction}`}>
          <strong>{player.name}</strong>
          <span>{FACTION_NAME[player.faction]}</span>
        </div>
        <div className={`link-state ${status}`} role="status">
          {status === "online" ? (devices > 1 ? `Đang mở trên ${devices} thiết bị` : "Đã kết nối") : "Mất kết nối, đang nối lại"}
        </div>
        <button className="quiet" onClick={() => { void logout(token); onSignedOut(); }}>Thoát</button>
      </header>

      {target && (
        <div className="target" style={{ left: `clamp(8px, ${target.screenX}px - 105px, 100vw - 218px)`, top: target.screenY > 220 ? target.screenY - 172 : target.screenY + 28 }}>
          <p>{targetHidden ? "Vùng chưa khám phá" : "Đất đã khám phá"} <small>{target.x}, {target.y}</small></p>
          {scout && <button className="primary" onClick={() => run(client.march(scout.id, target.x, target.y))}>Cử trinh sát</button>}
          {army && !targetHidden && <button onClick={() => run(client.march(army.id, target.x, target.y))}>Đưa quân tới đây</button>}
          {targetHidden && <p className="hint">Đội quân chỉ đi được khi trinh sát đã mở mây.</p>}
        </div>
      )}

      <div className="bottom">
        {notice && <div className="notice" role="alert">{notice}</div>}
        <nav className="units" aria-label="Các đội">
          {units.map((unit) => (
            <UnitCard
              key={unit.id} unit={unit} client={client} selected={unit.id === selectedId}
              onFocus={() => {
                setSelectedId(unit.id);
                const { x, y } = client.unitPosition(unit);
                map.current?.focus(x, y);
              }}
              onHalt={() => run(client.halt(unit.id))}
              onReturn={() => run(client.march(unit.id, player.camp.x, player.camp.y + 2))}
            />
          ))}
        </nav>
      </div>
    </div>
  );
}

function UnitCard({ unit, client, selected, onFocus, onHalt, onReturn }: {
  unit: OwnUnit; client: GameClient; selected: boolean; onFocus: () => void; onHalt: () => void; onReturn: () => void;
}) {
  const [now, setNow] = useState(client.now);
  const moving = unit.march !== null;
  useEffect(() => {
    if (!moving) return;
    setNow(client.now());
    const timer = setInterval(() => setNow(client.now()), 250);
    return () => clearInterval(timer);
  }, [client, moving, unit.march]);
  const left = unit.march ? Math.max(0, Math.ceil((unit.march.arriveAt - now) / 1000)) : 0;

  return (
    <div className={`unit ${selected ? "selected" : ""}`}>
      <button className="unit-main" onClick={onFocus}>
        <strong>{UNIT_NAME[unit.kind]}</strong>
        <span>{moving ? `Đang đi, còn ${formatTime(left)}` : "Đứng yên"}</span>
      </button>
      {moving ? <button onClick={onHalt}>Dừng</button> : <button onClick={onReturn}>Về trại</button>}
    </div>
  );
}

function formatTime(seconds: number): string {
  const minutes = Math.floor(seconds / 60);
  return minutes ? `${minutes} phút ${String(seconds % 60).padStart(2, "0")} giây` : `${seconds} giây`;
}
