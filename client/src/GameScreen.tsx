import { Fragment, useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { CRAFTS, dailyReady, yardReady, eventsFor, eventReady, beastStats, type Origin,
  BEAST, BEAST_LEVELS, BOSS, BRANCH, BRANCHES, FACTION_NAME, FLAME_NAME, HOME_LAND, PEOPLE, POINTS, RESOURCES, RESOURCE_NAME, GOOD_NAME, REGIONAL_TRAINING, goodPoints, isMaterial, REGION, regionsWith,
  NEW_BUILDING, TECH, BUILDINGS, atMaxSize, campPower, canPay, countTroops, currentQuest, homesteadReady, soldiersTotal, foodHoursLeft, freeBuilders, helpsLeft, homeFaction, isPassable, toHelp, marchAt, marksOf, isStanding, nextDemob, questDone, questProgress, ratesPerHour, statsOf, tuning, upgradeBlocked, walkableFrom, worldDay,
  exempt, foodCut, fullMealHours, isShort, isThrifty, regionCenter,
  NAVY, RING, SHIPS, isAirborne, isFlyer, isPromotion, Tile, cargoCount, cargoRoom, isFleet, isSolo, isShip, parseTroop, regionAt, campRow, facePoint, isWarLand, ringAt, safeUntil, shoreReach, shoreShooters,
  beastSide, campScale, ALPHA, huntLimit, campForce, fight, groundAt, isHungry, leadSide, BUILDING, levelRow,
  isOfficer,
  type Wharf, type AllyState, type Bag, type BandView, type Report, type BattleEnd, type BattleView, lossReason, type BossView, bossName, type Building, type CampState, type Channel, type FlagView, type General, type OtherEntity, type Outpost, type OwnUnit, type PlayerInfo, type PassView, type Quest, type Ring, RINGS, type Faction, PASS, PASS_NAME, PASS_ORDERS, PASS_ORDER_NAME, passesBefore, type PassOrder, type Region, type SiegeView, type Site, type SpiralView, type TributeView, type Troops, type Good, } from "@game/shared";
import { audio, roarOf } from "./fx/audio.ts";
import { GROUND_AT, type Effect } from "./fx/effects.ts";
import { EffectOverlay } from "./fx/overlay.ts";
import { quality, watchDevice } from "./fx/quality.ts";
import { sweep } from "./fx/sheets.ts";
import { GameEvents, bossMoments } from "./fx/events.ts";
import { bossLine, leaderLine, type Line } from "./fx/lines.ts";
import { battleAt } from "./game/battleClock.ts";
import { MapView, type MapPlace } from "./game/MapView.ts";
import { canDrag, commandFor, dragTag, planDrop, type DragTag, type Drop, type DropContext, type MarchOrder } from "./game/dragOrder.ts";
import { GameClient, logout } from "./net.ts";
import { cardAside } from "./screen.ts";
import { ArmyDock } from "./ui/ArmyDock.tsx";
import { GiftNotice } from "./ui/GiftNotice.tsx";
import { BossBanner, BossCard, BossPanel, bossHeadline } from "./ui/BossCards.tsx";
import { AlliancePanel, newsText } from "./ui/AlliancePanel.tsx";
import { BuildMenu, BuildingPanel, listTroops } from "./ui/BuildingPanel.tsx";
import { PeoplePanel } from "./ui/PeoplePanel.tsx";
import { CampScreen } from "./ui/CampScreen.tsx";
import { ChatPanel, speaker, useRead } from "./ui/ChatPanel.tsx";
import { REACH_NOTE, BoostContext, FactionContext, CloseButton, GatherContext, Icon, LoreContext, SheetPhaseContext, StatRow, brief, duration, num, useLinger, useNow, type Run } from "./ui/common.tsx";
import { DispatchPanel } from "./ui/DispatchPanel.tsx";
import { DockPanel } from "./ui/DockPanel.tsx";
import { FirstLoading } from "./ui/FirstLoading.tsx";
import { Maintenance } from "./ui/Maintenance.tsx";
import { FeedbackPanel } from "./ui/FeedbackPanel.tsx";
import { BagPanel } from "./ui/BagPanel.tsx";
import { CouponPanel } from "./ui/CouponPanel.tsx";
import { LeadersPanel } from "./ui/LeadersPanel.tsx";
import { NatureBanner, NaturePanel, Siren, isRain, skyNow, natureHeadline, natureHere, natureIcon, natureText } from "./ui/NaturePanel.tsx";
import { BuildWharf, HullBar, OtherWharf, WharfCard } from "./ui/FerryCards.tsx";
import { ArmyBars, FoundActions, OtherOutpost, OutpostCard, canRest, deathWarning } from "./ui/OutpostCards.tsx";
import { QuestPanel } from "./ui/QuestPanel.tsx";
import { FlamePanel } from "./ui/FlamePanel.tsx";
import { RankPanel } from "./ui/RankPanel.tsx";
import { TradePanel, tradeCalls } from "./ui/TradePanel.tsx";
import { ReportPanel, foeName, ReconList } from "./ui/ReportPanel.tsx";
import { Hub, type HubRow } from "./ui/Hub.tsx";
import { MiniMap } from "./ui/MiniMap.tsx";
import { RankUp } from "./ui/RankUp.tsx";
import { counterHint, winText } from "./ui/beastPreview.ts";
import { Gained, type Reward } from "./ui/Rewards.tsx";
import { SeasonNotice } from "./ui/SeasonNotice.tsx";
import { SearchIcon, SearchPanel, type Finding } from "./ui/SearchPanel.tsx";
import { SettingsPanel } from "./ui/SettingsPanel.tsx";
import { Speech } from "./ui/Speech.tsx";
import { BandCard, CartCard, MealQuestion, RegionCard } from "./ui/SpiralCards.tsx";
import { DeclareCard, LeaveButton, SiegeBanner, SiegePanel, holding, middleWarning } from "./ui/SiegeCards.tsx";
import { SHORE_HINT } from "./ui/shore.ts";
import { AlarmBanner, FlagInfo, LandActions, OtherInfo, activeAlarms, canPlant, flagStance, friendly } from "./ui/WarCards.tsx";
import { magnified } from "./show.ts";

interface Target { x: number; y: number; siteId: string | null; flagId?: string; outpostId?: string; otherId?: string; siegeId?: string; region?: Region; bossId?: string; /** Tướng vừa bấm vào ở trận Song Tướng Bùn. */ spot?: number; pass?: { gate: Faction; ring: Ring }; /** Trại của chính mình. */ home?: true }
/** Nơi đạo quân sắp đi tới. fleet: đi bằng thuyền. raid: đánh đạo quân này của người khác. */
interface Mission { title: string | null; /** Quân bay không làm được việc này. */ grounded?: boolean; /** Tới nơi thì dựng doanh trại. */ found?: boolean; fleet?: boolean; raid?: string; plunder?: string; siege?: { id: string; face: number }; boss?: { id: string; face: number }; attacking?: boolean; /** Các đạo đang ở ngoài cũng làm được việc này, chọn chung một chỗ với lập đạo mới. */ crew?: readonly string[]; /** Chỗ tới của đạo ở ngoài, khi không phải ô vừa bấm. */ at?: { x: number; y: number } }
type Panel = { kind: "building"; building: Building } | { kind: "dispatch"; target: Target; mission: Mission } | { kind: "quests" } | { kind: "reports" } | { kind: "alliance" } | { kind: "chat" } | { kind: "buildMenu" } | { kind: "leaders" } | { kind: "flames" } | { kind: "dock" } | { kind: "ranks" } | { kind: "nature" } | { kind: "bosses" } | { kind: "settings" } | { kind: "feedback" } | { kind: "coupon" } | { kind: "bag" } | { kind: "people" } | { kind: "trade" };

/** Dựng lại bản đồ quá chừng này lần trong một phút thì thôi, chờ người chơi bấm. */
const REBUILD = { tries: 4, within: 60_000 } as const;

/** Câu chat cuối nổi trên màn hình bao lâu. */
const CHAT_PEEK_MS = 5_000;
/** Thông báo hệ thống nổi lâu hơn, và không bị câu chat mới hơn đè mất. */
const NOTICE_PEEK_MS = 15_000;

export function GameScreen({ token, onSignedOut, onChoosing }: { token: string; onSignedOut: (reason: string | null) => void; /** Tài khoản này chưa chọn phe. */ onChoosing: () => void }) {
  const [client, setClient] = useState<GameClient | null>(null);
  useEffect(() => {
    const next = new GameClient(token);
    setClient(next);
    return () => next.close();
  }, [token]);
  return client && <Connected client={client} token={token} onSignedOut={onSignedOut} onChoosing={onChoosing} />;
}

function Connected({ client, token, onSignedOut, onChoosing }: { client: GameClient; token: string; onSignedOut: (reason: string | null) => void; onChoosing: () => void }) {
  const { status, farewell, player, camp } = useSyncExternalStore(client.subscribe, client.getSnapshot);
  useEffect(() => { if (status === "signed-out") onSignedOut(farewell); else if (status === "choosing") onChoosing(); }, [status, farewell, onSignedOut, onChoosing]);
  return (
    <>
      {!player || !camp
        ? <FirstLoading text={status === "offline" ? "Chưa nối được máy chủ. Đang thử lại…" : "Đang vào thế giới…"} />
        : <Playing client={client} player={player} onLeave={() => { void logout(token); onSignedOut(null); }} />}
      <Maintenance offline={status === "offline"} />
    </>
  );
}

function Playing({ client, player, onLeave }: { client: GameClient; player: PlayerInfo; onLeave: () => void }) {
  const { status, units, outposts, wharf, devices, reports, pace, camp: saved, ally, allies, flags, news, chat, myFeedback, chatUntil, feedbackUntil, groups, blocked, sieges, tributes, trade, market, ranks, rings, regionalsAt, openedAt, docks, nature, spiral, bosses, passes, seasonEndsAt, tide, recoverable, flames, adRef } = useSyncExternalStore(client.subscribe, client.getSnapshot);
  const now = useNow(client);
  const day = worldDay(now, openedAt, pace);
  // Tính lại mỗi giây và ngay khi máy chủ gửi trạng thái mới.
  const camp = useMemo(() => client.campNow()!, [client, saved, now]);
  const [view, setView] = useState<"map" | "camp">("camp");
  const [opened, setPanel] = useState<Panel | null>(null);
  /** Thanh đầu chỉ bày tài nguyên. Bấm mũi tên mới hiện dân, lính và mấy mục nhỏ, máy nhớ cho lần sau. */
  const [extras, setExtras] = useState(() => localStorage.getItem("trieu-rut.thanh-phu") === "mo");
  useEffect(() => localStorage.setItem("trieu-rut.thanh-phu", extras ? "mo" : "dong"), [extras]);
  /** Cửa sổ đang hiện, kể cả lúc đang chạy hoạt cảnh đóng. */
  const [panel, phase] = useLinger(opened);
  const [placing, setPlacing] = useState<Building | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  /** Trinh sát đang chờ người chơi bấm chỗ muốn dò trên bản đồ. */
  const [scouting, setScouting] = useState<string | null>(null);
  /** Bảng tìm: loại tài nguyên (null là bầy quái) và cấp đang chọn. null: bảng đang đóng. */
  const [finding, setFinding] = useState<Finding | null>(null);
  const [target, setTarget] = useState<Target | null>(null);
  /** Vừa kéo quân vào chỗ có thể thua, chờ người chơi quyết. Đạo quân vẫn đi tiếp như cũ tới khi đồng ý. */
  const [asking, setAsking] = useState<{ unit: OwnUnit; order: MarchOrder; text: string } | null>(null);
  const dragged = useRef<(unit: OwnUnit, drop: Drop, open: () => void) => void>(() => {});
  const tagged = useRef<(unit: OwnUnit, drop: Drop) => DragTag>(() => ({ title: "", note: "", tone: "move" }));
  const [notice, setNotice] = useState<string | null>(null);
  /** Lời từ chối lệnh gần nhất, để thông báo đó hiện màu đỏ. */
  const [refused, setRefused] = useState<string | null>(null);
  useEffect(() => {
    const timer = setInterval(() => setNotice("Chơi quá 180 phút một ngày sẽ ảnh hưởng xấu đến sức khỏe."), 30 * 60_000);
    return () => clearInterval(timer);
  }, []);
  const [mapError, setMapError] = useState(false);
  const feedbackKey = "trieu-rut.gop-y." + player.id;
  const [seenReply, setSeenReply] = useState(() => Number(localStorage.getItem(feedbackKey)) || 0);
  const latestReply = myFeedback.find((item) => item.reply)?.closedAt ?? 0;
  const unreadReply = latestReply > seenReply;
  const readReplies = useCallback((at: number) => {
    setSeenReply(at);
    localStorage.setItem(feedbackKey, String(at));
  }, [feedbackKey]);
  /** Chấm đỏ nhắc lấy mã khôi phục chỉ báo tới lần đầu mở Cài đặt, trong đó vẫn còn dòng cảnh báo. */
  const recoveryKey = "trieu-rut.nhac-ma." + player.id;
  const [seenRecovery, setSeenRecovery] = useState(() => localStorage.getItem(recoveryKey) !== null);
  const [seenReport, setSeenReport] = useState(reports[0]?.id);
  const [channel, setChannel] = useState<Channel>("the_gioi");
  const [hidden, setHidden] = useState<readonly string[]>([]);
  const { unread, markRead } = useRead(player.id, chat);
  const host = useRef<HTMLDivElement>(null);
  const map = useRef<MapView | null>(null);
  /** Cùng một bản đồ, giữ thêm ở đây để màn trại vẽ lại ngay khi bản đồ dựng xong. */
  const [stage, setStage] = useState<MapView | null>(null);
  const screen = useRef<HTMLDivElement>(null);
  // Dải tài nguyên cao thấp tùy bề ngang và lúc mở thêm dân lính: đo đáy của nó để cột nút bản đồ luôn đứng ngay dưới.
  const belowStock = useCallback((stock: HTMLDivElement | null) => {
    if (!stock) return;
    const watch = new ResizeObserver(() => screen.current?.style.setProperty("--duoi-kho", `${stock.offsetTop + stock.offsetHeight + 6}px`));
    watch.observe(stock);
    return () => watch.disconnect();
  }, []);
  const overlay = useRef<EffectOverlay | null>(null);
  /** Tăng lên một là dựng lại bản đồ từ đầu, sau khi mất card đồ họa. */
  const [life, setLife] = useState(0);
  const losses = useRef<number[]>([]);
  const spot = useRef<MapPlace | null>(null);
  /** Chỗ vừa chạm trên màn hình, để đồ nhận được bay lên từ đó. */
  const touched = useRef({ x: 0, y: 0, at: -Infinity });
  const events = useRef(new GameEvents());
  /** Lời đang nói. foe: lời của trùm. */
  const [speech, setSpeech] = useState<{ line: Line; foe?: boolean } | null>(null);
  const [reward, setReward] = useState<Reward | null>(null);
  /** Cỡ trại ngay trước lần lên bậc vừa rồi, để màn giới thiệu so trước sau. */
  const row = useRef(campRow(camp));
  const [rankUp, setRankUp] = useState<ReturnType<typeof levelRow> | null>(null);

  useEffect(() => {
    let timer = 0;
    let gone = false;
    /** Dựng lại bản đồ. Hỏng nhiều lần liền thì dừng, để người chơi tự bấm thử lại. */
    const rebuild = () => {
      spot.current = next.place;
      const now = performance.now();
      losses.current = [...losses.current.filter((at) => now - at < REBUILD.within), now];
      quality.lower();
      if (losses.current.length > REBUILD.tries) return setMapError(true);
      // Trang đang bị che thì chờ mở lại, vì lúc đó hệ điều hành chưa trả card đồ họa.
      const start = () => { if (!gone) setLife((n) => n + 1); };
      if (document.hidden) document.addEventListener("visibilitychange", start, { once: true });
      else timer = window.setTimeout(start, 250 * losses.current.length);
    };
    const next = new MapView(client, {
      onUnit: (id) => {
        setSelectedId(id);
        setTarget(null);
        const chief = client.getSnapshot().units.find((u) => u.id === id)?.army?.leaders?.chief;
        if (chief) setSpeech({ line: leaderLine(chief, "chon") });
      },
      onSite: (id) => {
        const site = client.sites.get(id);
        if (!site) return;
        setTarget({ x: site.x, y: site.y, siteId: id });
        if (site.kind === "beast") audio.play(roarOf(site));
      },
      onFlag: (id) => { const flag = client.getSnapshot().flags.get(id); if (flag) setTarget({ x: flag.x, y: flag.y, siteId: null, flagId: id }); },
      onOutpost: (id) => { const outpost = [...client.getSnapshot().outposts, client.getSnapshot().wharf].find((o) => o?.id === id); if (outpost) setTarget({ x: outpost.x, y: outpost.y, siteId: null, outpostId: id }); },
      onOther: (id) => {
        const other = client.others.get(id);
        if (!other) return;
        const [x, y] = [Math.floor(other.x), Math.floor(other.y)];
        // Quân phe khác đang đứng trên mỏ lớn thì mở khung mỏ: ở đó có cả thám thính lẫn đánh cướp.
        const mine = other.kind === "army" && !other.duel && !friendly(other.tag, ally) && other.vx === 0 && other.vy === 0
          ? [...client.sites.values()].find((s) => s.kind === "node" && s.mine && !s.mine.sea && s.x === x && s.y === y) : undefined;
        setTarget(mine ? { x, y, siteId: mine.id } : { x, y, siteId: null, otherId: id });
      },
      onPass: (gate, ring) => { const pass = client.getSnapshot().passes.find((p) => p.gate === gate && p.ring === ring); if (pass) setTarget({ x: pass.x, y: pass.y, siteId: null, pass: { gate, ring } }); },
      onBoss: (id, spot) => {
        const boss = client.getSnapshot().bosses.list.find((b) => b.id === id);
        if (boss) setTarget({ ...tileOf(boss.spots[spot]!), siteId: null, bossId: id, ...(boss.spots.length > 1 && { spot }) });
      },
      onCamp: () => { const { camp: home } = client.getSnapshot().player!; setTarget({ x: home.x, y: home.y, siteId: null, home: true }); },
      onGround: (x, y) => setTarget((open) => (open ? null : { x, y, siteId: null })),
      onRegion: (x, y) => setTarget((open) => (open ? null : { x, y, siteId: null, region: regionAt(x, y) })),
      onOrder: (chief) => setSpeech({ line: leaderLine(chief, "ra_lenh") }),
      onDrag: (unit, drop, open) => dragged.current(unit, drop, open),
      onDragTag: (unit, drop) => tagged.current(unit, drop),
      onMove: () => {},
      onLost: rebuild,
    });
    map.current = next;
    setStage(next);
    next.mount(host.current!, spot.current).then(() => { if (!gone) setMapError(false); }, (error) => { console.error(error); if (!gone) rebuild(); });
    return () => { gone = true; clearTimeout(timer); map.current = null; next.destroy(); };
  }, [client, life]);
  useEffect(() => watchDevice(() => sweep(true)), []);
  useEffect(() => {
    const next = new EffectOverlay(screen.current!);
    overlay.current = next;
    // Bấm nút chính thì tàn sáng bắn ra từ đầu ngón tay.
    const press = (e: PointerEvent) => {
      touched.current = { x: e.clientX, y: e.clientY, at: performance.now() };
      if (e.target instanceof Element && e.target.closest("button.primary:not(:disabled)")) next.burst(e.clientX, e.clientY, 12, 30);
    };
    addEventListener("pointerdown", press, { passive: true });
    return () => { removeEventListener("pointerdown", press); overlay.current = null; next.destroy(); };
  }, []);
  useEffect(() => map.current?.setActive(view === "map"), [view, stage]);
  const bossing = view === "map" && units.some(({ army, march }) => army?.task.kind === "boss" && !march);
  const fighting = view === "map" && units.some(({ army }) => (army?.task.kind === "fight" || army?.task.kind === "duel") && army.task.battle && army.task.until !== null && army.task.until > now);
  const sky = skyNow(nature, player, now);
  const raining = isRain(sky);
  useEffect(() => stage?.setStorm(sky), [sky, stage]);
  useEffect(() => {
    audio.scene([bossing ? "nhac_trum" : fighting ? "nhac_tran" : view === "map" ? "nhac_ban_do" : "nhac_trai", raining ? "mt_mua" : view === "map" ? "mt_bien" : "mt_rung"]);
  }, [view, bossing, fighting, raining]);
  useEffect(() => () => audio.scene([]), []);
  const panelKind = opened?.kind;
  const hadPanel = useRef(false);
  useEffect(() => {
    if (panelKind || hadPanel.current) audio.play(panelKind ? "mo" : "dong");
    hadPanel.current = panelKind !== undefined;
  }, [panelKind]);
  const seenView = useRef(view);
  useEffect(() => {
    if (view !== seenView.current) audio.play("chuyen_canh");
    seenView.current = view;
  }, [view]);
  /** Đổi từ chỗ này sang chỗ khác cũng kêu, chọn lại đúng chỗ đang mở thì thôi. */
  const touchedSpot = target && `${target.x},${target.y}`;
  useEffect(() => { if (touchedSpot) audio.play("cham_dat"); }, [touchedSpot]);
  /** Ở trại thì phát ngay trên ngôi nhà, ở bản đồ thì phát trên trại của mình. Đang mở cửa sổ khác che nhà thì chỉ có tiếng. */
  const showEffect = (name: Effect, building: Building, big = false) => {
    if (view === "map") return map.current?.playAtCamp(name);
    if (!opened && name === "nang_cap" && !mapError) return map.current?.cheerCamp(building, big);
    const spot = document.querySelector(opened ? ".sheet-icon" : `[data-building="${building}"]`)?.getBoundingClientRect();
    if (!spot || (opened && !(opened.kind === "building" && opened.building === building))) return;
    const [x, y] = [spot.x + spot.width / 2, spot.y + spot.height / 2];
    // Các hiệu ứng này là vòng lửa vẽ dưới chân nhà, đặt lên biểu tượng ở đầu cửa sổ thì vòng rơi đè lên chữ. Ở đó chỉ bắn tàn sáng.
    if (opened) return overlay.current?.burst(x, y, 30, 55);
    const size = Math.max(170, spot.width * 2.2);
    overlay.current?.play(name, x, y - size * GROUND_AT, { size });
  };
  /** Mừng thắng trận, lên bậc: pháo tàn lửa giữa màn hình. */
  const celebrate = (rounds: number, battle = false) => {
    const size = Math.min(560, Math.max(innerWidth, innerHeight) * 0.7) * (battle ? 0.5 : 1);
    // Thắng trận thì chờ số sát thương tắt rồi mới bắn, và bắn hai bên để không che quân.
    const wait = battle ? 1_100 : 0;
    const across = battle ? [0.2, 0.8, 0.5] : [0.5, 0.26, 0.74];
    for (let i = 0; i < rounds; i++) overlay.current?.play("mung", innerWidth * across[i % 3]!, innerHeight * (battle ? 0.26 : i ? 0.36 : 0.42), { size: i ? size * 0.7 : size, delay: wait + i * 420 });
    if (!battle) overlay.current?.burst(innerWidth / 2, innerHeight * 0.4, 46, 150);
  };
  /** Đồ vừa nhận bay từ chỗ vừa chạm về đúng ô trên thanh tài nguyên, tới nơi thì số mới bật lên. */
  const collect = (bag: Partial<Bag>, minutes: number) => {
    const show = () => setReward((last) => ({ id: (last?.id ?? 0) + 1, bag, minutes }));
    const { x, y, at } = touched.current;
    const from = performance.now() - at < 2_500 ? { x, y } : { x: innerWidth / 2, y: innerHeight * 0.55 };
    const goods = [...RESOURCES.filter((r) => bag[r]).map((r) => [r, r] as const), ...(minutes > 0 ? [["phut", "toc_do"] as const] : [])];
    const spots = goods.flatMap(([slot, icon]) => {
      const box = document.querySelector(`.resources [data-slot="${slot}"] .icon`)?.getBoundingClientRect();
      return box?.width ? [{ icon, x: box.x + box.width / 2, y: box.y + box.height / 2 }] : [];
    });
    if (!overlay.current || !spots.length) return show();
    overlay.current.burst(from.x, from.y, 26, 70);
    let shown = false;
    for (const { icon, ...to } of spots) {
      overlay.current.fly(`/bieu_tuong/${icon}.webp`, from, to, Math.max(3, Math.round(9 / spots.length)), () => {
        if (!shown) show();
        shown = true;
      });
    }
  };
  useEffect(() => {
    for (const event of events.current.next({ camp, reports, now: client.now(), live: status === "online" && !document.hidden })) {
      switch (event.kind) {
        case "buildStarted": audio.play("xay_dung"); break;
        case "trainStarted": audio.play("luyen_quan"); break;
        case "trained": audio.play("quan_xong"); break;
        case "leveled": audio.play("nang_cap"); showEffect("nang_cap", event.building, event.building === "nha_chinh" || event.level % 5 === 0); break;
        case "studied": audio.play("nang_cap"); showEffect("nang_cap", "hoc_vien", true); break;
        case "marked": audio.play("nang_cap"); showEffect("nang_cap", "nha_chinh", true); celebrate(3); setNotice(`Trại đã lên Bậc Trại ${event.marks}.`); // Bắn pháo xong mới mở bảng, không thì pháo che chữ.
          { const before = row.current; setTimeout(() => setRankUp(before), 2_300); }
          break;
        case "forged": audio.play("nang_cap"); showEffect("nang_cap", "dai_tuong"); break;
        case "healed": audio.play("hoi_phuc"); showEffect("hoi_phuc", "benh_xa"); break;
        case "received":
          audio.play("nhan_do");
          collect(event.bag, event.minutes);
      }
    }
    row.current = campRow(camp);
    // Chỉ chạy khi trạng thái đổi. Đổi màn hình hay mở cửa sổ không phải là sự kiện mới.
  }, [camp, reports, status, client]);
  useEffect(() => {
    if (!reward) return;
    const timer = setTimeout(() => setReward(null), 1_800);
    return () => clearTimeout(timer);
  }, [reward]);
  useEffect(() => map.current?.select(selectedId), [selectedId, stage]);
  useEffect(() => {
    const free = target && !target.siteId && !target.flagId && !target.outpostId && !target.otherId && !target.siegeId && !target.bossId && !target.pass && !target.region && client.tile(target.x, target.y) !== undefined;
    map.current?.showTarget(asking?.order ?? target, !asking && Boolean(free && ally && canPlant(target.x, target.y, flags.values(), ally, player)), !asking && Boolean(target?.home || target?.outpostId));
  }, [target, asking, ally, flags, client, player, stage]);
  // Đạo vướng vào trận khác thì câu hỏi không còn nghĩa.
  const askedUnit = asking && units.find((u) => u.id === asking.unit.id);
  useEffect(() => {
    if (askedUnit && !canDrag(askedUnit)) setAsking(null);
  }, [askedUnit]);
  // Bấm sang chỗ khác là thôi.
  useEffect(() => { if (target || view !== "map") setAsking(null); }, [target, view]);
  useEffect(() => {
    if (!notice) return;
    const timer = setTimeout(() => setNotice(null), 5_000);
    return () => clearTimeout(timer);
  }, [notice]);
  useEffect(() => {
    if (!speech) return;
    const timer = setTimeout(() => setSpeech(null), 4_500);
    return () => clearTimeout(timer);
  }, [speech]);
  /** Sóng lớn quét qua màn hình: khi biển rút hoặc dâng, và khi lũ ập tới trại. */
  const surge = () => { audio.play("trieu"); overlay.current?.play("trieu", innerWidth / 2, innerHeight / 2, { size: Math.min(900, Math.max(innerWidth, innerHeight)) }); };
  useEffect(() => {
    if (!tide || client.now() - tide.at > 10_000) return;
    surge();
    setNotice(tide.out ? `Biển đã rút khỏi ${RING[tide.ring].name}. Đất mới vừa lộ ra.` : `Nước đã dâng lại, phủ kín ${RING[tide.ring].name}.`);
  }, [tide, client]);
  // Chuyện vừa xảy ra ngoài bản đồ thì báo ngay, không bắt mở nhật ký.
  const latest = reports[0];
  useEffect(() => {
    if (!latest || latest.id === seenReport || client.now() - latest.at > 10_000) return;
    if (latest.kind === "battle" || latest.kind === "duel") {
      audio.play(latest.won ? "thang" : "thua");
      if (latest.won) audio.play("ho_thang", 0.5);
      if (latest.won) celebrate(1, true);
      if (latest.chief) setSpeech({ line: leaderLine(latest.chief, latest.won ? "thang" : "thua") });
    } else if (latest.kind === "boss") {
      audio.play(latest.won ? "thang" : "thua");
      if (latest.won) audio.play("ho_thang", 0.5);
      if (latest.won) celebrate(3, true);
      setSpeech({ line: bossLine(latest.boss, latest.won ? "guc" : "thang"), foe: true });
    } else if (latest.kind === "gather") audio.play(latest.gems ? "ngoc" : latest.resource === "go" ? "chat_cay" : "nhan_do");
    else audio.play("bao");
    if (latest.kind === "battle") setNotice(`${latest.truce ? "Đã rút khỏi trận với" : latest.won ? "Thắng" : "Thua"} ${foeName(latest)} cấp ${latest.level}. ${woundText(latest)}`);
    else if (latest.kind === "gather") setNotice(`Đạo quân mang về ${num(latest.amount)} ${GOOD_NAME[latest.resource].toLowerCase()}${latest.gems ? ` và ${latest.gems} Ngọc Triều` : ""}.`);
    else if (latest.kind === "duel") setNotice(`${latest.truce ? "Đình chiến với" : latest.won ? "Thắng" : "Thua"} quân của ${latest.foe.name}. ${woundText(latest)}`);
    else if (latest.kind === "boss") setNotice(`${bossHeadline(latest)}.${latest.reward ? " Thưởng đã về trại." : ""}`);
    else if (latest.kind === "strike" || latest.kind === "aftermath") {
      setNotice(`${natureHeadline(latest)}. ${natureText(latest)}`);
      if (latest.kind === "strike" && latest.event.kind === "lu_tuyet_tan" && latest.level > 0) surge();
    } else if (latest.kind === "recon") setNotice(latest.armies.length ? `Thám thính xong: ${latest.armies.length} đội phe khác, ${num(latest.armies.reduce((n, a) => n + a.soldiers, 0))} lính.` : "Thám thính xong: mỏ không có quân phe khác.");
    else if (latest.kind === "note") setNotice(latest.text);
  }, [latest, seenReport, client]);
  /** Trùm lên tiếng khi vừa tới, khi quân mình vào trận và khi gần gục. */
  const seenBosses = useRef(bosses);
  useEffect(() => {
    for (const { boss, moment } of document.hidden ? [] : bossMoments(seenBosses.current, bosses, client.now())) {
      audio.play(`gam_${boss}`);
      map.current?.shake(moment === "danh" ? 8 : 12);
      if (moment === "danh") audio.play("ho_xung_tran", 1.2);
      setSpeech({ line: bossLine(boss, moment), foe: true });
    }
    seenBosses.current = bosses;
  }, [bosses, client]);
  const told = news[0];
  useEffect(() => { if (told && told.kind !== "alarm" && told.kind !== "burning") setNotice(newsText(told)); }, [told]);

  const attacked = sieges.some((s) => s.owner.id === player.id);
  useEffect(() => { if (attacked) audio.play("coi"); }, [attacked]);
  const heard = useRef(chat.at(-1)?.id);
  useEffect(() => {
    const said = chat.at(-1);
    if (said && said.id !== heard.current && said.from !== player.id && client.now() - said.at < 10_000) audio.play("tin_nhan");
    heard.current = said?.id;
  }, [chat, player.id, client]);
  const run = useCallback<Run>(async (order) => {
    // Có hàng ở bãi thì là tiếng nhận đồ, chỉ dọn bãi thì là tiếng chặt cây.
    const before = order.t === "tidy" ? client.campNow() : null;
    if (client.getSnapshot().status !== "online") setNotice("Đang mất kết nối. Lệnh này sẽ được gửi khi nối lại.");
    const error = await client.order(order);
    if (error) { audio.play("loi"); setRefused(error); setNotice(error); }
    else if (order.t === "allyHelp") setNotice("Đã giúp xong, việc của đồng minh nhanh thêm một chút.");
    else if (order.t === "march") {
      const army = client.getSnapshot().units.find((u) => u.id === order.unitId)?.army;
      audio.play(army ? "len_duong" : "tham_do");
      if (army?.leaders) setSpeech({ line: leaderLine(army.leaders.chief, "xuat_quan") });
    } else if (order.t === "dispatch") {
      audio.play("len_duong");
      if (order.leaders) setSpeech({ line: leaderLine(order.leaders.chief, "xuat_quan") });
    }
    else if (order.t === "tidy" && before) {
      audio.play(BUILDINGS.some((b) => yardReady(before, b) > 0) ? "nhan_do" : "chat_cay");
      // Thu được gì thì cho bay về thanh tài nguyên kèm con số, không có gì thì nói rõ là chỉ dọn.
      const bag: Partial<Bag> = {};
      for (const r of RESOURCES) if ((before.lore.yard?.[r] ?? 0) >= 1) bag[r] = Math.floor(before.lore.yard![r]!);
      if (Object.keys(bag).length) collect(bag, 0);
      else setNotice("Đã dọn bãi. Các bãi chưa dồn được gì để thu.");
    }
    return error === null;
  }, [client]);
  const closePanel = useCallback(() => setPanel(null), []);
  const sendHeld = (order: MarchOrder, held: OwnUnit) => {
    const out = client.getSnapshot().units.find((u) => u.id === held.id);
    void run(commandFor(order, out ?? held, out !== undefined));
  };
  const dropContext = (): DropContext => ({
    camp, faction: player.faction, now: client.now(), pace,
    tile: (x, y) => client.tile(x, y), site: (id) => client.sites.get(id), other: (id) => client.others.get(id),
    ownOutpost: (id) => outposts.some((o) => o.id === id),
    friend: (tag) => friendly(tag, ally),
  });
  tagged.current = (held, drop) => dragTag(client.getSnapshot().units.find((u) => u.id === held.id) ?? held, drop, dropContext());
  dragged.current = (held, drop, open) => {
    const out = client.getSnapshot().units.find((u) => u.id === held.id);
    const unit = out ?? held;
    if (!canDrag(unit)) { return setNotice(unit.army?.task.kind === "gather" ? "Đạo này đang thu thập. Gọi về trại rồi mới đi chỗ khác được." : "Đạo này đang đánh, chưa kéo đi được."); }
    setSelectedId(null);
    setTarget(null);
    setAsking(null);
    const plan = planDrop(unit, drop, dropContext());
    if (plan.kind === "send") sendHeld(plan.order, unit);
    else if (plan.kind === "home") { if (out && (out.army!.task.kind !== "return" || !out.march)) void run({ t: "recall", unitId: out.id }); }
    else if (plan.kind === "card") { open(); setNotice("Chỗ này cần chọn thêm. Đạo vẫn đi như cũ, bấm nút trên thẻ để điều quân."); }
    else {
      const danger = plan.order.raid ? middleWarning(camp, plan.order.x, plan.order.y, true, client.now()) : null;
      setAsking({ unit, order: plan.order, text: danger ? `${plan.text} ${danger}` : plan.text });
    }
  };
  const [more, setMore] = useState(false);

  const place = (building: Building) => { setPanel(null); setTarget(null); setView("camp"); setPlacing(building); };
  const showOnMap = (x: number, y: number, aside = 0) => { setPanel(null); setView("map"); map.current?.focus(x, y, aside); };
  // Bấm thẳng vào trại đang bị vây cũng đưa trại sang bên trái thẻ ở giữa.
  useEffect(() => {
    const siege = view === "map" && target?.otherId ? sieges.find((s) => `camp:${s.owner.id}` === target.otherId) : undefined;
    if (siege?.x !== undefined) map.current?.focus(siege.x, siege.y!, cardAside());
  }, [target?.otherId]);
  /** Lệch xuống dưới để thẻ cuộc vây không che mất trận đánh. */
  const lookAtSiege = ({ id, x, y }: SiegeView) => { if (x === undefined || y === undefined) return setNotice("Trại này còn mây che. Hãy cử trinh sát tới đó trước."); const aside = cardAside(); showOnMap(x, y + (aside ? 0 : 9), aside); setTarget({ x, y, siteId: null, siegeId: id }); };
  /** Lệch xuống dưới để thẻ trùm không che mất trận đánh. */
  const lookAtBoss = (boss: BossView, spot = boss.spots.length > 1 ? units.flatMap(({ army }) => (army?.task.kind === "boss" && army.task.boss === boss.id ? [army.task.face] : []))[0] ?? 0 : 0) => {
    const at = tileOf(boss.spots[spot]!); const aside = cardAside(); showOnMap(at.x, at.y + (!aside && innerWidth < 900 ? 5 : -2), aside);
    setTarget({ ...at, siteId: null, bossId: boss.id });
  };
  const lookAtPass = ({ x, y, gate, ring }: PassView) => { showOnMap(x, y, cardAside()); setTarget({ x, y, siteId: null, pass: { gate, ring } }); };
  // Phe vừa qua được thêm một vành thì báo cho người đang chơi.
  const shutRings = useRef<Ring[]>([]);
  useEffect(() => {
    const open = (ring: Ring) => passes.some((p) => p.ring === ring && p.passed);
    const fallen = shutRings.current.find(open);
    if (fallen) { setNotice(`Đường qua ${PASS_NAME[fallen]} vào ${RING[fallen].name} đã mở cho bạn.`); celebrate(3); }
    shutRings.current = passes.length ? RINGS.filter((ring) => !open(ring)) : [];
  }, [passes]);
  // Trùm đã đi thì thẻ của nó cũng đóng.
  const targetBoss = target?.bossId ? bosses.list.find((b) => b.id === target.bossId) : undefined;
  useEffect(() => { if (target?.bossId && !targetBoss) setTarget(null); }, [target, targetBoss]);
  // Cò và cua đổi chỗ trong lúc đang mở thẻ thì màn hình đi theo.
  const [bossX, bossY] = targetBoss?.spots.length === 1 ? targetBoss.spots[0]! : [null, null];
  useEffect(() => { if (view === "map" && targetBoss && bossX !== null && (Math.floor(bossX) !== target?.x || Math.floor(bossY) !== target.y)) lookAtBoss(targetBoss); }, [bossX, bossY]);
  const lookAt = (x: number, y: number) => {
    const siege = sieges.find((s) => s.x === x && s.y === y);
    if (siege) return lookAtSiege(siege);
    showOnMap(x, y, cardAside());
    const flag = [...flags.values()].find((f) => f.x === x && f.y === y);
    setTarget({ x, y, siteId: null, ...(flag && { flagId: flag.id }) });
  };
  const browse = useCallback(() => client.browse(), [client]);
  const plant = () => {
    const [near] = [...flags.values()].filter((f) => f.ally.id === ally?.id && f.state === "live").sort((a, b) => Math.hypot(a.x, a.y) - Math.hypot(b.x, b.y));
    showOnMap(near?.x ?? player.camp.x, near?.y ?? player.camp.y);
    setTarget(null);
    setNotice(near ? "Bấm vào chỗ đất trống gần cờ của mình để cắm cột mới. Vòng trắng là phần đất sẽ có thêm." : "Bấm vào chỗ đất trống gần trại rồi chọn Cắm cờ liên minh.");
  };
  const openChat = (to?: Channel) => { if (to) setChannel(to); setPanel({ kind: "chat" }); };
  /** Chỗ gần nhất mà quân đi bộ tới được qua phần đất đã khám phá. */
  const nearestSite = (ok: (s: Site) => boolean) => {
    const reach = walkableFrom(player.camp.x, player.camp.y + 2, (x, y) => { const tile = client.tile(x, y); return tile !== undefined && isPassable(tile); });
    const near = [...client.sites.values()].filter((s) => ok(s) && !s.busy).sort((a, b) => Math.hypot(a.x - player.camp.x, a.y - player.camp.y) - Math.hypot(b.x - player.camp.x, b.y - player.camp.y));
    return near.find((s) => reach.has(`${s.x},${s.y}`)) ?? near[0];
  };
  const goToSite = (ok: (s: Site) => boolean, otherwise: string) => {
    const site = nearestSite(ok);
    if (!site) return setNotice(otherwise);
    showOnMap(site.x, site.y, cardAside());
    setTarget({ x: site.x, y: site.y, siteId: site.id });
  };
  const gather = (good: Good) => {
    setPanel(null);
    const isIt = (s: Site) => s.kind === "node" && s.resource === good;
    // Vật liệu của đất khác thì mỏ nằm ngoài phần đang xem, nên đưa thẳng tới vùng gần nhất có nó.
    if (isMaterial(good) && !nearestSite(isIt)) {
      const away = (region: Region) => { const [x, y] = regionCenter(region); return Math.hypot(x - player.camp.x, y - player.camp.y); };
      const [region] = regionsWith(good).sort((a, b) => away(a) - away(b));
      if (region) openRegion(region);
      return setNotice(region ? `${GOOD_NAME[good]} có ở ${REGION[region].name}. Kéo bản đồ quanh đây để tìm mỏ.` : `${GOOD_NAME[good]} nằm ngoài Biển Sâu và trong các con lạch, phải có thuyền mới tới được.`);
    }
    goToSite(isIt, `Chưa thấy bãi ${GOOD_NAME[good].toLowerCase()} nào còn trống. Hãy cử trinh sát mở thêm mây.`);
  };

  useEffect(() => {
    client.onFound = (level, good, site) => {
      if (!site) return setNotice(`Chưa thấy ${good ? `bãi ${GOOD_NAME[good].toLowerCase()}` : "bầy"} cấp ${level} nào còn trống. Hãy cử trinh sát mở thêm mây.`);
      setFinding(null);
      showOnMap(site.x, site.y, cardAside());
      setTarget({ x: site.x, y: site.y, siteId: site.id });
    };
    return () => { client.onFound = () => {}; };
  }, [client]);
  /** Cấp bầy nên đánh tiếp. */
  const beastGoal = () => Math.min(camp.stats.bestBeast + 1, BEAST_LEVELS.length);
  const openFind = () => {
    setTarget(null);
    setFinding(finding === null ? { good: null, level: beastGoal() } : null);
  };

  const openRegion = (region: Region) => { const [x, y] = regionCenter(region); showOnMap(x, y, cardAside()); setTarget({ x, y, siteId: null, region }); };

  /** Đoàn đang thấy thì mở luôn thẻ của nó, chưa thấy thì chỉ đưa tới chỗ đó. */
  const showBand = ({ id, x, y, bandit }: BandView) => {
    showOnMap(x, y, cardAside());
    const site = bandit ? [...client.sites.values()].find((s) => s.kind === "beast" && s.bandit && Math.hypot(s.x - x, s.y - y) < 4) : undefined;
    setTarget(site ? { x: site.x, y: site.y, siteId: site.id } : client.others.has(id) ? { x, y, siteId: null, otherId: id } : null);
  };

  function goTo({ goal }: Quest) {
    setPanel(null);
    if (goal.kind === "building") {
      const fresh = !isStanding(camp, goal.building) && upgradeBlocked(camp, goal.building) === null && freeBuilders(camp) > 0 && canPay(camp, NEW_BUILDING.cost);
      return fresh ? place(goal.building) : setPanel({ kind: "building", building: goal.building });
    }
    if (goal.kind === "tier") return setPanel({ kind: "building", building: "hoc_vien" });
    if (goal.kind === "bothDevices") return;
    if (goal.kind === "leaders") return setPanel({ kind: "leaders" });
    if (goal.kind === "size") {
      const next = BUILDINGS.find((b) => camp.buildings[b].level === 1 && !atMaxSize(camp, b) && upgradeBlocked(camp, b) === null);
      if (!next) setNotice("Chưa nhà nào nới được. Nâng một nghề lên cấp 3 thì nhà liên quan nới được.");
      return setPanel({ kind: "building", building: next ?? "nha_chinh" });
    }
    if (goal.kind !== "stat") return setPanel({ kind: "building", building: "nha_chinh" });
    switch (goal.stat) {
      case "trained": case "trainedTier2": return setPanel({ kind: "building", building: "trai_bo" });
      case "tidied": return setPanel({ kind: "building", building: "ruong" });
      case "friends": return setPanel({ kind: "alliance" });
      case "healed": return setPanel({ kind: "building", building: "benh_xa" });
      case "wins": return goToSite((s) => s.kind === "beast" && s.level === 1, "Quanh đây hết bầy cấp 1. Hãy cử trinh sát mở thêm mây.");
      case "bestBeast": return goToSite((s) => s.kind === "beast" && s.level === goal.count, `Chưa thấy bầy cấp ${goal.count}. Hãy cử trinh sát mở thêm mây.`);
      case "scouted": {
        const scout = units.find((u) => u.kind === "scout" && !u.march);
        const shown = scout ?? units.find((u) => u.kind === "scout");
        if (!shown) return;
        const at = client.unitPosition(shown);
        setSelectedId(shown.id);
        showOnMap(at.x, at.y);
        if (!scout) return setNotice("Hai trinh sát đều đang bay. Bay xong thì bấm Dò tiếp ở dưới màn hình.");
        setTarget(null);
        setScouting(scout.id);
        return;
      }
      default: return goToSite((s) => s.kind === "node", "Chưa thấy bãi nào. Hãy cử trinh sát mở thêm mây.");
    }
  }

  // Đang chọn chỗ dò thì cú bấm kế tiếp trên bản đồ là đích của trinh sát, không mở khung nào.
  useEffect(() => {
    if (!scouting || !target) return;
    setScouting(null);
    setTarget(null);
    void run({ t: "march", unitId: scouting, x: target.x, y: target.y });
  }, [scouting, target]);
  /** Trinh sát rảnh gần chỗ này nhất. */
  const scoutFor = ({ x, y }: { x: number; y: number }) => units.filter((u) => u.kind === "scout" && !u.march).sort((a, b) => Math.hypot(a.x - x, a.y - y) - Math.hypot(b.x - x, b.y - y))[0];
  const { income, eaten } = ratesPerHour(camp);
  const hoursLeft = foodHoursLeft(camp);
  /** Lính sẽ phải về làm dân nếu hết thức ăn, trống khi dân vẫn đủ nuôi. */
  const leaving = hoursLeft <= PEOPLE.warnHours[1] ? listTroops(nextDemob(camp)) : "";
  const quest = currentQuest(camp);
  const asksMeal = isShort(camp) && camp.nature.meal === null;
  /** Vùng thiếu lương thì hái được ít thức ăn hơn. Người mới được miễn. */
  const cutAt = (x: number, y: number) => {
    const view = spiral.regions.find((r) => r.region === regionAt(x, y));
    return view && !exempt(camp, { strikeAt: now, week: 1 }, nature.exemptDays, pace) ? foodCut(view.luong) : 0;
  };
  const armies = units.filter((u) => u.army && !u.army.garrison && !u.army.ferry);
  const unitName = (unit: OwnUnit) => unit.army?.garrison ? "Đội giữ rào" : unit.army?.ferry ? `Thuyền chở ${units.filter((u) => u.army?.ferry).indexOf(unit) + 1}` : unit.army ? `${squadName(unit)} ${armies.indexOf(unit) + 1}` : `Trinh sát ${units.filter((u) => !u.army).indexOf(unit) + 1}`;
  /** Đội đang hiện thẻ ở đáy. Thẻ chỉ mở khi người chơi bấm vào đội, không tự bật khi kéo đi hay vào trận. */
  const shown = units.find((u) => u.id === selectedId);
  const power = campPower(camp, units.flatMap(({ army }) => (army ? [army.troops, army.wounded, ...(army.cargo ? [army.cargo.troops, army.cargo.wounded] : [])] : [])));
  const leading = units.flatMap(({ army }) => [army?.leaders, army?.cargo?.leaders]).flatMap((l): General[] => (l ? [l.chief, ...(l.deputy ? [l.deputy] : [])] : []));
  const lore = useMemo(() => ({
    faction: player.faction, opensAt: regionalsAt, seaOpensAt: rings.bien_vien,
    flags: [...flags.values()].filter((f) => f.ally.id === ally?.id && (f.state === "live" || f.state === "burning")).map((f) => regionAt(f.x, f.y)),
  }), [player.faction, regionalsAt, rings, flags, ally]);
  const dockNear = (x: number, y: number) => docks.toSorted((a, b) => Math.hypot(a.x - x, a.y - y) - Math.hypot(b.x - x, b.y - y))[0] ?? null;
  const site = target?.siteId ? client.sites.get(target.siteId) ?? null : null;
  const alarms = activeAlarms([...news, ...(ally?.news ?? [])], flags, now).filter((a) => !hidden.includes(a.id));
  // Câu chat mới chỉ nổi trên màn hình vài giây, xem lại thì mở mục Chat.
  const said = chat.at(-1);
  const lastLine = chat.findLast((l) => l.system && now - l.at < NOTICE_PEEK_MS) ?? (said && now - said.at < CHAT_PEEK_MS ? said : undefined);
  const besieged = sieges.find((s) => s.owner.id === player.id);
  const shield = safeUntil(camp.war);
  const mission = panel?.kind === "dispatch" ? panel.mission : null;
  const [toX, toY] = mission?.siege ? facePoint(sieges.flatMap(({ id, x, y }) => (id === mission.siege!.id && x !== undefined ? [{ x, y: y! }] : []))[0] ?? player.camp, mission.siege.face) : panel?.kind === "dispatch" ? [panel.target.x, panel.target.y] : [0, 0];

  const questReady = Boolean(quest && questDone(camp, quest)) || homesteadReady(camp) || CRAFTS.some((id) => dailyReady(camp, id, pace)) || eventsFor(camp, Date.now()).some(eventReady);
  /** Các mục ít bấm hơn, mở từ nút Thêm. */
  const others: { name: string; icon: Parameters<typeof Icon>[0]["name"]; dot?: boolean; open: () => void }[] = [
    { name: "Thùng đồ", icon: "kho_do", open: () => setPanel({ kind: "bag" }) },
    { name: "Nhật ký", icon: "kham_pha", dot: Boolean(latest && latest.id !== seenReport), open: () => { setSeenReport(latest?.id); setPanel({ kind: "reports" }); } },
    { name: "Chat", icon: "chat", dot: Object.keys(unread).length > 0, open: () => openChat() },
    { name: "Mùa", icon: natureHere(nature, player).events[0] ? natureIcon(natureHere(nature, player).events[0]) : "mua", open: () => setPanel({ kind: "nature" }) },
    { name: "Trùm", icon: "trum", dot: bosses.list.some((b) => !b.me.paid && b.me.minutes === 0 && b.me.trips === 0), open: () => setPanel({ kind: "bosses" }) },
    { name: "Bến", icon: "ben", open: () => setPanel({ kind: "dock" }) },
    { name: "Chợ", icon: "giao_thuong", dot: Boolean(tradeCalls(trade)), open: () => setPanel({ kind: "trade" }) },
    { name: "Bảng đua", icon: "bang_dua", open: () => setPanel({ kind: "ranks" }) },
    { name: "Mã quà", icon: "khoa", open: () => setPanel({ kind: "coupon" }) },
    { name: "Góp ý", icon: "hiep_dinh", dot: unreadReply, open: () => setPanel({ kind: "feedback" }) },
    { name: "Cài đặt", icon: "cai_dat", dot: !recoverable && !seenRecovery && marksOf(camp) >= 2, open: () => { if (marksOf(camp) >= 2) { setSeenRecovery(true); localStorage.setItem(recoveryKey, "1"); } setPanel({ kind: "settings" }); } },
  ];

  const waitingRows: HubRow[] = [
    ...camp.jobs.map((job): HubRow => {
      const house = job.kind === "build" ? job.building : job.kind === "train" || job.kind === "learn" ? job.barracks : job.kind === "heal" ? "benh_xa" : "hoc_vien";
      const title = job.kind === "build" ? `Đang xây ${BUILDING[job.building].name}` : job.kind === "train" ? `Đang luyện ${num(job.count)} ${BRANCH[job.branch].name}` : job.kind === "learn" ? isPromotion(job) ? `${num(job.count)} ${BRANCH[job.branch].name} đang lên bậc ${job.tier}` : `${num(job.count)} lính đang học ${BRANCH[job.branch].name}` : job.kind === "heal" ? `Đang chữa ${num(countTroops(job.troops))} lính` : job.kind === "research" ? `Đang nghiên cứu ${TECH[job.tech].name}` : "Đang học bậc lính mới";
      return { key: job.id, icon: "thoi_gian", title, note: job.startAt > now ? "Đang chờ tới lượt" : `Còn ${duration(Math.max(0, (job.endAt - now) / 1000))}`, open: () => setPanel(house === "ben" ? { kind: "dock" } : { kind: "building", building: house }) };
    }),
    ...units.filter(({ army, march }) => march || (army && "until" in army.task && army.task.until !== null)).map((unit): HubRow => ({
      key: unit.id, icon: "hanh_quan", title: unit.army ? unitName(unit) : "Trinh sát", note: doing(unit, now),
      open: () => { const at = client.unitPosition(unit); setSelectedId(unit.id); setTarget(null); showOnMap(at.x, at.y); },
    })),
  ];
  const boss = bosses.next[0];
  const storm = natureHere(nature, player).events.find((e) => e.strikeAt > now);
  // Trận đang đánh có hội mình trong đó thì nhắc trước, không thì chỉ ải ngoài cùng còn chặn đường phe mình.
  const gate = passes.find((p) => p.assault && p.assault.side !== "watch") ?? RINGS.flatMap((ring) => (passes.some((p) => p.ring === ring && p.passed) ? [] : passes.filter((p) => p.ring === ring)))[0];
  const soonRows: HubRow[] = [
    ...(gate ? [{ key: "ai", icon: "tan_cong" as const, title: gate.assault && gate.assault.side !== "watch" ? `Đang ${gate.assault.side === "attack" ? "công" : "thủ"} ${PASS_NAME[gate.ring]}` : rings[gate.ring] > now ? `${PASS_NAME[gate.ring]} mở sau` : `Công ${PASS_NAME[gate.ring]}`, note: gate.assault && gate.assault.side !== "watch" ? `Thành còn ${Math.ceil(gate.assault.left * 100)}%` : rings[gate.ring] > now ? duration((rings[gate.ring] - now) / 1000).split(" ").slice(0, 4).join(" ") : "cần cả hội", open: () => lookAtPass(gate) }] : []),
    ...(boss && boss.at > now && !bosses.list.length ? [{ key: "trum", icon: "trum" as const, title: `${bossName(boss.boss, boss.mini)} tới sau`, note: duration((boss.at - now) / 1000).split(" ").slice(0, 4).join(" "), open: () => setPanel({ kind: "bosses" }) }] : []),
    ...(storm && nature.on ? [{ key: "troi", icon: "mua" as const, title: "Thiên tai sau", note: duration((storm.strikeAt - now) / 1000).split(" ").slice(0, 4).join(" "), open: () => setPanel({ kind: "nature" }) }] : []),
    // Người mới dễ thấy game vắng: chỉ đường vào liên minh sau vài nhiệm vụ đầu.
    ...(!ally && camp.claimed.length >= 3 ? [{ key: "lien-minh", icon: "lien_minh" as const, title: "Chưa có liên minh.", note: "Vào một nhóm để được giúp", open: () => setPanel({ kind: "alliance" }) }] : []),
  ];

  return (
    <FactionContext value={player.faction}>
    <BoostContext value={client.allyBoost}>
    <GatherContext value={gather}>
    <LoreContext value={lore}>
    <div ref={screen} className={`game ${camp.claimed.length < 6 ? "tutorial" : ""}`}>
      <div ref={host} className="map" />
      {mapError && view === "map" && <div className="loading"><p>Máy này chưa vẽ được bản đồ.</p><button className="primary" onClick={() => { losses.current = []; setMapError(false); setLife((n) => n + 1); }}>Thử lại</button></div>}
      {view === "camp" && <CampScreen camp={camp} faction={player.faction} origin={player.origin} now={now} day={day} pace={pace} run={run} placing={placing} onPlaced={() => setPlacing(null)} onBuildMenu={() => setPanel({ kind: "buildMenu" })} onOpen={(building) => setPanel({ kind: "building", building })} stage={stage} flat={mapError} />}

      <Siren nature={nature} player={player} now={now} />

      <header className="top">
        <div className="top-row">
          <button className={`who ${player.faction}`} onClick={() => setPanel({ kind: "building", building: "nha_chinh" })} aria-label={`${player.name}, phe ${FACTION_NAME[player.faction]}, Bậc Trại ${marksOf(camp)}, lực chiến ${magnified(power)}`}>
            <span className="face"><img src={`/tuong/${player.leader}.webp`} alt="" /><b>{marksOf(camp)}</b></span>
            <span className="about"><strong>{player.name}</strong><span><Icon name="tan_cong" size={18} />{magnified(power)}</span></span>
          </button>
          <div className="kho-tren" ref={belowStock}>
            <ul className="resources">
              {RESOURCES.map((r) => {
                const rate = income[r] - (r === "luong" ? eaten : 0);
                return (
                  <li key={r} className="main" data-slot={r}>
                    <button className="res" onClick={() => setNotice(`${RESOURCE_NAME[r]}: trong kho ${num(camp.resources[r])}${(camp.lore.yard?.[r] ?? 0) >= 1 ? `, ở bãi chờ thu ${num(Math.floor(camp.lore.yard![r]!))}` : ""}. Mỗi giờ ${rate < 0 ? "hụt" : "thêm"} ${num(Math.abs(rate))}.`)} aria-label={`${RESOURCE_NAME[r]} ${num(camp.resources[r])}`}>
                      <Icon key={reward?.bag[r] ? reward.id : 0} name={r} size={32} /><b className={rate < 0 ? "minus" : ""}>{brief(camp.resources[r])}</b>
                    </button>
                    <Gained reward={reward} amount={reward?.bag[r]} />
                  </li>
                );
              })}
              <li className="main" data-slot="lua">
                <button className="res" onClick={() => (flames.bat ? setPanel({ kind: "flames" }) : setNotice(`${FLAME_NAME}: đang có ${num(camp.flames.held)}.`))} aria-label={`${FLAME_NAME} ${num(camp.flames.held)}`}>
                  <Icon name="lua_thieng" size={32} /><b>{brief(camp.flames.held)}</b>
                </button>
              </li>
              {flames.bat && <li><button className="res" onClick={() => setPanel({ kind: "flames" })} aria-label="Thưởng quảng cáo"><Icon name="kho_do" size={32} /><small>thưởng</small></button></li>}
              <li><button className="res fold" onClick={() => setExtras(!extras)} aria-expanded={extras} aria-label={extras ? "Thu gọn" : "Xem thêm dân và lính"}><i /></button></li>
            </ul>
            <p className="server-day"><Icon name="thoi_gian" size={16} /><span>Ngày máy chủ</span><strong>{num(day)}</strong></p>
            {extras && (
              <ul className="resources">
                <li className="long"><button className="res" onClick={() => setPanel({ kind: "people" })} aria-label={`Dân ${num(camp.people)}, lính ${num(soldiersTotal(camp))}. Bấm để xem và chỉnh`}><Icon name="dan" size={32} /><b>{brief(camp.people)}</b><Icon name="tan_cong" size={28} /><b>{brief(soldiersTotal(camp))}</b></button></li>
                <li data-slot="phut"><button className="res" onClick={() => setNotice(`Có ${num(camp.speedupMinutes)} phút rút ngắn, dùng khi dựng nhà, luyện lính hoặc chữa thương.`)} aria-label="Phút rút ngắn"><Icon key={reward?.minutes ? reward.id : 0} name="toc_do" size={32} /><b>{num(camp.speedupMinutes)}</b><small>phút</small></button><Gained reward={reward} amount={reward?.minutes} /></li>
                {(camp.gems > 0 || camp.war.gemGot > 0) && <li><button className="res" onClick={() => setNotice(`Có ${num(camp.gems)} Ngọc Triều, lấy ở mỏ lớn vùng giữa.`)} aria-label="Ngọc Triều"><Icon name="diem_trieu" size={32} /><b>{num(camp.gems)}</b></button></li>}
                {shield > now && <li className="long"><button className="res" onClick={() => setNotice("Chưa ai đánh được trại bạn. Tự đi đánh người khác thì mất bảo vệ.")} aria-label="Đang được bảo vệ"><Icon name="phong_thu" size={32} /><b>{duration((shield - now) / 1000).split(" ").slice(0, 2).join(" ")}</b></button></li>}
              </ul>
            )}
          </div>
        </div>
        {/* Thông báo chung một cụm để giữ khoảng trống trên bản đồ. */}
        <div className="map-updates">
          <div className="cards" aria-label="Thông báo trên bản đồ">
            {besieged && <SiegeBanner siege={besieged} now={now} onShow={() => lookAtSiege(besieged)} />}
            {sieges.filter((s) => s.mine === "by" && ((now >= s.opensAt && now < s.closesAt) || units.some((u) => u.army?.task.kind === "camp" && u.army.task.siege === s.id))).map((s) => <SiegeBanner key={s.id} siege={s} now={now} onShow={() => lookAtSiege(s)} />)}
            {ally && isOfficer(ally.rank) && sieges.filter((s) => s.mine === "by" && s.plea).map((s) => (
              <div key={s.id} className="alarm" role="status"><span>{s.owner.name} xin đầu hàng, đang chờ bạn trả lời.</span><button onClick={() => lookAtSiege(s)}>Trả lời</button></div>
            ))}
            <AlarmBanner alarms={alarms} now={now} onShow={lookAt} onHide={(id) => setHidden([...hidden, id])} />
            <BossBanner bosses={bosses} open={view === "map" ? target?.bossId : undefined} now={now} onShow={(b) => lookAtBoss(b)} />
            <NatureBanner nature={nature} rings={rings} camp={camp} player={player} now={now} pace={pace} run={run} onOpen={() => setPanel({ kind: "nature" })} />
            {asksMeal && <MealQuestion camp={camp} hours={fullMealHours(camp)} run={run} onDone={setNotice} />}
            {isThrifty(camp) && hoursLeft > PEOPLE.warnHours[0] && <div className="food-warning" role="status"><span>Trại đang ăn dè: quân yếu hơn, xây và luyện chậm hơn.</span><button onClick={() => void run({ t: "meal", meal: "no" })}>Ăn no lại</button></div>}
            {!asksMeal && hoursLeft <= PEOPLE.warnHours[0] && (
              <div className={`food-warning ${hoursLeft <= PEOPLE.warnHours[1] ? "urgent" : ""}`} role="alert">
                <span>{hoursLeft <= 0 ? "Hết thức ăn. Toàn quân đánh yếu đi 10%." : `Thức ăn chỉ còn đủ ${duration(hoursLeft * 3600)}.`}{leaving && ` Hết sạch thì cứ ${duration((PEOPLE.demobHours * 3600) / pace)} lại có lính về làm dân, lần tới là ${leaving}.`}</span>
                <button onClick={() => gather("luong")}>Đi hái lượm</button>
                {!isThrifty(camp) && <button onClick={() => void run({ t: "meal", meal: "de" })}>Ăn dè</button>}
                <button onClick={() => setPanel({ kind: "building", building: "nha_chinh" })}>Cho lính về làm dân</button>
              </div>
            )}
          </div>
          <Hub
            quest={quest && <QuestChip camp={camp} quest={quest} onOpen={() => setPanel({ kind: "quests" })} onGo={() => goTo(quest)} onClaim={() => run({ t: "claim", quest: quest.id })} />}
            waiting={target ? [] : waitingRows} soon={target ? [] : soonRows}
          />
        </div>
      </header>

      {units.length > 0 && <ArmyDock
        units={units} faction={player.faction} now={now} selectedId={selectedId} nameOf={unitName} about={(unit) => doing(unit, now)}
        inDanger={(unit) => deathWarning(unit, camp, now, pace) !== null}
        onPick={(unit) => {
          const { x, y } = client.unitPosition(unit);
          setSelectedId(unit.id);
          setTarget(null);
          setPanel(null);
          setView("map");
          map.current?.reveal(x, y);
        }}
      />}
      {view === "map" && (
        <MiniMap client={client} map={stage} player={player} units={units} flags={flags}>
          <button aria-label="Về trại" title="Về trại" onClick={() => { setTarget(null); map.current?.focus(player.camp.x, player.camp.y); }}><Icon name="trai" size={28} /></button>
          <button aria-expanded={finding !== null} onClick={openFind} aria-label="Tìm trên bản đồ" title="Tìm trên bản đồ"><SearchIcon /></button>
          <button aria-label="Phóng to" title="Phóng to" onClick={() => map.current?.zoom(1.3)}>+</button>
          <button aria-label="Thu nhỏ" title="Thu nhỏ" onClick={() => map.current?.zoom(1 / 1.3)}>−</button>
        </MiniMap>
      )}

      <small className="version">v{__VERSION__}</small>
      {status !== "online" && <div className="lost-link" role="status">Mất kết nối, đang nối lại</div>}

      {speech && <Speech map={stage} {...speech} />}

      {notice && <Notice key={notice} text={notice} bad={notice === refused} />}

      <div className="bottom">
        {view === "map" && scouting && <div className="notice" role="status">Bấm vào chỗ trên bản đồ mà bạn muốn trinh sát dò. <button onClick={() => setScouting(null)}>Thôi</button></div>}
        {view === "map" && finding !== null && !target && !asking && (
          <SearchPanel finding={finding} beastLevel={beastGoal()} onChange={setFinding} onClose={() => setFinding(null)} onFind={() => client.find(finding.level, finding.good ?? undefined)} />
        )}
        {view === "map" && target?.region && (
          <RegionCard
            region={target.region} spiral={spiral} camp={camp} player={player} rings={rings} now={now} pace={pace} run={run} onClose={() => setTarget(null)}
            onScout={scoutFor(target) ? async () => { const scout = scoutFor(target)!; setTarget(null); await run({ t: "march", unitId: scout.id, x: target.x, y: target.y }); } : null}
          />
        )}
        {view === "map" && targetBoss && (
          <BossCard
            key={targetBoss.id} boss={targetBoss} spot={target?.spot ?? null} camp={camp} units={units} now={now} run={run} onClose={() => setTarget(null)} onFace={(i) => { if (targetBoss.spots.length > 1) lookAtBoss(targetBoss, i); }}
            nameOf={(u) => `Đạo ${armies.indexOf(u) + 1}`}
            onDispatch={(face) => { setPanel({ kind: "dispatch", target: target!, mission: { title: `Đánh ${bossName(targetBoss.boss, targetBoss.mini)}`, boss: { id: targetBoss.id, face }, at: tileOf(targetBoss.spots[0]!), crew: armies.filter((u) => canSend(u) && !isFleet(u.army!.troops) && !isAirborne(u.army!.troops)).map((u) => u.id) } }); }}
          />
        )}
        {view === "map" && target && !target.region && !target.bossId && (
          <TargetCard
            spiral={spiral} passes={passes} seasonEndsAt={seasonEndsAt} rings={rings} target={target} site={site} flag={target.flagId ? flags.get(target.flagId) ?? null : null} client={client} camp={camp} units={units} reports={reports} outposts={outposts} wharf={wharf} ally={ally} player={player} now={now} run={run} pace={pace} sieges={sieges} tributes={tributes}
            onClose={() => setTarget(null)}
            onDock={() => { setPanel({ kind: "dock" }); setTarget(null); }}
            onDispatch={(mission) => { setPanel({ kind: "dispatch", target, mission }); setTarget(null); }}
            onMarch={async (unitId) => { setTarget(null); await run({ t: "march", unitId, x: target.x, y: target.y }); }}
            onEnter={() => { setTarget(null); setView("camp"); }}
          />
        )}
        {view === "map" && asking && (
          <div className="target" role="alertdialog" aria-label="Xác nhận đi đánh">
            <header><h2>Có thể thua</h2><CloseButton onClick={() => setAsking(null)} /></header>
            <p className="outlook bad">{asking.text}</p>
            <p className="muted">{askedUnit ? "Đạo quân vẫn đi như cũ cho tới khi bạn đồng ý." : "Đạo đã về tới trại. Đồng ý thì xuất quân lại đúng lính và tướng đó."}</p>
            <button className="primary" onClick={() => { setAsking(null); sendHeld(asking.order, asking.unit); }}><Icon name="tan_cong" />Vẫn đánh</button>
            <button onClick={() => setAsking(null)}>Thôi</button>
          </div>
        )}
        {view === "map" && !target && !asking && finding === null && shown && (
          <nav className="units" aria-label="Đội đang chọn">
            <UnitCard
              key={shown.id} unit={shown} now={now} name={unitName(shown)}
              onScout={() => { setTarget(null); setScouting(shown.id); }}
              onFocus={() => { const { x, y } = client.unitPosition(shown); map.current?.reveal(x, y); }}
              onClose={() => setSelectedId(null)}
              run={run} camp={camp} pace={pace} outposts={outposts} home={player.camp} fleet={shown.army && !shown.army.ferry && !isFleet(shown.army.troops) && !isAirborne(shown.army.troops) ? boatFor(shown, units) : undefined}
            />
          </nav>
        )}
        {!target && lastLine && (
          <button className={lastLine.system ? "last-line system" : "last-line"} onClick={() => openChat(lastLine.channel)}>
            <small>{lastLine.system ? "Thông báo" : lastLine.channel === "the_gioi" ? "Thế giới" : lastLine.channel === "lien_minh" ? "Liên minh" : groups.find((g) => g.id === lastLine.channel)?.name}</small>
            <span><b>{speaker(lastLine)}:</b> {lastLine.text}</span>
          </button>
        )}
        {more && <button className="more-back" aria-label="Đóng" onClick={() => setMore(false)} />}
        {more && (
          <nav className="more" aria-label="Các mục khác" onClick={() => setMore(false)}>
            {others.map(({ name, icon, dot, open }) => <button key={name} onClick={open}><Icon name={icon} size={52} />{name}{dot && <i className="dot" />}</button>)}
          </nav>
        )}
        <nav className="menu" aria-label="Màn hình chính" onClick={() => setMore(false)}>
          <button className={view === "camp" ? "on" : ""} onClick={() => { setView("camp"); setTarget(null); }}><Icon name="trai" size={50} />Trại</button>
          <button className={view === "map" ? "on" : ""} onClick={() => { if (view === "map") { setTarget(null); map.current?.focus(player.camp.x, player.camp.y); } setView("map"); }}><Icon name="ban_do" size={50} />Bản đồ</button>
          <button onClick={() => setPanel({ kind: "quests" })}><Icon name="nhiem_vu" size={50} />Nhiệm vụ{questReady && <i className="dot" />}</button>
          <button onClick={() => setPanel({ kind: "leaders" })}><Icon name="tuong" size={50} />Tướng</button>
          <button onClick={() => setPanel({ kind: "alliance" })}><Icon name="lien_minh" size={50} />Liên minh{ally && (ally.requests.length > 0 || (toHelp(ally, now) > 0 && helpsLeft(camp, pace) > 0)) && <i className="dot" />}</button>
          <button aria-expanded={more} onClick={(e) => { e.stopPropagation(); setMore(!more); }}><Icon name="kho_do" size={50} />Thêm{others.some((o) => o.dot) && <i className="dot" />}</button>
        </nav>
      </div>

      <SheetPhaseContext value={phase}>
      {panel?.kind === "building" && (
        <BuildingPanel key={panel.building} building={panel.building} camp={camp} origin={player.origin} now={now} pace={pace} day={day} run={run} onOpen={(building) => setPanel({ kind: "building", building })} onPlace={place} onLeaders={() => setPanel({ kind: "leaders" })} onClose={closePanel} outposts={outposts.filter((o) => o.readyAt <= now).length} />
      )}
      {panel?.kind === "people" && <PeoplePanel camp={camp} run={run} onOpen={(building) => setPanel({ kind: "building", building })} onBuild={() => setPanel({ kind: "buildMenu" })} onClose={closePanel} />}
      {panel?.kind === "leaders" && <LeadersPanel camp={camp} busy={leading} now={now} pace={pace} run={run} onBuild={() => setPanel({ kind: "building", building: "dai_tuong" })} onClose={closePanel} />}
      {panel?.kind === "nature" && <NaturePanel nature={nature} spiral={spiral} onRegion={openRegion} onShow={showBand} rings={rings} camp={camp} player={player} now={now} pace={pace} run={run} onCured={() => audio.play("hoi_phuc")} onClose={closePanel} />}
      {panel?.kind === "bosses" && <BossPanel bosses={bosses} camp={camp} player={player} now={now} onShow={(b) => lookAtBoss(b)} onClose={closePanel} />}
      {panel?.kind === "dock" && <DockPanel camp={camp} units={units} faction={player.faction} now={now} pace={pace} run={run} onShow={() => { const dock = dockNear(player.camp.x, player.camp.y); if (!dock) return; showOnMap(dock.x, dock.y, cardAside()); setTarget({ ...dock, siteId: `${dock.x},${dock.y}` }); }} onClose={closePanel} />}
      {panel?.kind === "buildMenu" && <BuildMenu camp={camp} origin={player.origin} now={now} pace={pace} run={run} onOpen={(building) => setPanel({ kind: "building", building })} onPlace={place} onClose={closePanel} />}
      {panel?.kind === "dispatch" && (
        <DispatchPanel
          field={(panel.mission.crew ?? []).flatMap((id) => { const u = units.find((one) => one.id === id); return u?.army ? [{ id, name: unitName(u), army: u.army, note: doing(u, now) }] : []; })}
          onField={async (unitId) => {
            const { raid, plunder, siege, boss, found, at } = panel.mission;
            const ok = await run({ t: "march", unitId, ...(at ?? { x: panel.target.x, y: panel.target.y }), ...(raid && { raid }), ...(plunder && { plunder }), ...(siege && { siege }), ...(boss && { boss }), ...(found && { found }) });
            if (ok) closePanel();
            return ok;
          }}
          full={tooMany(units.filter((u) => u.army && !u.army.garrison && (!u.army.ferry || u.army.cargo)).length, campRow(camp).armies)}
          camp={camp} player={player} x={toX} y={toY} found={panel.mission.found ?? false} site={panel.target.siteId ? client.sites.get(panel.target.siteId) ?? null : null}
          foodCut={cutAt(toX, toY)} title={panel.mission.title} raid={panel.mission.raid ?? null} plunder={panel.mission.plunder ?? null} siege={panel.mission.siege ?? null} boss={panel.mission.boss ?? null}
          warning={panel.mission.boss ? null : middleWarning(camp, toX, toY, panel.mission.attacking ?? false, now)}
          tile={client.tile(toX, toY)} grounded={panel.mission.grounded ?? false} bases={[player.camp, ...outposts.filter((o) => o.readyAt <= now)]} fleet={panel.mission.fleet ?? false} dock={panel.mission.fleet ? dockNear(toX, toY) : null} busy={leading} now={now}
          pace={pace} run={run} onClose={closePanel} onTrain={() => setPanel(panel.mission.fleet ? { kind: "dock" } : { kind: "building", building: "trai_bo" })}
        />
      )}
      {panel?.kind === "flames" && <FlamePanel camp={camp} adRef={adRef} now={now} pace={pace} onClose={closePanel} />}
      {panel?.kind === "quests" && <QuestPanel camp={camp} pace={pace} run={run} onGo={goTo} onClose={closePanel} />}
      {panel?.kind === "reports" && <ReportPanel reports={reports} onShow={showOnMap} onClose={closePanel} />}
      {panel?.kind === "alliance" && (
        <AlliancePanel ally={ally} allies={allies} flags={flags} camp={camp} player={player} now={now} pace={pace} run={run} onBrowse={browse} onShow={lookAt} onPlant={plant} onChat={() => openChat("lien_minh")} onClose={closePanel} />
      )}
      {panel?.kind === "chat" && (
        <ChatPanel
          wait={Math.max(0, Math.ceil((chatUntil - client.now()) / 1000))} chat={chat} groups={groups} blocked={blocked} ally={ally} player={player} camp={camp} unread={unread} channel={channel} onChannel={setChannel} markRead={markRead}
          run={run} onShow={lookAt} onAlliance={() => setPanel({ kind: "alliance" })} onDone={setNotice} onClose={closePanel}
        />
      )}
      {panel?.kind === "settings" && <SettingsPanel client={client} name={player.name} rewards={camp.flames} recoverable={recoverable} devices={devices} onLeave={onLeave} onClose={closePanel} />}
      {panel?.kind === "bag" && <BagPanel camp={camp} run={run} onGather={gather} onLeaders={() => setPanel({ kind: "leaders" })} onClose={closePanel} />}
      {panel?.kind === "coupon" && <CouponPanel run={run} onDone={setNotice} onClose={closePanel} />}
      {panel?.kind === "feedback" && (
        <FeedbackPanel items={myFeedback} unread={unreadReply} onRead={readReplies} wait={Math.max(0, Math.ceil((feedbackUntil - client.now()) / 1000))}
          run={run} onDone={setNotice} onClose={closePanel} />
      )}
      {panel?.kind === "ranks" && <RankPanel ranks={ranks} now={now} onAsk={client.askRanks} onClose={closePanel} />}
      {panel?.kind === "trade" && (
        <TradePanel tributes={tributes} trade={trade} market={market} camp={camp} player={player} now={now} pace={pace} run={run} onVisit={client.visitMarket} onClose={closePanel} />
      )}
      </SheetPhaseContext>
      {rankUp && <RankUp camp={camp} before={rankUp} onClose={() => setRankUp(null)} />}
      <GiftNotice reports={reports} playerId={player.id} />
      <SeasonNotice playerId={player.id} faction={player.faction} leader={player.leader} world={client.world} />
    </div>
    </LoreContext>
    </GatherContext>
    </BoostContext>
    </FactionContext>
  );
}

/** Nằm ở lớp trên cùng, không thì bảng đang mở che mất và người chơi tưởng bấm không ăn. */
function Notice({ text, bad }: { text: string; bad: boolean }) {
  return <div className={`notice noi ${bad ? "hong" : ""}`} role="alert" popover="manual" ref={(box) => { if (box && !box.matches(":popover-open")) box.showPopover?.(); }}>{text}</div>;
}

function QuestChip({ camp, quest, onOpen, onGo, onClaim }: { camp: CampState; quest: Quest; onOpen: () => void; onGo: () => void; onClaim: () => void }) {
  const { have, need } = questProgress(camp, quest);
  const done = questDone(camp, quest);
  return (
    <div className={`quest-chip ${done ? "ready" : ""}`}>
      <Icon name={done ? "kho_do" : "nhiem_vu"} size={36} />
      <button className="quest-text" onClick={onOpen}><strong>{quest.title}</strong><span>{done ? "Đã xong, nhận thưởng nhé" : quest.why}</span></button>
      {done ? <button className="primary" onClick={onClaim}><Icon name="kho_do" />Nhận</button> : quest.goal.kind === "bothDevices" ? <span>{have}/{need}</span> : <button onClick={onGo}>Đi tới<small>{num(have)}/{num(need)}</small></button>}
    </div>
  );
}

function TargetCard({ spiral, passes, seasonEndsAt, rings, target, site, flag, client, camp, units, reports, outposts, ally, player, now, run, pace, sieges, tributes, wharf, onClose, onDock, onDispatch, onMarch, onEnter }: {
  spiral: SpiralView; passes: readonly PassView[]; seasonEndsAt: number; rings: Record<Ring, number>; target: Target; site: Site | null; flag: FlagView | null; client: GameClient; camp: CampState; units: readonly OwnUnit[]; reports: readonly Report[]; outposts: readonly Outpost[]; wharf: Wharf | null;
  ally: AllyState | null; player: PlayerInfo; now: number; run: Run; pace: number; sieges: readonly SiegeView[]; tributes: readonly TributeView[];
  onClose: () => void; onDock: () => void; onDispatch: (mission: Mission) => void; onMarch: (unitId: string) => void; onEnter: () => void;
}) {
  const hidden = client.tile(target.x, target.y) === undefined;
  const armies = units.filter((u) => u.army && !u.army.garrison && !u.army.ferry);
  const from = (u: OwnUnit) => { const p = client.unitPosition(u); return Math.hypot(p.x - target.x, p.y - target.y); };
  const scout = units.filter((u) => u.kind === "scout").sort((a, b) => Number(a.march !== null) - Number(b.march !== null) || from(a) - from(b))[0];
  const tile = client.tile(target.x, target.y);
  const water = tile === Tile.Water;
  const idle = armies.filter(canSend);
  const [boats, wings] = [idle.filter((u) => isFleet(u.army!.troops)), idle.filter((u) => isAirborne(u.army!.troops))];
  const waiting = idle.filter((u) => !boats.includes(u) && !wings.includes(u));
  // Dựng doanh trại thì đạo nào đang ở ngoài và rảnh tay cũng đi được, kể cả đang trên đường về.
  const founders = armies.filter((u) => canRest(u) && !isFleet(u.army!.troops) && !isAirborne(u.army!.troops) && countTroops(u.army!.troops) > 0);
  const ids = (list: readonly OwnUnit[]) => list.map((u) => u.id);
  /** Đạo ở ngoài đi được tới chỗ này. Bãi, mỏ, cờ và doanh trại địch thì quân bay không làm gì được. */
  const strikers = ids(water ? boats : waiting);
  /** Đạo đang mang hàng về chỉ quay sang đánh được, việc khác phải về cất trước. */
  const empty = (list: readonly OwnUnit[]) => list.filter((u) => !u.army!.load);
  const others = ids(empty([...(water ? boats : waiting), ...wings]));
  const walkers = ids(empty(water ? boats : waiting));
  const plain: Mission = { title: null, fleet: water };
  /** Đoàn thuyền chở quân đang đậu sát chỗ này, để cho quân đổ bộ. */
  const carriers = tile === undefined || !isPassable(tile) ? [] : [...boats, ...wings, ...units.filter((u) => u.army?.ferry)].filter((u) => u.army!.cargo && !u.march && from(u) <= NAVY.reach + 0.9);
  /** Đạo quân phe khác đang đứng ngay trên bãi hoặc mỏ này. */
  const squatters = site ? [...client.others.values()].filter((o) => o.kind === "army" && !friendly(o.tag, ally) && o.vx === 0 && o.vy === 0 && !o.halted && Math.floor(o.x) === site.x && Math.floor(o.y) === site.y) : [];
  const raids = squatters.map((o) => {
    const name = o.tag ? `[${o.tag}] ${o.name}` : o.name;
    if (!isWarLand(o.x, o.y)) return <p key={o.id} className="muted">Quân của {name} đang ở đây. Đây là vùng an toàn, không đánh cướp được.</p>;
    const afloat = o.look !== undefined && isShip(o.look);
    return (
      <Fragment key={o.id}>
        <p className="muted">Quân của {name} đang ở đây. Đánh thắng lúc họ đang khai thác thì lấy hết phần đã đào và vào chiếm chỗ, không thì lấy một nửa hàng.</p>
        <button className="primary" onClick={() => onDispatch({ title: `Đánh cướp quân của ${name}`, raid: o.id, attacking: true, fleet: afloat, crew: ids([...(afloat ? boats : waiting), ...wings]) })}><Icon name="tan_cong" />Chọn quân đi cướp</button>
      </Fragment>
    );
  });
  const ashore = carriers.map((u) => (
    <button key={u.id} className="primary" onClick={async () => { if (await run({ t: "land", unitId: u.id, x: target.x, y: target.y })) onClose(); }}>Đổ {num(cargoCount(u.army!))} lính xuống đây</button>
  ));

  /** Ô đất sát nước, ngoài vùng nhà: dựng được Bến Chở Quân. */
  const riverside = !wharf && !hidden && !site && tile !== undefined && isPassable(tile) && ringAt(target.x, target.y) !== null
    && [-2, -1, 0, 1, 2].some((dx) => [-2, -1, 0, 1, 2].some((dy) => client.tile(target.x + dx, target.y + dy) === Tile.Water));
  const nameOf = (u: OwnUnit) => u.army!.ferry ? "Thuyền chở quân" : `${squadName(u)} ${armies.indexOf(u) + 1}`;
  if (target.home) {
    return (
      <div className="target">
        <header><h2>Trại của bạn</h2><small>{target.x}, {target.y}</small><CloseButton onClick={onClose} /></header>
        <p>{REACH_NOTE}</p>
        <button className="primary" onClick={onEnter}>Vào trại</button>
      </div>
    );
  }
  if (target.pass) {
    const pass = passes.find((p) => p.gate === target.pass!.gate && p.ring === target.pass!.ring);
    if (!pass) return null;
    const { assault: fight, holder } = pass;
    const name = PASS_NAME[pass.ring];
    const wait = rings[pass.ring] - now;
    const before = passesBefore(pass.ring).find((r) => r !== pass.ring && !passes.some((p) => p.ring === r && p.passed));
    const shut = now >= seasonEndsAt ? "Mùa này đã kết thúc, không công ải được nữa." : wait > 0 ? `Ải mở cho cả năm phe sau ${duration(wait / 1000)}. Trong lúc chờ hãy luyện quân và gom hội.` : before ? `Phe bạn phải phá ${PASS_NAME[before]} trước.` : null;
    const order = (value: "start" | PassOrder) => run({ t: "pass", gate: pass.gate, ring: pass.ring, order: value });
    const joins = fight && fight.side !== "watch";
    return (
      <div className="target">
        <header><img src={`/hinh/co_${holder?.faction ?? player.faction}.webp`} alt="" /><h2>{name} · cụm {FACTION_NAME[pass.gate]}</h2><small>{pass.x}, {pass.y}</small><CloseButton onClick={onClose} /></header>
        <p>{holder ? <>Hội <b>[{holder.tag}] {holder.name}</b> đang giữ ải.</> : "Quân rêu đang giữ ải."} {pass.passed ? `Bạn đi qua được vào ${RING[pass.ring].name}.` : holder ? "Hội đang giữ chưa cho bạn qua." : `Chiếm được ải thì cả phe vào được ${RING[pass.ring].name}.`}</p>
        {fight ? <>
          <p>Hội <b>[{fight.by.tag}]</b> đang công. Máu thành còn <b>{Math.ceil(fight.left * 100)}%</b>. Hết giờ sau {duration(Math.max(0, fight.closesAt - now) / 1000)}.</p>
          <p className={fight.crew < fight.need ? "warn" : "muted"}>Đang có {fight.crew} người công, cần ít nhất {fight.need}.{fight.order ? ` Lệnh: ${PASS_ORDER_NAME[fight.order]}.` : ""}</p>
        </> : <p className="muted">Đánh hết máu thành là chiếm được ải. Cứ {PASS.volley} phút tên bắn và quái xông ra làm lính bị thương. Một mình không qua được.{pass.wall < 1 ? ` Thành còn ${Math.ceil(pass.wall * 100)}% máu.` : ""}{holder ? " Ải đã có hội giữ thì đánh chiếm lại lúc nào cũng được." : ""}</p>}
        {pass.garrison !== null && <p>Trong ải đang có <b>{pass.garrison}</b> đạo hội bạn đóng giữ. Quân đóng sẵn vẫn thủ ải khi bạn vắng mặt.</p>}
        {now < seasonEndsAt && <p className="muted">Mùa còn {duration((seasonEndsAt - now) / 1000).split(" ").slice(0, 4).join(" ")}.</p>}
        {pass.door && <fieldset className="door">
          <legend>Ai được qua cổng</legend>
          {[{ id: null, label: "Người cùng phe chưa vào hội", allowed: pass.door.loners }, ...pass.door.allies.map((a) => ({ id: a.id, label: `[${a.tag}] ${a.name} · ${FACTION_NAME[a.faction]}`, allowed: a.allowed }))].map((row) => (
            <label key={row.id ?? "le"}><input type="checkbox" checked={row.allowed} onChange={(e) => void run({ t: "passAllow", gate: pass.gate, ring: pass.ring, ally: row.id, allow: e.target.checked })} /> {row.label}</label>
          ))}
        </fieldset>}
        {fight?.side === "attack" && pass.leads && <div>{PASS_ORDERS.map((o) => <button key={o} className={fight.order === o ? "primary" : ""} onClick={() => order(o)}>{PASS_ORDER_NAME[o]}</button>)}</div>}
        {shut ? <p className="warn">{shut}</p>
          : !ally ? <p className="warn">Chỉ người trong hội mới công ải được.</p>
          : joins ? <button className="primary" onClick={() => onDispatch({ title: `${fight.side === "attack" ? "Công" : "Thủ"} ${name}`, grounded: true, crew: ids(waiting) })}><Icon name="tan_cong" />Chọn quân {fight.side === "attack" ? "công" : "thủ"} ải</button>
          : !fight && holder?.id === ally.id ? <button className="primary" onClick={() => onDispatch({ title: `Giữ ${name}`, grounded: true, crew: ids(waiting) })}><Icon name="phong_thu" />Chọn quân giữ ải</button>
          : !fight && (pass.leads ? <button className="primary" onClick={() => order("start")}><Icon name="tan_cong" />Phát lệnh công ải</button> : <p className="muted">Chờ Minh chủ hoặc Phó minh chủ phát lệnh công.</p>)}
      </div>
    );
  }
  if (target.outpostId) {
    if (wharf && target.outpostId === wharf.id) return <WharfCard wharf={wharf} camp={camp} units={units} now={now} run={run} onClose={onClose} />;
    const outpost = outposts.find((o) => o.id === target.outpostId);
    if (!outpost) return null;
    return <OutpostCard outpost={outpost} units={units} camp={camp} now={now} pace={pace} run={run} nameOf={nameOf} onDispatch={(coming) => onDispatch({ title: outpost.sea ? "Đưa thuyền tới trại nổi" : "Đưa quân tới doanh trại", fleet: outpost.sea === true, crew: coming })} onClose={onClose} />;
  }
  if (flag) {
    const { can, why } = flagStance(flag, ally, player);
    const manage = flag.ally.id === ally?.id && isOfficer(ally.rank);
    // Cột gốc chỉ tháo được khi là cột cuối. Cột còn trong mây thì máy chủ chặn.
    const rootHeld = flag.first && [...client.getSnapshot().flags.values()].some((f) => f.ally.id === flag.ally.id && f.id !== flag.id);
    return (
      <div className="target">
        <header><img src={`/hinh/co_${flag.ally.faction}.webp`} alt="" /><h2>{flag.first ? "Cột cờ gốc" : "Cột cờ liên minh"}</h2><small>{flag.x}, {flag.y}</small><CloseButton onClick={onClose} /></header>
        <FlagInfo flag={flag} now={now} why={why} onRemove={manage && !rootHeld && flag.state !== "burning" ? async () => { if (await run({ t: "flagRemove", flag: flag.id })) onClose(); } : undefined} />
        {manage && rootHeld && <p className="muted">Muốn tháo cột gốc thì tháo hết các cột khác trước.</p>}
        {water && <p className="muted">Cờ trên biển: chỉ thuyền giữ và hạ được. Đất biển quanh cờ tính như đất liên minh.</p>}
        {can && <button className="primary" onClick={() => onDispatch({ title: can === "guard" ? "Giữ cờ liên minh" : `Hạ cờ của ${flag.ally.name}`, grounded: true, fleet: water, attacking: can === "siege", crew: can === "siege" ? strikers : walkers })}><Icon name={can === "guard" ? "phong_thu" : "tan_cong"} />{can === "guard" ? "Chọn quân giữ cờ" : "Chọn quân hạ cờ"}</button>}
      </div>
    );
  }
  const siege = sieges.find((s) => s.id === target.siegeId || `camp:${s.owner.id}` === target.otherId);
  const battle = siege && (
    <SiegePanel
      siege={siege} me={player.id} ally={ally} camp={camp} now={now} run={run}
      onSend={(face) => onDispatch({ title: `${holding(siege) ? "Giữ" : "Đánh"} trại của ${siege.owner.name}`, siege: { id: siege.id, face }, attacking: siege.mine === "by", crew: ids(waiting) })}
    />
  );
  if (target.siegeId) {
    if (!siege) return null;
    return (
      <div className="target war">
        <header><h2>{siege.owner.id !== player.id ? `Trại của ${siege.owner.name}` : siege.stage === "occupied" ? "Trại của bạn đang bị chiếm" : "Trại của bạn đang bị vây"}</h2><CloseButton onClick={onClose} /></header>
        {battle}
        {siege.owner.id === player.id && <LeaveButton siege={siege} now={now} pace={pace} run={run} />}
      </div>
    );
  }
  const other: OtherEntity | undefined = target.otherId ? client.others.get(target.otherId) : undefined;
  if (other?.kind === "band") return <BandCard other={other} spiral={spiral} camp={camp} now={now} pace={pace} run={run} onClose={onClose} />;
  if (other?.kind === "cart") return <CartCard other={other} onClose={onClose} />;
  if (other?.kind === "wharf") {
    const enemy = other.faction !== player.faction && !friendly(other.tag, ally);
    return <OtherWharf other={other} enemy={enemy} onClose={onClose} onRaid={() => onDispatch({ title: `Phá bến của ${other.name}`, grounded: true, attacking: true, crew: ids(waiting) })} />;
  }
  if (other?.kind === "outpost") {
    const guarded = [...client.others.values()].some((o) => o.kind === "army" && o.vx === 0 && o.vy === 0 && Math.floor(o.x) === target.x && Math.floor(o.y) === target.y);
    return (
      <OtherOutpost ally={ally} other={other} player={player} guarded={guarded} now={now} onClose={onClose} attack={<>
        <button className="primary" onClick={() => onDispatch({ title: `Phá ${water ? "trại nổi" : "doanh trại"} của ${other.name}`, grounded: true, attacking: true, fleet: water, crew: strikers })}><Icon name="tan_cong" />{water ? "Chọn thuyền đi phá" : "Chọn quân đi phá"}</button>
      </>} />
    );
  }
  if (other) {
    const enemy = other.kind === "army" && !friendly(other.tag, ally) && isWarLand(other.x, other.y);
    const still = other.vx === 0 && other.vy === 0 && !other.halted;
    const afloat = other.look !== undefined && isShip(other.look);
    const aloft = other.look !== undefined && isFlyer(other.look);
    /** Quân bay đang ở trên mặt nước thì chỉ thuyền và quân bay với tới. */
    const sail = afloat || (aloft && water);
    const name = other.tag ? `[${other.tag}] ${other.name}` : other.name;
    return (
      <div className={`target ${siege ? "war" : ""}`}>
        <header><h2>{other.kind === "camp" ? "Trại" : other.kind === "ferry" ? "Thuyền chở quân" : afloat ? "Thuyền" : aloft ? "Quân bay" : "Quân"} của {name}</h2><CloseButton onClick={onClose} /></header>
        <OtherInfo other={other} ally={ally} camp={camp} player={player} run={run} />
        {battle ?? <DeclareCard tribute={tributes.find((t) => `camp:${t.payer.id}` === other.id || (t.payer.id === player.id && t.to.tag === other.tag)) ?? null} other={other} ally={ally} camp={camp} player={player} now={now} pace={pace} run={run} />}
        {other.kind === "camp" && !siege && !friendly(other.tag, ally) && isWarLand(other.x, other.y) && (other.camp?.safeUntil ?? 0) <= now && other.camp?.siege == null && <>
          <p className="muted">Cướp trại: thắng đội giữ trại thì lính khiêng về phần của cải nằm ngoài Hố Trữ, được bao nhiêu tùy sức chở. Đánh liên tiếp được. Đi cướp thì mất khiên và bảo vệ người mới.</p>
          <button className="primary" onClick={() => onDispatch({ title: `Cướp trại của ${name}`, plunder: other.id.slice("camp:".length), grounded: true, attacking: true, crew: ids(waiting) })}><Icon name="tan_cong" />Chọn quân đi cướp trại</button>
        </>}
        {other.marked && <p className="warn">Người này đang mang Dấu Bội Ước vì đã phá một hiệp định.</p>}
        {enemy && !still && <p className="warn">Đạo này đang đi. Chờ nó đứng lại thì mới đánh được.</p>}
        {enemy && still && <button className="primary" onClick={() => onDispatch({ title: `Đánh ${afloat ? "thuyền" : aloft ? "quân bay" : "quân"} của ${name}`, raid: other.id, attacking: true, fleet: sail, crew: ids([...(sail ? boats : waiting), ...wings]) })}><Icon name="tan_cong" />{sail ? "Chọn thuyền đi đánh" : "Chọn quân đi đánh"}</button>}
        {enemy && still && afloat && shoreWithin(client, target.x, target.y) && (
          <>
            <p className="muted">{SHORE_HINT.land}</p>
            <button onClick={() => onDispatch({ title: `Bắn xuống thuyền của ${name}`, raid: other.id, attacking: true, fleet: false, crew: ids(waiting.filter((u) => countTroops(shoreShooters(u.army!.troops)) > 0)) })}>Chọn quân ra bờ bắn xuống</button>
          </>
        )}
        {enemy && still && !sail && shoreNear(client, target.x, target.y) && (
          <>
            <button onClick={() => onDispatch({ title: `Ném vào quân của ${name}`, raid: other.id, attacking: true, fleet: true, crew: ids(boats.filter((u) => aloft || shoreReach(u.army!.troops) >= 0)) })}>Chọn thuyền ném từ dưới nước</button>
          </>
        )}
      </div>
    );
  }

  if (site?.kind === "beast") {
    const [herd, tier] = BEAST_LEVELS[site.level - 1]!;
    const count = site.alpha ? herd * ALPHA.troops : herd;
    const limit = huntLimit(campScale(camp), camp.stats.bestBeast);
    const locked = !site.alpha && !site.bandit && !site.busy && site.level > limit;
    const { like } = BEAST[site.beast];
    return (
      <div className="target">
        <header>{!site.bandit && <img src={`/hinh/${site.beast}.webp`} alt="" />}<h2>{foeName(site)} cấp {site.level}</h2><CloseButton onClick={onClose} /></header>
        {site.alpha && <p className="warn">Bầy đầu đàn: phải ở trong liên minh và có ít nhất {ALPHA.players} người cùng đánh thì mới hạ được. Thắng được mảnh tướng.</p>}
        {locked && <p className="warn">Bạn mới đánh được tới bầy cấp {limit}. Hạ một bầy cấp {limit} để mở cấp tiếp theo.</p>}
        {site.bandit && <p>Họ đói quá nên chặn đường cướp hàng. Đánh tan thì họ trở về làm dân.</p>}
        <p>{num(count)} {site.bandit ? "người" : "con"}, sức ngang lính bậc {tier}. Sợ {BRANCHES.filter((b) => BRANCH[b].beats.includes(like)).map((b) => BRANCH[b].name).join(", ")}.</p>
        <StatRow stats={beastStats(site.beast, tier)} />
        {!site.busy && <p className="muted">{beastOdds(camp, site, groundAt(tile, target.x, target.y), player.origin)}</p>}
        {!site.busy && <p className="muted">{counterHint(camp, site.beast, site.level, groundAt(tile, target.x, target.y))}</p>}
        {site.busy ? <p className="warn">Đang có người đánh.</p> : <button className="primary" disabled={locked} onClick={() => onDispatch({ ...plain, crew: ids([...waiting, ...wings]) })}><Icon name="tan_cong" />Chọn quân đi đánh</button>}
      </div>
    );
  }
  if (site?.kind === "ruin") {
    return (
      <div className="target">
        <header><h2>Phế tích trại của {site.name}</h2><small>{site.x}, {site.y}</small><CloseButton onClick={onClose} /></header>
        <p>Trại phe {FACTION_NAME[site.faction]}, bị {site.by} hủy ngày {new Date(site.at).toLocaleDateString("vi-VN")}.</p>
        <button onClick={() => onDispatch({ ...plain, crew: others })}>Chọn quân tới đóng ở đây</button>
      </div>
    );
  }
  if (site?.kind === "dock") {
    const own = site.faction === player.faction;
    return (
      <div className="target">
        <header><img src={`/hinh/thuyen_khoet_${site.faction}.webp`} alt="" /><h2>{site.name}</h2><small>{site.x}, {site.y}</small><CloseButton onClick={onClose} /></header>
        <p>Bến Thuyền chung của phe {FACTION_NAME[site.faction]}. {own ? `Bạn đang có ${num(SHIPS.reduce((n, s) => n + [1, 2, 3, 4, 5].reduce((m, t) => m + (camp.troops[`${s}:${t}`] ?? 0), 0), 0))} thủy thủ ở bến.` : "Chỉ người phe đó đóng thuyền ở đây được."}</p>
        {own && <button className="primary" onClick={onDock}>Đóng thuyền</button>}
        <button onClick={() => onDispatch({ title: null, crew: others })}>Chọn quân tới đóng ở đây</button>
      </div>
    );
  }
  if (site?.mine) {
    const { teams, slots, opensAt } = site.mine;
    const { name, trip, gems } = RING[ringAt(site.x, site.y) ?? "bien_vien"];
    const fish = site.mine.sea && site.resource === "luong";
    const rivals = teams - armies.filter((u) => u.army!.task.kind === "gather" && u.army!.task.site === site.id && u.army!.task.until !== null).length;
    const recon = reports.find((r) => r.kind === "recon" && r.x === site.x && r.y === site.y);
    return (
      <div className="target">
        <header><img src={`/hinh/${fish ? "bai_ca" : `mo_${site.resource}`}.webp`} alt="" /><h2>{fish ? "Bãi cá" : site.mine.sea ? "Bãi xương cá lớn" : `Mỏ lớn ${GOOD_NAME[site.resource].toLowerCase()}`} cấp {site.level}</h2><CloseButton onClick={onClose} /></header>
        <p>{name}. {isMaterial(site.resource) ? `Vật liệu luyện quân đặc biệt, một chuyến đầy được ${REGIONAL_TRAINING.perMine} món` : `Mỗi chuyến được nhiều hơn mỏ thường ${num(trip * 100 - 100)}%`}{gems > 0 && ` và ${gems} Ngọc Triều`}.{site.mine.sea && " Chỉ thuyền tới được."}{fish && " Thuyền Khoét đánh được nhiều cá hơn."}</p>
        {opensAt && opensAt > now ? <p className="warn">Mỏ đang mọc, còn {duration((opensAt - now) / 1000)} nữa thì lấy được.</p> : (
          <>
            <p>{leftIn(site)} Đang có {teams} / {slots} đội.</p>
            {rivals > 0 && (
              <>
                <p className="warn">Mỏ này đang có người khai thác.</p>
                {recon?.kind === "recon" && <><p className="muted">Trinh sát nhìn thấy cách đây {duration(Math.max(0, now - recon.at) / 1000)}:</p><ReconList report={recon} /></>}
                {scout && <button onClick={() => onMarch(scout.id)}><Icon name="do_tham" />Cử trinh sát vào thám thính</button>}
              </>
            )}
            {site.busy ? <p className="warn">Mỏ này đã đủ đội.</p> : <button className="primary" onClick={() => onDispatch({ ...plain, crew: walkers })}>{site.mine.sea ? <><Icon name="hanh_quan" />{fish ? "Chọn thuyền đi đánh cá" : "Chọn thuyền đi vớt xương"}</> : <><Icon name="hanh_quan" />Chọn quân đi lấy</>}</button>}
            {raids}
          </>
        )}
      </div>
    );
  }
  if (site) {
    const land = homeFaction(site.x, site.y);
    const effect = site.resource === HOME_LAND[land].strong ? " Vùng này mạnh về loại đó, được +30%." : site.resource === HOME_LAND[land].weak ? " Vùng này yếu loại đó, chỉ được 80%." : "";
    return (
      <div className="target">
        <header><img src={`/hinh/mo_${site.resource}.webp`} alt="" /><h2>{GOOD_NAME[site.resource]} cấp {site.level}</h2><CloseButton onClick={onClose} /></header>
        <p>{leftIn(site)}{isMaterial(site.resource) ? ` Vật liệu luyện quân đặc biệt, một chuyến đầy được ${REGIONAL_TRAINING.perMine} món.` : effect}</p>
        {site.busy ? <p className="warn">Đang có đạo quân thu thập ở đây.</p> : <button className="primary" onClick={() => onDispatch({ ...plain, crew: walkers })}><Icon name="hanh_quan" />Chọn quân đi lấy</button>}
        {raids}
      </div>
    );
  }
  return (
    <div className="target">
      <header><h2>{hidden ? "Vùng chưa khám phá" : water ? "Mặt nước" : tile === Tile.Bridge ? "Cầu qua lạch" : "Đất đã khám phá"}</h2><small>{target.x}, {target.y}</small><CloseButton onClick={onClose} /></header>
      {scout && <button className={hidden ? "primary" : ""} onClick={() => onMarch(scout.id)}><Icon name="do_tham" />Cử trinh sát</button>}
      {hidden ? <p className="muted">Đội quân chỉ đi được khi trinh sát đã mở mây.</p> : <button onClick={() => onDispatch({ ...plain, crew: others })}>{water ? "Chọn thuyền tới đây" : "Chọn quân tới đóng ở đây"}</button>}
      {ashore}
      {riverside && <BuildWharf x={target.x} y={target.y} camp={camp} run={run} onClose={onClose} />}
      {!hidden && tile !== Tile.Bridge && <FoundActions x={target.x} y={target.y} water={water} camp={camp} player={player} sites={client.sites.values()} onDispatch={() => onDispatch({ title: water ? "Dựng trại nổi" : "Dựng doanh trại", found: true, fleet: water, crew: ids(empty(water ? boats : founders)) })} />}
      {!hidden && tile !== Tile.Bridge && <LandActions x={target.x} y={target.y} client={client} ally={ally} player={player} camp={camp} run={run} onDone={onClose} />}
      {ally && <button onClick={async () => { if (await run({ t: "say", channel: "lien_minh", text: `Mọi người xem chỗ này (${target.x}, ${target.y})` })) onClose(); }}>Chỉ chỗ này cho liên minh</button>}
    </div>
  );
}

/** Nói trước thắng thua khi đem hết quân đang ở trại, bậc cao đi trước, chưa tính tướng. Cùng phép tính với máy chủ. */
function beastOdds(camp: CampState, site: Extract<Site, { kind: "beast" }>, ground: ReturnType<typeof groundAt>, origin: Origin): string {
  let room = campRow(camp).capacity;
  const crew: Troops = {};
  for (const key of Object.keys(camp.troops).sort((a, b) => parseTroop(b).tier - parseTroop(a).tier)) {
    const take = Math.min(room, camp.troops[key]!);
    if (take > 0) crew[key] = take;
    room -= take;
  }
  const count = countTroops(crew);
  if (!count) return `Trại đang không còn lính rảnh. ${winText(camp, site.level)}`;
  const result = fight({ troops: crew, hungry: isHungry(camp), ...campForce(camp) }, beastSide(site.beast, site.level, site.alpha), ground);
  if (result.won) return `Đem ${num(count)} lính ở trại: thắng, khoảng ${num(countTroops(result.fallen))} bị thương. ${winText(camp, site.level, { fallen: result.fallen, origin })}`;
  const late = !result.broke[0] && !result.broke[1];
  return `Đem ${num(count)} lính ở trại (chưa tính tướng): thua${late ? `, vì không hạ được bầy trong ${tuning().rules.maxBeats} nhịp` : ""}. ${winText(camp, site.level)}`;
}

/** Mỏ vật liệu đếm theo món mà mỗi trại nhặt một kiểu, nên chỉ nói còn mấy phần. */
const leftIn = ({ resource, points, max }: Extract<Site, { kind: "node" }>) =>
  isMaterial(resource) ? `Còn ${num((points / max) * 100)}%.` : `Còn ${num(points / goodPoints(resource))} / ${num(max / goodPoints(resource))}.`;
const tileOf = ([x, y]: readonly [number, number]) => ({ x: Math.floor(x), y: Math.floor(y) });
/** Đạo đang rảnh và còn người đánh được, sai đi việc khác được ngay. */
const canSend = ({ army }: OwnUnit) => (army!.task.kind === "hold" || army!.task.kind === "rest" || army!.task.kind === "return") && (countTroops(army!.troops) > 0 || (army!.leaders !== undefined && !countTroops(army!.wounded)));
const woundText = ({ won, end, fallen, solo }: { won: boolean; end?: BattleEnd; fallen: Troops; solo?: { loss: number } }) =>
  `${!won && end ? `${lossReason(end, Boolean(solo))} ` : ""}${solo ? `Tướng mất ${solo.loss}% máu.` : `${num(countTroops(fallen))} lính bị thương.`}`;
const tooMany = (count: number, limit: number) => (count >= limit ? <p className="warn">Đang có {count} trên {limit} đạo ở ngoài. Lên Bậc Trại để có thêm đạo.</p> : null);

/** Quanh đây có nước để thuyền tới gần không. Máy chủ kiểm tra lại đường đi. */
/** Có đất đi bộ được đủ gần chỗ này để quân trên bờ bắn tới. */
const shoreWithin = (client: GameClient, x: number, y: number) => {
  const far = NAVY.reach;
  for (let dy = -far; dy <= far; dy++) for (let dx = -far; dx <= far; dx++) {
    const tile = client.tile(x + dx, y + dy);
    if (Math.hypot(dx, dy) <= far && tile !== undefined && isPassable(tile) && tile !== Tile.Bridge) return true;
  }
  return false;
};
const shoreNear = (client: GameClient, x: number, y: number) => {
  const far = NAVY.farReach;
  for (let dy = -far; dy <= far; dy++) for (let dx = -far; dx <= far; dx++) if (Math.hypot(dx, dy) <= far && client.tile(x + dx, y + dy) === Tile.Water) return true;
  return false;
};

/** Tên gọi một đội theo quân chủng. */
const squadName = ({ army }: OwnUnit) => (isFleet(army!.troops) ? "Thuyền" : isAirborne(army!.troops) ? "Đội bay" : "Đạo");
/** Đoàn thuyền hoặc đội Bồ Nông đang đậu gần và còn đủ chỗ cho đạo quân này. */
function boatFor(unit: OwnUnit, units: readonly OwnUnit[]): OwnUnit | undefined {
  const army = unit.army!;
  if (unit.march || army.garrison || army.load || army.task.kind !== "hold") return undefined;
  const count = countTroops(army.troops) + countTroops(army.wounded);
  return units.find((u) => u.army && !u.march && u.army.task.kind === "hold" && !u.army.cargo && Math.hypot(u.x - unit.x, u.y - unit.y) <= NAVY.reach + 1
    && (u.army.ferry ? u.army.ferry.readyAt <= Date.now() : isAirborne(u.army.troops) && cargoRoom(u.army.troops, u.army.leaders) >= count));
}

function UnitCard({ unit, name, now, onFocus, onClose, run, camp, pace, outposts, home, fleet, onScout }: {
  unit: OwnUnit; name: string; now: number; onFocus: () => void; onClose: () => void; run: Run; camp: CampState; pace: number; outposts: readonly Outpost[]; home: { x: number; y: number }; fleet: OwnUnit | undefined; onScout: () => void;
}) {
  const { army, march } = unit;
  const working = army && "until" in army.task && army.task.until !== null;
  const fighting = working && (army.task.kind === "fight" || army.task.kind === "duel");
  // Trại nổi chỉ thuyền về được, doanh trại trên đất thì thuyền không tới được. Quân bay đậu đâu cũng được.
  const reachable = outposts.filter((o) => !army || isAirborne(army.troops) || (o.sea === true) === isFleet(army.troops));
  const near = [...(army?.ferry ? [] : reachable)].sort((a, b) => Math.hypot(a.x - unit.x, a.y - unit.y) - Math.hypot(b.x - unit.x, b.y - unit.y))[0];
  const shelter = near && army && canRest(unit) && army.task.kind !== "rest" ? near : undefined;
  const danger = deathWarning(unit, camp, now, pace);
  return (
    <div className="unit selected">
      <button className="unit-main" onClick={onFocus}><strong>{name}</strong><span>{doing(unit, now)}</span>{army?.ferry ? <HullBar unit={unit} now={now} /> : army && !army.garrison && <ArmyBars army={army} camp={camp} now={now} pace={pace} />}{danger && <span className="danger">{danger}</span>}</button>
      {shelter && <button className="primary" onClick={() => run({ t: "march", unitId: unit.id, x: shelter.x, y: shelter.y })}>Về doanh trại</button>}
      {fleet && <button className="primary" onClick={() => run({ t: "board", unitId: unit.id, fleet: fleet.id })}>{isAirborne(fleet.army!.troops) ? "Lên giỏ Bồ Nông" : "Lên thuyền chở"}</button>}
      {army?.task.kind === "fight" && army.task.until !== null && <>
        {army.task.until - now > 2_000 && <button onClick={() => run({ t: "hurry", unitId: unit.id })}>Nhanh x2</button>}
        <button onClick={() => run({ t: "skip", unitId: unit.id })}>Bỏ qua trận</button>
      </>}
      {army?.garrison ? null : army ? (army.task.kind !== "return" || !march) && (!fighting || army.task.kind === "fight") && <button onClick={() => run({ t: "recall", unitId: unit.id })}>{army.ferry || isFleet(army.troops) ? <><Icon name="hoi_quan" />Về bến</> : <><Icon name="hoi_quan" />{fighting ? "Rút quân" : "Về trại"}</>}</button>
        : march ? <button onClick={() => run({ t: "stop", unitId: unit.id })}>Dừng</button>
        : <><button className="primary" onClick={onScout}><Icon name="do_tham" />Dò tiếp</button><button onClick={() => run({ t: "march", unitId: unit.id, x: home.x, y: home.y + 2 })}><Icon name="hoi_quan" />Về trại</button></>}
      <CloseButton onClick={onClose} />
    </div>
  );
}

function doing({ army, march }: OwnUnit, now: number): string {
  const left = duration(Math.max(0, ((march?.arriveAt ?? now) - now) / 1000));
  const stop = army && march ? marchAt(march, now) : null;
  if (stop?.halted) return `Cạn sức, dừng nghỉ. Đi tiếp sau ${duration(Math.max(1, (stop.segmentEndsAt - now) / 1000))}`;
  if (!army) return march ? `Đang dò, còn ${left}` : "Đứng yên";
  const { task, load } = army;
  if (task.kind === "wreck") return march ? `Đi phá bến địch, còn ${left}` : "Đang phá bến địch";
  if (task.kind === "return") return `${load ? `Mang ${num(load.amount)} ${GOOD_NAME[load.resource].toLowerCase()}${load.spoils ? " cùng của cướp" : ""}${load.gems ? ` và ${load.gems} ngọc` : ""} về` : "Đang về"}, còn ${left}`;
  if (task.kind === "found") return `Đi dựng doanh trại, còn ${left}`;
  if (task.kind === "pass") return march ? `Đi tới ${PASS_NAME[task.ring]}, còn ${left}` : `Đang đóng ở ${PASS_NAME[task.ring]}`;
  if (task.kind === "rest") return march ? `Về doanh trại, còn ${left}` : (task.since ?? 0) > now ? `Đang dựng doanh trại, còn ${duration((task.since! - now) / 1000)}` : `Đang nghỉ trong doanh trại${countTroops(army.wounded) ? ", chữa thương" : ""}`;
  if (task.kind === "storm") return march ? `Đi phá doanh trại địch, còn ${left}` : "Đang phá doanh trại địch";
  const aboard = cargoCount(army) ? `, chở ${num(cargoCount(army))} lính` : "";
  if (task.kind === "hold") return (march ? `Đang đi, còn ${left}` : army.ferry || isFleet(army.troops) || isAirborne(army.troops) ? "Đang đậu" : "Đóng quân") + aboard;
  if (task.kind === "guard" || task.kind === "siege") {
    const [going, there] = task.kind === "guard" ? ["Đi giữ cờ", "Đang giữ cờ"] : ["Đi hạ cờ", "Đang ở chỗ cờ địch"];
    return march ? `${going}, còn ${left}` : there;
  }
  if (task.kind === "boss") return march ? `Đi đánh ${BOSS[task.code].name}, còn ${left}` : `Đang ở chỗ ${BOSS[task.code].name}`;
  if (task.kind === "camp") return march ? `Tới chỗ vây trại, còn ${left}` : "Đang ở chỗ vây trại";
  if (task.kind === "plunder") return march ? `Đi cướp trại, còn ${left}` : "Đang ở cổng trại địch";
  if (task.kind === "raid") return march ? `Đi đánh quân địch, còn ${left}` : "Đang vào trận";
  const battling = (battle: BattleView, since: number, until: number) => {
    const { counts } = battleAt(battle, since, until, now);
    if (isSolo(army)) return `Tướng đang đánh một mình, địch còn ${num(counts[1])}`;
    return `Đang đánh: ${num(counts[0])} lính, địch còn ${num(counts[1])}`;
  };
  if (task.kind === "duel") return battling(task.battle, task.since, task.until);
  if (task.until === null) return `${task.kind === "fight" ? task.bandit ? "Đi dẹp cướp" : "Đi đánh thú" : `Đi lấy ${GOOD_NAME[task.resource].toLowerCase()}`}, còn ${left}`;
  if (task.kind === "gather") return `Đang thu thập, còn ${duration((task.until - now) / 1000)}`;
  return task.battle ? battling(task.battle, task.since!, task.until) : "Đang đánh";
}
