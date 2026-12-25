import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import {
  BEAST, BEAST_LEVELS, BRANCH, BRANCHES, FACTION_NAME, HOME_LAND, PEOPLE, POINTS, RESOURCES, RESOURCE_NAME, STAMINA,
  NEW_BUILDING, campPower, canPay, countTroops, currentQuest, foodHoursLeft, freeBuilders, homeFaction, isPassable, isStanding, levelRow, mainLevel, questDone, questProgress, ratesPerHour, statsOf, upgradeNeeds, walkableFrom,
  type Building, type CampState, type OwnUnit, type PlayerInfo, type Quest, type Site,
} from "@game/shared";
import { battleAt } from "./game/battleClock.ts";
import { MapView } from "./game/MapView.ts";
import { GameClient, logout } from "./net.ts";
import { BuildMenu, BuildingPanel } from "./ui/BuildingPanel.tsx";
import { CampScreen } from "./ui/CampScreen.tsx";
import { FactionContext, Icon, StatRow, brief, duration, num, useNow, type Run } from "./ui/common.tsx";
import { DispatchPanel } from "./ui/DispatchPanel.tsx";
import { QuestPanel } from "./ui/QuestPanel.tsx";
import { ReportPanel } from "./ui/ReportPanel.tsx";
import { SeasonNotice } from "./ui/SeasonNotice.tsx";

interface Target { x: number; y: number; siteId: string | null }
type Panel = { kind: "building"; building: Building } | { kind: "dispatch"; target: Target } | { kind: "quests" } | { kind: "reports" } | { kind: "buildMenu" };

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
  const { status, player, camp } = useSyncExternalStore(client.subscribe, client.getSnapshot);
  useEffect(() => { if (status === "signed-out") onSignedOut(); }, [status, onSignedOut]);
  if (!player || !camp) return <div className="loading">{status === "offline" ? "Chưa nối được máy chủ. Đang thử lại…" : "Đang vào thế giới…"}</div>;
  return <Playing client={client} player={player} onLeave={() => { void logout(token); onSignedOut(); }} />;
}

function Playing({ client, player, onLeave }: { client: GameClient; player: PlayerInfo; onLeave: () => void }) {
  const { status, units, devices, reports, pace, camp: saved } = useSyncExternalStore(client.subscribe, client.getSnapshot);
  const now = useNow(client);
  // Tính lại mỗi giây và ngay khi máy chủ gửi trạng thái mới.
  const camp = useMemo(() => client.campNow()!, [client, saved, now]);
  const [view, setView] = useState<"map" | "camp">("camp");
  const [panel, setPanel] = useState<Panel | null>(null);
  const [placing, setPlacing] = useState<Building | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [target, setTarget] = useState<Target | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [mapError, setMapError] = useState(false);
  const [seenReport, setSeenReport] = useState(reports[0]?.id);
  const host = useRef<HTMLDivElement>(null);
  const map = useRef<MapView | null>(null);

  useEffect(() => {
    const next = new MapView(client, {
      onUnit: (id) => { setSelectedId(id); setTarget(null); },
      onSite: (id) => { const site = client.sites.get(id); if (site) setTarget({ x: site.x, y: site.y, siteId: id }); },
      onCamp: () => setView("camp"),
      onGround: (x, y) => setTarget((open) => (open ? null : { x, y, siteId: null })),
      onMove: () => {},
    });
    map.current = next;
    next.mount(host.current!).catch((error) => { console.error(error); setMapError(true); });
    return () => { map.current = null; next.destroy(); };
  }, [client]);
  useEffect(() => map.current?.select(selectedId), [selectedId]);
  useEffect(() => map.current?.showTarget(target), [target]);
  useEffect(() => {
    if (!notice) return;
    const timer = setTimeout(() => setNotice(null), 5_000);
    return () => clearTimeout(timer);
  }, [notice]);
  // Chuyện vừa xảy ra ngoài bản đồ thì báo ngay, không bắt mở nhật ký.
  const latest = reports[0];
  useEffect(() => {
    if (!latest || latest.id === seenReport || client.now() - latest.at > 10_000) return;
    if (latest.kind === "battle") setNotice(`${latest.won ? "Thắng" : "Thua"} ${BEAST[latest.beast].name} cấp ${latest.level}. ${num(countTroops(latest.fallen))} lính bị thương.`);
    else if (latest.kind === "gather") setNotice(`Đạo quân mang về ${num(latest.amount)} ${RESOURCE_NAME[latest.resource].toLowerCase()}.`);
    else setNotice(latest.text);
  }, [latest, seenReport, client]);

  const run = useCallback<Run>(async (order) => {
    const error = await client.order(order);
    if (error) setNotice(error);
    return error === null;
  }, [client]);
  const closePanel = useCallback(() => setPanel(null), []);

  const place = (building: Building) => { setPanel(null); setTarget(null); setView("camp"); setPlacing(building); };
  const showOnMap = (x: number, y: number) => { setPanel(null); setView("map"); map.current?.focus(x, y); };
  /** Chỗ gần nhất mà quân đi bộ tới được qua phần đất đã khám phá. */
  const nearestSite = (ok: (s: Site) => boolean) => {
    const reach = walkableFrom(player.camp.x, player.camp.y + 2, (x, y) => { const tile = client.tile(x, y); return tile !== undefined && isPassable(tile); });
    const near = [...client.sites.values()].filter((s) => ok(s) && !s.busy).sort((a, b) => Math.hypot(a.x - player.camp.x, a.y - player.camp.y) - Math.hypot(b.x - player.camp.x, b.y - player.camp.y));
    return near.find((s) => reach.has(`${s.x},${s.y}`)) ?? near[0];
  };
  const goToSite = (ok: (s: Site) => boolean, otherwise: string) => {
    const site = nearestSite(ok);
    if (!site) return setNotice(otherwise);
    showOnMap(site.x, site.y);
    setTarget({ x: site.x, y: site.y, siteId: site.id });
  };
  const gather = () => goToSite((s) => s.kind === "node" && s.resource === "luong", "Chưa thấy bãi hái nào còn trống. Hãy cử trinh sát mở thêm mây.");

  function goTo({ goal }: Quest) {
    setPanel(null);
    if (goal.kind === "building") {
      const fresh = !isStanding(camp, goal.building) && upgradeNeeds(camp, goal.building).length === 0 && freeBuilders(camp) > 0 && canPay(camp, NEW_BUILDING.cost);
      return fresh ? place(goal.building) : setPanel({ kind: "building", building: goal.building });
    }
    if (goal.kind === "tier") return setPanel({ kind: "building", building: "hoc_vien" });
    if (goal.kind === "bothDevices") return;
    switch (goal.stat) {
      case "trained": case "trainedTier2": return setPanel({ kind: "building", building: "trai_bo" });
      case "healed": return setPanel({ kind: "building", building: "benh_xa" });
      case "wins": return goToSite((s) => s.kind === "beast" && s.level === 1, "Quanh đây hết bầy cấp 1. Hãy cử trinh sát mở thêm mây.");
      case "bestBeast": return goToSite((s) => s.kind === "beast" && s.level === goal.count, `Chưa thấy bầy cấp ${goal.count}. Hãy cử trinh sát mở thêm mây.`);
      case "scouted": {
        const scout = units.find((u) => u.kind === "scout" && !u.march) ?? units.find((u) => u.kind === "scout");
        if (!scout) return;
        const at = client.unitPosition(scout);
        setSelectedId(scout.id);
        showOnMap(at.x, at.y);
        return setNotice("Thu nhỏ bản đồ, bấm vào phần mây xám rồi chọn Cử trinh sát.");
      }
      default: return goToSite((s) => s.kind === "node", "Chưa thấy bãi nào. Hãy cử trinh sát mở thêm mây.");
    }
  }

  const { income, eaten } = ratesPerHour(camp);
  const hoursLeft = foodHoursLeft(camp);
  const quest = currentQuest(camp);
  const armies = units.filter((u) => u.army);
  const power = campPower(camp, armies.flatMap((u) => [u.army!.troops, u.army!.wounded]));
  const site = target?.siteId ? client.sites.get(target.siteId) ?? null : null;

  return (
    <FactionContext value={player.faction}>
    <div className="game">
      <div ref={host} className="map" />
      {mapError && view === "map" && <div className="loading">Máy này không vẽ được bản đồ. Bạn thử cập nhật trình duyệt nhé.</div>}
      {view === "camp" && <CampScreen camp={camp} faction={player.faction} origin={player.origin} now={now} run={run} placing={placing} onPlaced={() => setPlacing(null)} onBuildMenu={() => setPanel({ kind: "buildMenu" })} onOpen={(building) => setPanel({ kind: "building", building })} />}

      <header className="top">
        <div className="top-row">
          <div className={`who ${player.faction}`}>
            <img src={`/tuong/${player.leader}.png`} alt="" />
            <div><strong>{player.name}</strong><span>{FACTION_NAME[player.faction]} · lực chiến {num(power)}</span></div>
          </div>
          <div className={`link-state ${status}`} role="status">
            {status === "online" ? `${devices > 1 ? `${devices} thiết bị` : "Đã kết nối"} · bản ${__VERSION__}` : "Đang nối lại"}
          </div>
          <button className="quiet" onClick={onLeave}>Thoát</button>
        </div>
        <ul className="resources">
          {RESOURCES.map((r) => {
            const rate = income[r] - (r === "luong" ? eaten : 0);
            return (
              <li key={r} title={`${RESOURCE_NAME[r]}: ${num(camp.resources[r])}`}>
                <Icon name={r} size={26} /><b>{brief(camp.resources[r])}</b><small className={rate < 0 ? "minus" : ""}>{rate < 0 ? "-" : "+"}{num(Math.abs(rate))}/giờ</small>
              </li>
            );
          })}
          <li title="Sức bền, dùng để đánh thú"><Icon name="suc_ben" size={26} /><b>{num(camp.stamina)}</b><small>/{STAMINA.max}</small></li>
          <li title="Phút rút ngắn"><Icon name="toc_do" size={26} /><b>{num(camp.speedupMinutes)}</b><small>phút</small></li>
        </ul>
        {hoursLeft <= PEOPLE.warnHours[0] && (
          <div className={`food-warning ${hoursLeft <= PEOPLE.warnHours[1] ? "urgent" : ""}`} role="alert">
            <span>{hoursLeft <= 0 ? "Hết thức ăn. Toàn quân đánh yếu đi 10%." : `Thức ăn chỉ còn đủ ${duration(hoursLeft * 3600)}.`}</span>
            <button onClick={gather}>Đi hái lượm</button>
            <button onClick={() => setPanel({ kind: "building", building: "nha_chinh" })}>Cho lính về làm dân</button>
          </div>
        )}
        {quest && <QuestChip camp={camp} quest={quest} onOpen={() => setPanel({ kind: "quests" })} onGo={() => goTo(quest)} onClaim={() => run({ t: "claim", quest: quest.id })} />}
      </header>

      <div className="bottom">
        {notice && <div className="notice" role="alert">{notice}</div>}
        {view === "map" && target && (
          <TargetCard
            target={target} site={site} client={client} camp={camp} units={units}
            onClose={() => setTarget(null)}
            onDispatch={() => { setPanel({ kind: "dispatch", target }); setTarget(null); }}
            onMarch={async (unitId) => { setTarget(null); await run({ t: "march", unitId, x: target.x, y: target.y }); }}
          />
        )}
        {view === "map" && !target && (
          <nav className="units" aria-label="Các đội">
            {units.map((unit, i) => (
              <UnitCard
                key={unit.id} unit={unit} now={now} selected={unit.id === selectedId}
                name={unit.army ? `Đạo ${armies.indexOf(unit) + 1}` : `Trinh sát ${units.slice(0, i + 1).filter((u) => !u.army).length}`}
                onFocus={() => {
                  setSelectedId(unit.id);
                  const { x, y } = client.unitPosition(unit);
                  map.current?.focus(x, y);
                }}
                run={run} home={player.camp}
              />
            ))}
          </nav>
        )}
        <nav className="menu" aria-label="Màn hình chính">
          <button className={view === "camp" ? "on" : ""} onClick={() => { setView("camp"); setTarget(null); }}><Icon name="xay_dung" size={28} />Trại</button>
          <button className={view === "map" ? "on" : ""} onClick={() => { if (view === "map") map.current?.focus(player.camp.x, player.camp.y); setView("map"); }}><Icon name="ban_do" size={28} />Bản đồ</button>
          <button onClick={() => setPanel({ kind: "quests" })}><Icon name="nhiem_vu" size={28} />Nhiệm vụ{quest && questDone(camp, quest) && <i className="dot" />}</button>
          <button onClick={() => { setSeenReport(latest?.id); setPanel({ kind: "reports" }); }}><Icon name="kham_pha" size={28} />Nhật ký{latest && latest.id !== seenReport && <i className="dot" />}</button>
        </nav>
      </div>

      {panel?.kind === "building" && (
        <BuildingPanel key={panel.building} building={panel.building} camp={camp} origin={player.origin} now={now} pace={pace} run={run} onOpen={(building) => setPanel({ kind: "building", building })} onPlace={place} onClose={closePanel} />
      )}
      {panel?.kind === "buildMenu" && <BuildMenu camp={camp} onOpen={(building) => setPanel({ kind: "building", building })} onPlace={place} onClose={closePanel} />}
      {panel?.kind === "dispatch" && (
        <DispatchPanel
          camp={camp} player={player} x={panel.target.x} y={panel.target.y} site={panel.target.siteId ? client.sites.get(panel.target.siteId) ?? null : null}
          tile={client.tile(panel.target.x, panel.target.y)} pace={pace} run={run} onClose={closePanel} onTrain={() => setPanel({ kind: "building", building: "trai_bo" })}
        />
      )}
      {panel?.kind === "quests" && <QuestPanel camp={camp} run={run} onGo={goTo} onClose={closePanel} />}
      {panel?.kind === "reports" && <ReportPanel reports={reports} onShow={showOnMap} onClose={closePanel} />}
      <SeasonNotice playerId={player.id} faction={player.faction} />
    </div>
    </FactionContext>
  );
}

function QuestChip({ camp, quest, onOpen, onGo, onClaim }: { camp: CampState; quest: Quest; onOpen: () => void; onGo: () => void; onClaim: () => void }) {
  const { have, need } = questProgress(camp, quest);
  const done = questDone(camp, quest);
  return (
    <div className={`quest-chip ${done ? "ready" : ""}`}>
      <button className="quest-text" onClick={onOpen}><strong>{quest.title}</strong><span>{done ? "Đã xong, nhận thưởng nhé" : quest.why}</span></button>
      {done ? <button className="primary" onClick={onClaim}>Nhận</button> : quest.goal.kind === "bothDevices" ? <span>{have}/{need}</span> : <button onClick={onGo}>Đi tới<small>{num(have)}/{num(need)}</small></button>}
    </div>
  );
}

function TargetCard({ target, site, client, camp, units, onClose, onDispatch, onMarch }: {
  target: Target; site: Site | null; client: GameClient; camp: CampState; units: readonly OwnUnit[];
  onClose: () => void; onDispatch: () => void; onMarch: (unitId: string) => void;
}) {
  const hidden = client.tile(target.x, target.y) === undefined;
  const limit = levelRow(mainLevel(camp)).armies;
  const armies = units.filter((u) => u.army);
  const full = armies.length >= limit;
  const from = (u: OwnUnit) => { const p = client.unitPosition(u); return Math.hypot(p.x - target.x, p.y - target.y); };
  const scout = units.filter((u) => u.kind === "scout").sort((a, b) => Number(a.march !== null) - Number(b.march !== null) || from(a) - from(b))[0];
  const waiting = armies.filter((u) => u.army!.task.kind === "hold" && !u.army!.load && !countTroops(u.army!.wounded));
  const go = full ? <p className="warn">Đang có {armies.length} trên {limit} đạo ở ngoài. Nâng Lều Thủ Lĩnh để có thêm đạo.</p> : null;
  const others = waiting.map((u) => <button key={u.id} onClick={() => onMarch(u.id)}>Điều đạo {armies.indexOf(u) + 1} tới</button>);

  if (site?.kind === "beast") {
    const [count, tier] = BEAST_LEVELS[site.level - 1]!;
    const { name, like } = BEAST[site.beast];
    return (
      <div className="target">
        <header><img src={`/svg/${site.beast}.svg`} alt="" /><h2>{name} cấp {site.level}</h2><button className="close" onClick={onClose} aria-label="Đóng">✕</button></header>
        <p>{num(count)} con, sức ngang lính bậc {tier}. Sợ {BRANCHES.filter((b) => BRANCH[b].beats.includes(like)).map((b) => BRANCH[b].name).join(", ")}.</p>
        <StatRow stats={statsOf(BEAST[site.beast], tier)} />
        {site.busy ? <p className="warn">Đang có người đánh.</p> : go ?? <button className="primary" onClick={onDispatch}>Chọn quân đi đánh</button>}
        {!site.busy && others}
      </div>
    );
  }
  if (site) {
    const land = homeFaction(site.x, site.y);
    const effect = site.resource === HOME_LAND[land].strong ? " Vùng này mạnh về loại đó, được +30%." : site.resource === HOME_LAND[land].weak ? " Vùng này yếu loại đó, chỉ được 80%." : "";
    return (
      <div className="target">
        <header><img src={`/svg/mo_${site.resource}.svg`} alt="" /><h2>{RESOURCE_NAME[site.resource]} cấp {site.level}</h2><button className="close" onClick={onClose} aria-label="Đóng">✕</button></header>
        <p>Còn {num(site.points / POINTS[site.resource])} / {num(site.max / POINTS[site.resource])}.{effect}</p>
        {site.busy ? <p className="warn">Đang có đạo quân thu thập ở đây.</p> : go ?? <button className="primary" onClick={onDispatch}>Chọn quân đi lấy</button>}
        {!site.busy && others}
      </div>
    );
  }
  return (
    <div className="target">
      <header><h2>{hidden ? "Vùng chưa khám phá" : "Đất đã khám phá"}</h2><small>{target.x}, {target.y}</small><button className="close" onClick={onClose} aria-label="Đóng">✕</button></header>
      {scout && <button className={hidden ? "primary" : ""} onClick={() => onMarch(scout.id)}>Cử trinh sát</button>}
      {hidden ? <p className="muted">Đội quân chỉ đi được khi trinh sát đã mở mây.</p> : go ?? <button onClick={onDispatch}>Đưa quân tới đóng ở đây</button>}
      {!hidden && others}
    </div>
  );
}

function UnitCard({ unit, name, now, selected, onFocus, run, home }: {
  unit: OwnUnit; name: string; now: number; selected: boolean; onFocus: () => void; run: Run; home: { x: number; y: number };
}) {
  const { army, march } = unit;
  const working = army && "until" in army.task && army.task.until !== null;
  const fighting = working && army.task.kind === "fight";
  return (
    <div className={`unit ${selected ? "selected" : ""}`}>
      <button className="unit-main" onClick={onFocus}><strong>{name}</strong><span>{doing(unit, now)}</span></button>
      {army ? (army.task.kind !== "return" || !march) && !fighting && <button onClick={() => run({ t: "recall", unitId: unit.id })}>Về trại</button>
        : march ? <button onClick={() => run({ t: "stop", unitId: unit.id })}>Dừng</button>
        : <button onClick={() => run({ t: "march", unitId: unit.id, x: home.x, y: home.y + 2 })}>Về trại</button>}
    </div>
  );
}

function doing({ army, march }: OwnUnit, now: number): string {
  const left = duration(Math.max(0, ((march?.arriveAt ?? now) - now) / 1000));
  if (!army) return march ? `Đang dò, còn ${left}` : "Đứng yên";
  const { task, load } = army;
  if (task.kind === "return") return `${load ? `Mang ${num(load.amount)} ${RESOURCE_NAME[load.resource].toLowerCase()} về` : "Đang về"}, còn ${left}`;
  if (task.kind === "hold") return march ? `Đang đi, còn ${left}` : "Đóng quân";
  if (task.until === null) return `${task.kind === "fight" ? "Đi đánh thú" : `Đi lấy ${RESOURCE_NAME[task.resource].toLowerCase()}`}, còn ${left}`;
  if (task.kind === "gather") return `Đang thu thập, còn ${duration((task.until - now) / 1000)}`;
  if (!task.battle) return "Đang đánh";
  const { counts } = battleAt(task.battle, task.since!, task.until, now);
  return `Đang đánh: ${num(counts[0])} lính, địch còn ${num(counts[1])}`;
}
