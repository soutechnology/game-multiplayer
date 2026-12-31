import { useContext, useEffect, useState, type CSSProperties, type ReactNode } from "react";
import { createPortal } from "react-dom";
import {
  ALLIANCE, ALLY_RANKS, FACTION_NAME, GOODS, GOOD_NAME, ALLY_LINE, ALLY_LINES, ALLY_MAX_LEVEL, BRANCH, EMBLEM_COUNT, FLAG, HELP, PROFILE, RANK_LEVEL, RANK_NAME, RANK_USE, RESOURCES, RESOURCE_NAME, MERIT, OATH, OATHS, OATH_MAX, gameDay, oathBlocked, oathCap, oathPrice,
  allyPrice, allyLevel, canKick, canPay, canPromote, canRecruit, cssColor, helpsLeft, toHelp, isOfficer, isWarLand, labelProblem, marksOf, maxFlags,
  type AllyBrief, type AllyListing, type AllyMember, type AllyNews, type AllyRank, type AllyState, type Bag, type Goods, type CampState, type FlagView, type PlayerInfo,
} from "@game/shared";
import { CloseButton, Cost, Icon, Progress, SheetPhaseContext, Slider, duration, num, type Run } from "./common.tsx";
import { StageWindow } from "./StageWindow.tsx";
import { SkillHead, SkillStage } from "./SkillStage.tsx";
import { Emblem, EmblemPicker } from "./Emblem.tsx";
import { magnified } from "../show.ts";
import "./allyHall.css";

export const AllyTag = ({ ally }: { ally: Pick<AllyBrief, "tag" | "color"> }) => <b className="ally-tag" style={{ background: cssColor(ally.color) }}>{ally.tag}</b>;

const time = new Intl.DateTimeFormat("vi-VN", { hour: "2-digit", minute: "2-digit", day: "2-digit", month: "2-digit" });
export const listBag = (bag: Goods) => GOODS.filter((r) => bag[r]).map((r) => `${num(bag[r]!)} ${GOOD_NAME[r].toLowerCase()}`).join(", ");

export function newsText(n: AllyNews): string {
  switch (n.kind) {
    case "alarm": {
      const force = `${n.about ? "chừng " : ""}${num(n.soldiers)} lính${n.troops ? ` (${n.troops.map((b) => BRANCH[b].name).join(", ")})` : ""}`;
      if (n.target === "trai") return `${n.attacker} đang đem ${force} tới trại của ${n.victim}.`;
      if (n.target === "doanh_trai") return `${n.attacker} đang đem ${force} tới phá doanh trại của ${n.victim}.`;
      return n.target === "co" ? `${n.attacker} đang đem ${force} tới hạ cờ của liên minh.` : `${n.attacker} đang đem ${force} tới đánh quân của ${n.victim}.`;
    }
    case "burning": return `${n.attacker} đang đốt cờ của liên minh. Đưa quân tới giữ cờ để dập lửa.`;
    case "lost": return `Mất một cột cờ vào tay ${n.other}.`;
    case "taken": return `Đã hạ được cờ của ${n.other}. Chỗ này để dành cho liên minh mình dựng cờ.`;
    case "saved": return "Cờ của liên minh đã được giữ, lửa đã tắt.";
    case "text": return n.text;
  }
}

type Tab = "chung" | "nguoi" | "kho" | "hoc" | "luyen" | "co" | "minh" | "tin" | "hoso";
const TABS: Record<Tab, [name: string, icon: string]> = {
  chung: ["Đại sảnh", "lien_minh"], nguoi: ["Thành viên", "tuong"], kho: ["Cống hiến", "kho_do"], hoc: ["Nghiên cứu", "kham_pha"], luyen: ["Kỹ năng", "kn_dong_long"],
  co: ["Cột cờ", "phong_thu"], minh: ["Đồng minh", "hiep_dinh"], tin: ["Tin tức", "thu"], hoso: ["Quản lý", "cai_dat"],
};
/** Mỗi nghiên cứu một hình trên vách đá. */
const LINE_ICON = { cap: "lien_minh", khai_thac: "nghe_hai_luom", nghien_cuu: "kham_pha", luyen_binh: "tan_cong", cam_co: "phong_thu" } as const;

interface Props {
  ally: AllyState | null; allies: readonly AllyListing[] | null; flags: ReadonlyMap<string, FlagView>;
  camp: CampState; player: PlayerInfo; now: number; pace: number; run: Run;
  onBrowse: () => void; onShow: (x: number, y: number) => void; onPlant: () => void; onChat: () => void; onClose: () => void;
}

export function AlliancePanel(props: Props) {
  const { ally, onClose } = props;
  const phase = useContext(SheetPhaseContext);
  const [tab, setTab] = useState<Tab>("chung");
  useEffect(() => {
    const close = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    addEventListener("keydown", close);
    return () => removeEventListener("keydown", close);
  }, [onClose]);
  const title = ally ? `[${ally.tag}] ${ally.name}` : "Liên minh";
  return createPortal(
    <StageWindow onClose={onClose}>
      <div className={`ally-hall ${phase} ${ally ? `at-${tab}` : "at-ngoai"}`} role="dialog" aria-label={title} style={ally ? { "--ally": cssColor(ally.color) } as CSSProperties : undefined}>
        <header>
          {ally ? <Emblem emblem={ally.emblem} color={ally.color} size={46} /> : <Icon name="lien_minh" size={46} />}
          <h2>{title}</h2>
          <CloseButton onClick={onClose} />
        </header>
        {ally ? <Inside {...props} ally={ally} tab={tab} setTab={setTab} /> : <div className="hall-page"><Outside {...props} /></div>}
      </div>
    </StageWindow>,
    document.body,
  );
}

// ------------------------------------------------------------------ Chưa có liên minh

function Outside({ allies, camp, run, onBrowse }: Props) {
  const [creating, setCreating] = useState(false);
  const [search, setSearch] = useState("");
  useEffect(onBrowse, [onBrowse]);
  if (creating) return <Create camp={camp} run={run} onBack={() => setCreating(false)} />;
  const mine = marksOf(camp);
  const wanted = search.trim().toLowerCase();
  const found = [...(allies ?? [])].filter((a) => !wanted || a.name.toLowerCase().includes(wanted) || a.tag.toLowerCase().includes(wanted)).sort((a, b) => b.power - a.power);
  return (
    <div className="recruit">
      <aside className="ah-slab">
        <p>Cùng liên minh thì được báo ngay khi có người bị đánh, gửi tài nguyên cho nhau, và làm nhanh hơn khi ở trong đất liên minh.</p>
        {allies !== null && (() => {
          const asked = allies.some((a) => a.asked && a.tag.startsWith("LQ") && a.name.startsWith("Làm Quen"));
          return (
            <>
              <p><b>Mới chơi?</b> Vào liên minh làm quen của phe, không cần Bậc Trại hay tài nguyên.</p>
              <button className="primary" disabled={asked} onClick={async () => { if (await run({ t: "allyStarter" })) onBrowse(); }}>
                {asked ? "Đang chờ duyệt" : "Vào liên minh làm quen"}
              </button>
            </>
          );
        })()}
        <button onClick={() => setCreating(true)}>Lập liên minh mới</button>
        {allies !== null && allies.length > 5 && <label className="field">Tìm theo tên hay ký hiệu<input value={search} onChange={(e) => setSearch(e.target.value)} /></label>}
      </aside>
      <div className="ah-banners">
        {allies === null ? <p className="hint">Đang tải…</p> : allies.length === 0 ? <p className="hint">Chưa có liên minh nào. Hãy là người đầu tiên.</p> : found.length === 0 && <p className="hint">Không có liên minh nào khớp.</p>}
        {found.map((a) => {
          const full = a.members >= ALLIANCE.maxMembers, low = mine < a.minMarks;
          return (
            <article key={a.id} className="pennant" style={{ "--ally": cssColor(a.color) } as CSSProperties}>
              <Emblem emblem={a.emblem} color={a.color} size={72} />
              <strong>[{a.tag}] {a.name}</strong>
              <small>{FACTION_NAME[a.faction]}. Minh chủ: {a.leader}</small>
              <small>{a.members}/{ALLIANCE.maxMembers} người, lực chiến {magnified(a.power)}</small>
              <small className={low ? "warn" : ""}>{a.open ? "Vào tự do" : "Phải chờ duyệt"}{a.minMarks > 0 && `, từ Bậc Trại ${a.minMarks}`}</small>
              {a.intro && <p>{a.intro}</p>}
              <button className="primary" disabled={a.asked || full || low} onClick={async () => { if (await run({ t: "allyJoin", ally: a.id })) onBrowse(); }}>
                {a.asked ? "Đang chờ duyệt" : full ? "Đã đủ người" : low ? "Chưa đủ bậc" : a.open ? "Vào" : "Xin vào"}
              </button>
            </article>
          );
        })}
      </div>
    </div>
  );
}

function Create({ camp, run, onBack }: { camp: CampState; run: Run; onBack: () => void }) {
  const [name, setName] = useState("");
  const [tag, setTag] = useState("");
  const [emblem, setEmblem] = useState(() => Math.floor(Math.random() * EMBLEM_COUNT));
  const [tried, setTried] = useState(false);
  const { marks, cost } = ALLIANCE.create;
  const block = marksOf(camp) < marks ? `Cần Bậc Trại ${marks}.` : canPay(camp, cost) ? null : "Chưa đủ tài nguyên.";
  const badName = labelProblem(name, "tên liên minh", PROFILE.name);
  const badTag = labelProblem(tag, "ký hiệu", PROFILE.tag);
  // Đang gõ thì chỉ báo khi đã nhập gì đó; bấm lập rồi thì báo cả ô còn trống.
  const show = (value: string, problem: string | null) => (value.trim() || tried) && problem ? <small className="warn" role="alert">{problem}</small> : null;
  return (
    <form className="block ah-slab narrow" noValidate onSubmit={(e) => { e.preventDefault(); setTried(true); if (!badName && !badTag && !block) void run({ t: "allyCreate", name: name.trim(), tag: tag.trim(), emblem }); }}>
      {/* Không dùng maxLength và không đổi chữ lúc đang gõ: bộ gõ tiếng Việt làm cả hai sai. */}
      <label className="field">Tên liên minh, {PROFILE.name[0]} đến {PROFILE.name[1]} ký tự<input value={name} onChange={(e) => setName(e.target.value)} aria-invalid={Boolean(name && badName)} />{show(name, badName)}</label>
      <label className="field">Ký hiệu, {PROFILE.tag[0]} đến {PROFILE.tag[1]} ký tự<input className="upper" value={tag} onChange={(e) => setTag(e.target.value)} aria-invalid={Boolean(tag && badTag)} />{show(tag, badTag)}</label>
      <p>Huy hiệu. Màu địa bàn được bốc ngẫu nhiên lúc lập.</p>
      <EmblemPicker value={emblem} color={0x8a6a3a} onChange={setEmblem} />
      <Cost cost={cost} camp={camp} />
      {block && <p className="warn">{block}</p>}
      <div className="row"><button className="primary" disabled={block !== null}>Lập liên minh</button><button type="button" onClick={onBack}>Quay lại</button></div>
    </form>
  );
}

// ------------------------------------------------------------------ Trong liên minh

function Inside(props: Props & { ally: AllyState; tab: Tab; setTab: (tab: Tab) => void }) {
  const { ally, tab, setTab } = props;
  const officer = isOfficer(ally.rank);
  const Page = { chung: Overview, nguoi: Members, kho: Contribution, hoc: Studies, luyen: Oaths, co: Flags, minh: Pacts, tin: News, hoso: Manage }[tab];
  return (
    <>
      <nav role="tablist">
        {(Object.keys(TABS) as Tab[]).filter((t) => t !== "hoso" || officer).map((t) => (
          <button key={t} role="tab" aria-selected={t === tab} className="dk" onClick={() => setTab(t)}>
            <Icon name={TABS[t][1]} size={34} /><span>{TABS[t][0]}</span>{t === "nguoi" && ally.requests.length > 0 && <i className="count">{ally.requests.length}</i>}
          </button>
        ))}
      </nav>
      <div key={tab} className="hall-page"><Page onBack={() => setTab("chung")} {...props} /></div>
    </>
  );
}

type PageProps = Props & { ally: AllyState };

/** Đại sảnh: chiến kỳ của liên minh treo giữa trời đêm, bục vinh danh, bia thông báo. */
function Overview({ ally, player, camp, pace, now, run, onShow, onChat }: PageProps) {
  const waiting = toHelp(ally, now);
  const me = ally.members.find((m) => m.id === player.id);
  const boosts = ALLY_LINES.filter((l) => l !== "cam_co" && l !== "cap" && ally.levels[l]);
  const leader = ally.members.find((m) => m.rank === "chu");
  const top = ally.members.filter((m) => m.weekGiven || m.weekHelped).sort((a, b) => b.weekGiven - a.weekGiven || b.weekHelped - a.weekHelped).slice(0, 3);
  const stats: [string, string, string][] = [
    ["Lực chiến", magnified(ally.power), "tan_cong"],
    ["Thành viên", `${ally.members.length}/${ALLIANCE.maxMembers}`, "tuong"],
    ["Đang chơi", num(ally.members.filter((m) => m.online).length), "lua_thieng"],
    ["Đất giữ", `${num(ally.tiles)} ô`, "ban_do"],
  ];
  return (
    <div className="hall">
      <section className="war-banner">
        <Emblem emblem={ally.emblem} color={ally.color} size={112} />
        <h3>{ally.name}</h3>
        <b>Cấp {allyLevel(ally.levels)}</b>
        <small>Minh chủ {leader?.name}</small>
        <small>Bạn là {RANK_NAME[ally.rank]}</small>
        {ally.intro && <p>{ally.intro}</p>}
      </section>
      <div className="hall-main">
        <dl className="totems">{stats.map(([name, value, icon]) => <div key={name}><Icon name={icon} size={40} /><dd>{value}</dd><dt>{name}</dt></div>)}</dl>
        <div className="signboard">
          <strong>Thông báo</strong>
          <p>{ally.notice || <span className="muted">Chưa có thông báo nào. {isOfficer(ally.rank) && "Viết ở mục Quản lý."}</span>}</p>
        </div>
        <div className="row">
          <button className="primary" disabled={waiting === 0} onClick={() => run({ t: "allyHelp" })}>
            <Icon name="lien_minh" />{waiting ? `Giúp hết (${waiting})` : "Chưa có việc cần giúp"}
          </button>
          <button onClick={onChat}><Icon name="chat" />Chat liên minh</button>
        </div>
        {waiting > 0 && <p className="hint">Mỗi việc nhanh thêm {percent(HELP.share)}. Còn được điểm nghề cho {Math.max(0, helpsLeft(camp, pace))} việc hôm nay.</p>}
        <p className={`hall-state ${me?.inLand ? "good" : ""}`}>
          {me?.inLand
            ? boosts.length ? `Trại bạn nằm trong đất liên minh: ${boosts.map((l) => `${{ khai_thac: "thu thập", nghien_cuu: "học", luyen_binh: "luyện lính" }[l as "khai_thac"]} nhanh hơn ${percent(ally.levels[l] * ALLY_LINE[l].step)}`).join(", ")}.` : "Trại bạn nằm trong đất liên minh. Minh chủ nâng nghiên cứu thì bạn được làm nhanh hơn."
            : "Trại bạn đang ở ngoài đất liên minh nên chưa được làm nhanh hơn. Hãy bấm vào một chỗ trống trong đất liên minh trên bản đồ để dời trại tới."}
        </p>
        {ally.incoming.map((a) => (
          <div key={a.id} className="ah-slab"><div className="job-head"><strong>{a.from} gửi {listBag(a.bag)}</strong><span>Còn {duration((a.arriveAt - now) / 1000)}</span></div></div>
        ))}
      </div>
      <section className="honor">
        <h3>Góp sức nhiều nhất tuần này</h3>
        {top.length === 0 ? <p className="hint">Tuần này chưa ai góp hay giúp.</p> : <Podium items={top.map((m) => ({ id: m.id, name: m.name, note: `Góp ${num(m.weekGiven)}`, sub: `giúp ${num(m.weekHelped)} việc` }))} />}
      </section>
      <section className="latest">
        <h3>Tin mới</h3>
        {ally.news.length === 0 && <p className="hint">Chưa có tin gì.</p>}
        {ally.news.slice(0, 3).map((n) => <NewsItem key={n.id} n={n} onShow={onShow} />)}
      </section>
    </div>
  );
}

/** Ba người đứng bục: hạng nhất ở giữa và cao nhất. */
function Podium({ items }: { items: { id: string; name: string; note: string; sub: string }[] }) {
  return (
    <ol className="podium">
      {items.map((m, i) => (
        <li key={m.id} className={`p${i + 1}`}>
          <Badge id={`top${i + 1 as 1 | 2 | 3}`} />
          <strong>{m.name}</strong>
          <div><b>{i + 1}</b><span>{m.note}</span><small>{m.sub}</small></div>
        </li>
      ))}
    </ol>
  );
}

/** Hình vẽ cho bậc trong liên minh và ba hạng đầu (assets/web/bac_lm_*). */
const Badge = ({ id }: { id: AllyRank | "top1" | "top2" | "top3" }) => <img className="ah-badge" src={`/web/bac_lm_${id}.webp`} alt="" width={256} height={256} />;

/** Chân dung tạm của một người: chữ đầu tên trong khiên. */
const Face = ({ name }: { name: string }) => <span className="ah-face" aria-hidden="true">{[...name][0]?.toUpperCase()}</span>;

/** Hiệp ước: huy hiệu mình ở đầu, bên cạnh là các ghế minh ước, ghế trống để viền đứt. */
function Pacts({ ally, now, run }: PageProps) {
  const { pact } = ally;
  const officer = isOfficer(ally.rank);
  const left = (at: number) => duration(Math.max(0, at - now) / 1000);
  const card = (a: AllyBrief, children?: ReactNode) => (
    <article key={a.id} className="seal" style={{ "--ally": cssColor(a.color) } as CSSProperties}>
      <Emblem emblem={a.emblem} color={a.color} size={64} />
      <strong>[{a.tag}] {a.name}</strong>
      <small>{FACTION_NAME[a.faction]}</small>
      {children}
    </article>
  );
  return (
    <div className="pacts">
      <h3>Đồng minh ({pact.allies.length}/{ALLIANCE.pact.max})</h3>
      <p className="hint">Đồng minh không đánh được nhau, qua được ải của nhau và cùng công, cùng thủ ải.</p>
      <div className="council">
        {card(ally, <small>Liên minh mình</small>)}
        {pact.allies.map((a) => card(a, a.leaveAt !== null && <small className="warn">Rời khối sau {left(a.leaveAt)}</small>))}
        {Array.from({ length: Math.max(0, ALLIANCE.pact.max - pact.allies.length) }, (_, i) => <div key={i} className="seal empty">Ghế trống</div>)}
      </div>
      {pact.leaveAt !== null && <p className="warn">Liên minh bạn rời khối sau {left(pact.leaveAt)}.</p>}
      {officer && pact.allies.length > 0 && pact.leaveAt === null && <Confirm text={`Rời khối đồng minh (báo trước ${ALLIANCE.pact.noticeHours} giờ)`} onYes={() => run({ t: "allyPactLeave" })} />}
      {officer && pact.offers.length > 0 && <>
        <h3>Lời mời</h3>
        <div className="council">{pact.offers.map((a) => card(a, <div className="row"><button className="primary" onClick={() => run({ t: "allyPactAnswer", ally: a.id, accept: true })}>Đồng ý</button><button onClick={() => run({ t: "allyPactAnswer", ally: a.id, accept: false })}>Từ chối</button></div>))}</div>
      </>}
      {officer && (pact.sent.length > 0 || pact.others.length > 0) && <>
        <h3>Mời kết đồng minh</h3>
        <div className="council">
          {pact.sent.map((a) => card(a, <small>Đang chờ trả lời</small>))}
          {pact.others.map((a) => card(a, <button onClick={() => run({ t: "allyPactOffer", ally: a.id })}>Mời</button>))}
        </div>
      </>}
    </div>
  );
}

const NEWS_ICON: Record<AllyNews["kind"], string> = { alarm: "tan_cong", burning: "lua_thieng", lost: "dau_hang", taken: "phong_thu", saved: "phong_thu", text: "thu" };

function NewsItem({ n, onShow }: { n: AllyNews; onShow: Props["onShow"] }) {
  return (
    <article className={`event ${n.kind === "alarm" || n.kind === "burning" || n.kind === "lost" ? "bad" : n.kind === "text" ? "" : "good"}`}>
      <Icon name={NEWS_ICON[n.kind]} size={34} />
      <div>
        <p>{newsText(n)}</p>
        <time>{time.format(n.at)}</time>
        {"x" in n && n.x !== undefined && n.y !== undefined && <button className="link" onClick={() => onShow(n.x!, n.y!)}>Xem trên bản đồ</button>}
      </div>
    </article>
  );
}

/** Sử ký: các mốc nối nhau trên một sợi dây. */
function News({ ally, onShow }: PageProps) {
  return (
    <div className="chronicle">
      {ally.news.length === 0 && <p className="hint">Chưa có tin gì. Khi có người bị đánh hoặc cờ bị đốt, cả liên minh sẽ thấy ở đây.</p>}
      {ally.news.map((n) => <NewsItem key={n.id} n={n} onShow={onShow} />)}
    </div>
  );
}

const seen = (m: AllyMember, now: number) => m.online ? "đang chơi" : `vắng ${now - m.seenAt < 3_600_000 ? "dưới 1 giờ" : now - m.seenAt < 86_400_000 ? `${Math.floor((now - m.seenAt) / 3_600_000)} giờ` : `${Math.floor((now - m.seenAt) / 86_400_000)} ngày`}`;

/** Thứ bậc: minh chủ ngồi trên cùng, mỗi bậc một hàng thẻ chân dung, bấm vào thì mở bảng việc bên dưới. */
function Members({ ally, player, camp, now, run, onShow }: PageProps) {
  const [opened, setOpened] = useState<string | null>(null);
  const [aiding, setAiding] = useState<AllyMember | null>(null);
  if (aiding) {
    return <div className="ah-slab narrow"><AidForm ally={ally} camp={camp} to={aiding} run={run} onBack={() => setAiding(null)} /></div>;
  }
  const chosen = ally.members.find((m) => m.id === opened);
  return (
    <div className="ranks">
      {canRecruit(ally.rank) && ally.requests.length > 0 && (
        <section className="ah-slab">
          <h3>Đang xin vào</h3>
          {ally.requests.map((r) => (
            <div key={r.id} className="applicant">
              <Face name={r.name} />
              <div><strong>{r.name}</strong><small>Bậc Trại {r.marks}</small></div>
              <button className="primary" onClick={() => run({ t: "allyAnswer", player: r.id, accept: true })}>Nhận</button>
              <button onClick={() => run({ t: "allyAnswer", player: r.id, accept: false })}>Từ chối</button>
            </div>
          ))}
        </section>
      )}
      {ALLY_RANKS.map((rank) => {
        const group = ally.members.filter((m) => m.rank === rank).sort((a, b) => Number(b.online) - Number(a.online) || b.power - a.power);
        if (!group.length) return null;
        return (
          <section key={rank} className={`tier ${rank}`}>
            <header><h3>{RANK_NAME[rank]} <span>{group.length}</span></h3><p>{RANK_USE[rank]}</p></header>
            <div className="portraits">
              {group.map((m) => (
                <button key={m.id} className={`dk portrait${m.online ? "" : " away"}`} aria-expanded={opened === m.id} onClick={() => setOpened(opened === m.id ? null : m.id)}>
                  <Badge id={rank} />
                  <strong>{m.name}{m.id === player.id && " (bạn)"}</strong>
                  <b><Icon name="tan_cong" size={18} />{magnified(m.power)}</b>
                  <small>Bậc Trại {m.marks}, {seen(m, now)}</small>
                </button>
              ))}
            </div>
          </section>
        );
      })}
      <Confirm text={ally.members.length === 1 ? "Giải tán liên minh" : "Rời liên minh"} onYes={() => run({ t: "allyLeave" })} />
      {ally.members.length === 1 && <p className="hint">Bạn là người cuối cùng. Rời đi thì liên minh mất, cả cờ và kho chung.</p>}
      {chosen && (
        <div className="drawer" role="group" aria-label={chosen.name}>
          <p><b>{chosen.name}</b> đã góp {num(chosen.given)}, giúp {num(chosen.helped)} việc. {chosen.inLand ? "Trại trong đất liên minh." : "Trại ngoài đất liên minh."}</p>
          <div className="row">
            <button onClick={() => onShow(ally.camps[chosen.id]!.x, ally.camps[chosen.id]!.y)}>Xem trại</button>
            {chosen.id !== player.id && <button className="primary" onClick={() => setAiding(chosen)}>Gửi tài nguyên</button>}
            {chosen.id !== player.id && ALLY_RANKS.filter((to) => to !== "chu" && to !== chosen.rank && canPromote(ally.rank, chosen.rank, to)).map((to) => (
              <button key={to} onClick={() => run({ t: "allyRank", player: chosen.id, rank: to })}>{RANK_LEVEL[to] > RANK_LEVEL[chosen.rank] ? "Phong" : "Hạ xuống"} {RANK_NAME[to]}</button>
            ))}
            {chosen.id !== player.id && ally.rank === "chu" && <Confirm key={`chu-${chosen.id}`} text="Giao quyền minh chủ" onYes={() => run({ t: "allyRank", player: chosen.id, rank: "chu" })} />}
            {chosen.id !== player.id && canKick(ally.rank, chosen.rank) && <Confirm key={`ra-${chosen.id}`} text="Mời ra" onYes={() => run({ t: "allyKick", player: chosen.id })} />}
            <CloseButton onClick={() => setOpened(null)} />
          </div>
        </div>
      )}
    </div>
  );
}

/** Kho chung: năm đống tài nguyên, bục cống hiến. */
function Contribution({ ally, player, camp, run }: PageProps) {
  const [all, setAll] = useState(false);
  const value = (m: AllyMember) => (all ? [m.given, m.helped] : [m.weekGiven, m.weekHelped]) as [number, number];
  const board = [...ally.members].sort((a, b) => value(b)[0] - value(a)[0] || value(b)[1] - value(a)[1]);
  return (
    <div className="vault">
      <ul className="piles">{RESOURCES.map((r) => <li key={r}><Icon name={r} size={64} /><b>{num(ally.treasury[r])}</b><span>{RESOURCE_NAME[r]}</span></li>)}</ul>
      <p className="hint">Kho chung dùng để nghiên cứu và cắm cờ. Tài nguyên góp vào không rút ra được.</p>
      <div className="vault-cols">
        <div className="ah-slab">
          <BagForm camp={camp} title="Góp vào kho" action="Góp" hint="Góp bao nhiêu tùy lòng hảo tâm, không giới hạn mỗi ngày." onSend={(bag) => run({ t: "allyGive", bag })} />
        </div>
        <section className="ah-slab">
          <h3>Bảng cống hiến</h3>
          <div className="row">
            <button className={all ? "" : "primary"} aria-pressed={!all} onClick={() => setAll(false)}>Tuần này</button>
            <button className={all ? "primary" : ""} aria-pressed={all} onClick={() => setAll(true)}>Từ trước tới nay</button>
          </div>
          {!all && <p className="muted">Tính lại lúc 22 giờ tối Chủ nhật.</p>}
          <Podium items={board.slice(0, 3).map((m) => ({ id: m.id, name: m.name, note: num(value(m)[0]), sub: `giúp ${num(value(m)[1])}` }))} />
          {board.slice(3).map((m, i) => (
            <div key={m.id} className={`applicant${m.id === player.id ? " me" : ""}`}>
              <b className="ah-place">{i + 4}</b>
              <div><strong>{m.name}</strong><small>{RANK_NAME[m.rank]}</small></div>
              <div className="ah-figure"><strong>{num(value(m)[0])}</strong><small>giúp {num(value(m)[1])}</small></div>
            </div>
          ))}
        </section>
      </div>
    </div>
  );
}

function Manage({ ally, run }: PageProps) {
  const [notice, setNotice] = useState(ally.notice);
  const [intro, setIntro] = useState(ally.intro);
  const [minMarks, setMinMarks] = useState(String(ally.minMarks));
  const marks = Number(minMarks);
  const badMarks = !Number.isInteger(marks) || marks < 0 || marks > PROFILE.maxMinMarks ? `Bậc Trại là số nguyên từ 0 đến ${PROFILE.maxMinMarks}.` : null;
  const over = (text: string, max: number) => text.trim().length > max;
  const changed = notice.trim() !== ally.notice || intro.trim() !== ally.intro || marks !== ally.minMarks;
  const count = (text: string, max: number) => <small className={over(text, max) ? "warn" : "muted"}>{text.trim().length}/{max} ký tự{over(text, max) && ", hãy bớt lại"}</small>;
  return (
    <div className="vault-cols">
      <form className="ah-slab" noValidate onSubmit={(e) => { e.preventDefault(); void run({ t: "allyProfile", notice: notice.trim(), intro: intro.trim(), minMarks: marks }); }}>
        <h3>Hồ sơ liên minh</h3>
        <label className="field">Thông báo cho thành viên<textarea rows={4} value={notice} onChange={(e) => setNotice(e.target.value)} />{count(notice, PROFILE.notice)}</label>
        <label className="field">Giới thiệu, người ngoài đọc được<textarea rows={2} value={intro} onChange={(e) => setIntro(e.target.value)} />{count(intro, PROFILE.intro)}</label>
        <label className="field">Bậc Trại tối thiểu để vào, 0 là không đòi<input type="number" inputMode="numeric" value={minMarks} onChange={(e) => setMinMarks(e.target.value)} />{badMarks && <small className="warn" role="alert">{badMarks}</small>}</label>
        <button className="primary" disabled={!changed || badMarks !== null || over(notice, PROFILE.notice) || over(intro, PROFILE.intro)}>{changed ? "Lưu hồ sơ" : "Đã lưu"}</button>
      </form>
      <div className="ah-slab">
        <h3>Cách vào liên minh</h3>
        <p>{ally.open ? "Phe nào cũng vào được." : "Người mới phải chờ Trưởng lão trở lên duyệt."}</p>
        <button onClick={() => run({ t: "allyOpen", open: !ally.open })}>{ally.open ? "Chuyển sang phải duyệt" : "Cho vào tự do"}</button>
        <h3>Huy hiệu</h3>
        <EmblemPicker value={ally.emblem} color={ally.color} onChange={(emblem) => void run({ t: "allyProfile", emblem })} />
      </div>
    </div>
  );
}

/** Nghiên cứu dùng cùng kiểu vách đá với Kỹ năng. */
function Studies({ ally, now, pace, run, onBack }: PageProps & { onBack: () => void }) {
  const { study } = ally;
  const show = (line: (typeof ALLY_LINES)[number], n: number) => {
    const next = { ...ally.levels, [line]: n };
    if (line === "cap") return `liên minh cấp ${allyLevel(next)}: ${maxFlags(next)} cột cờ`;
    return line === "cam_co" ? `${maxFlags(next)} cột cờ` : `nhanh hơn ${percent(n * ALLY_LINE[line].step)}`;
  };
  const short = (line: (typeof ALLY_LINES)[number]) => RESOURCES.some((r) => ally.treasury[r] < (allyPrice(ally.levels[line] + 1).cost[r] ?? 0));
  const nodes = ALLY_LINES.map((line) => ({
    id: line, icon: LINE_ICON[line], name: ALLY_LINE[line].name, level: ally.levels[line], max: ALLY_MAX_LEVEL,
    locked: false, busy: study?.line === line, ready: ally.rank === "chu" && !study && ally.levels[line] < ALLY_MAX_LEVEL && !short(line),
  }));
  return (
    <SkillStage
      title="Nghiên cứu liên minh" scene="hang" nodes={nodes} onClose={onBack}
      bar={<>
        <p className="skill-purse"><Emblem emblem={ally.emblem} color={ally.color} size={30} />Cấp <b>{allyLevel(ally.levels)}</b></p>
        {study && <div className="skill-purse">Đang nghiên cứu {ALLY_LINE[study.line].name}, còn {duration((study.endAt - now) / 1000)}<span className="study-bar"><Progress share={(now - study.startAt) / (study.endAt - study.startAt)} /></span></div>}
      </>}
      detail={(node) => {
        const level = node.level;
        const { cost, seconds } = allyPrice(level + 1);
        return (
          <>
            <h3>{node.name}, cấp {level}</h3>
            <p className="use">{ALLY_LINE[node.id].use}. Đang {show(node.id, level)}{level < ALLY_MAX_LEVEL && `, cấp sau ${show(node.id, level + 1)}`}.</p>
            {level >= ALLY_MAX_LEVEL ? <p className="muted">Đã hết cấp.</p> : (
              <>
                <TreasuryCost cost={cost} ally={ally} seconds={seconds / pace} />
                {ally.rank === "chu" && <button className="stone" disabled={study !== null || short(node.id)} onClick={() => run({ t: "allyStudy", line: node.id })}>{study ? "Đang nghiên cứu thứ khác" : short(node.id) ? "Kho chung chưa đủ" : "Nghiên cứu"}</button>}
              </>
            )}
            {ally.rank !== "chu" && <p className="muted">Chỉ Minh chủ mới chọn được nghiên cứu. Bạn giúp bằng cách góp vào kho chung.</p>}
          </>
        );
      }}
    />
  );
}

/** Kỹ năng liên minh: mỗi thành viên tự luyện bằng công của mình. */
function Oaths({ ally, camp, run, onBack }: PageProps & { onBack: () => void }) {
  const { merit = 0, skills = {}, today = 0, day = 0 } = camp.oath ?? {};
  const cap = oathCap(allyLevel(ally.levels));
  const earned = day === gameDay(Date.now()) ? today : 0;
  const show = (share: number) => `${(share * 100).toLocaleString("vi-VN", { maximumFractionDigits: 1 })}%`;
  const nodes = OATHS.map((skill) => {
    const level = skills[skill] ?? 0;
    return { id: skill, icon: `kn_${skill}`, name: OATH[skill].name, level, max: OATH_MAX, locked: level === 0 && oathBlocked(camp, skill) !== null, ready: oathBlocked(camp, skill) === null };
  });
  return (
    <SkillStage
        title="Vòng thề liên minh" scene="hoi" nodes={nodes} onClose={onBack}
        bar={<>
          <p className="skill-purse"><Emblem emblem={ally.emblem} color={ally.color} size={30} />Công <b>{num(merit)}</b></p>
          <p className="skill-purse">Hôm nay {num(earned)}/{MERIT.dayLimit}</p>
          <p className="skill-purse">Luyện tới cấp {cap}</p>
        </>}
        detail={(node) => {
          const { use, step } = OATH[node.id];
          const blocked = oathBlocked(camp, node.id);
          return (
            <>
              <SkillHead node={node} use={use} now={show(Math.min(node.level, cap) * step)} next={node.level < OATH_MAX ? show((node.level + 1) * step) : null} />
              {node.level >= OATH_MAX ? <p className="muted">Đã đạt cấp cao nhất.</p> : (
                <>
                  {blocked && <p className="warn">{blocked}</p>}
                  <button className="stone" disabled={blocked !== null} onClick={() => run({ t: "oathTrain", skill: node.id })}>Luyện, {num(oathPrice(node.level + 1))} công</button>
                </>
              )}
              <p className="muted">Góp kho được {MERIT.trip} công mỗi chuyến đầy, giúp đồng minh được {MERIT.help} công mỗi việc.</p>
            </>
          );
        }}
      />
  );
}

/** Giá trả bằng kho chung, nên phần thiếu so với kho chứ không so với trại. */
function TreasuryCost({ cost, ally, seconds }: { cost: Partial<Bag>; ally: AllyState; seconds?: number }) {
  return (
    <ul className="cost">
      {RESOURCES.filter((r) => cost[r]).map((r) => <li key={r} className={ally.treasury[r] < cost[r]! ? "short" : ""} aria-label={`${RESOURCE_NAME[r]} ${num(cost[r]!)}`}><Icon name={r} size={20} />{num(cost[r]!)}</li>)}
      {seconds !== undefined && <li><Icon name="thoi_gian" size={20} />{duration(seconds)}</li>}
    </ul>
  );
}

export const flagPrice = (count: number): Partial<Bag> => Object.fromEntries(Object.entries(FLAG.cost).map(([r, n]) => [r, n * count]));
export const FLAG_STATE: Record<FlagView["state"], string> = { live: "đang giữ đất", building: "đang dựng", cut: "bị đứt khỏi đất liên minh", burning: "đang cháy" };

/** Sa bàn: mỗi cột cờ một lá cờ cắm trên bản đồ. */
function Flags({ ally, flags, now, onShow, onPlant, pace }: PageProps) {
  const own = [...flags.values()].filter((f) => f.ally.id === ally.id);
  const max = maxFlags(ally.levels);
  return (
    <div className="war-table">
      <dl className="totems">
        <div><Icon name="phong_thu" size={40} /><dd>{ally.flagCount}/{max}</dd><dt>Cột cờ</dt></div>
        <div><Icon name="ban_do" size={40} /><dd>{num(ally.tiles)} ô</dd><dt>Đất đang giữ</dt></div>
        <div><Icon name="lien_minh" size={40} /><dd>{allyLevel(ally.levels)}</dd><dt>Cấp liên minh</dt></div>
      </dl>
      <div className="flags">
        {ally.ruins.map((r) => (
          <article key={`${r.x},${r.y}`} className="flag ruin">
            <strong>Nền cờ vừa chiếm được</strong>
            <small>Giữ chỗ cho liên minh mình thêm {duration((r.until - now) / 1000)}</small>
            <button className="primary" onClick={() => onShow(r.x, r.y)}>Tới dựng cờ</button>
          </article>
        ))}
        {own.map((f) => (
          <article key={f.id} className={`flag ${f.state}`}>
            <i aria-hidden="true" />
            <strong>{f.first ? "Cột gốc" : "Cột cờ"} ({f.x}, {f.y})</strong>
            <small>{isWarLand(f.x, f.y) ? "Vùng giữa" : "Vùng an toàn"}, {FLAG_STATE[f.state]}{f.until && `, còn ${duration((f.until - now) / 1000)}`}</small>
            <button onClick={() => onShow(f.x, f.y)}>Xem</button>
          </article>
        ))}
        {ally.flagCount < max && isOfficer(ally.rank) && (
          <article className="flag new">
            <strong>Cột kế tiếp</strong>
            <small>{ally.flagCount === 0 ? "Miễn phí" : `Kho chung trả ${listBag(flagPrice(ally.flagCount))}`}</small>
            <button className="primary" onClick={onPlant}>Chọn chỗ cắm cờ</button>
          </article>
        )}
      </div>
      {ally.flagCount > own.length && <p className="hint">{ally.flagCount - own.length} cột cờ nữa nằm ở chỗ bạn chưa mở mây.</p>}
      {ally.flagCount < max && !isOfficer(ally.rank) && <p className="hint">Minh chủ và Phó minh chủ mới cắm được cờ.</p>}
      <details className="ah-slab">
        <summary>Luật cột cờ</summary>
        <p>Mỗi cột cờ giữ đất quanh nó {FLAG.radius} ô. Cột mới phải cách một cột đang giữ đất không quá {FLAG.link} ô, nên đất nở dần ra. Mất một cột thì những cột đứt khỏi gốc cũng thôi giữ đất.</p>
        <p>Ở vùng giữa, phe khác đem quân tới đốt cờ trong {duration(FLAG.burnSeconds / pace)} thì cờ mất và chỗ đó thuộc về họ. Cờ ở vùng rìa thì an toàn.</p>
        <p>Đất hai liên minh chồng nhau thì thuộc về bên cắm cờ trước. Thành viên khai thác trên đất mình thì kho chung được thêm {percent(ally.share)}.</p>
      </details>
    </div>
  );
}

// ------------------------------------------------------------------ Dùng chung

const percent = (share: number) => `${Math.round(share * 100)}%`;

/** Nút phải bấm hai lần, cho việc khó lấy lại. */
export function Confirm({ text, onYes }: { text: ReactNode; onYes: () => void }) {
  const [asked, setAsked] = useState(false);
  useEffect(() => {
    if (!asked) return;
    const timer = setTimeout(() => setAsked(false), 4_000);
    return () => clearTimeout(timer);
  }, [asked]);
  return <button className={asked ? "sure" : ""} onClick={() => { if (asked) onYes(); setAsked(!asked); }}>{asked ? "Bấm lần nữa để chắc chắn" : text}</button>;
}

/** Gửi tài nguyên cho đồng minh, hoặc nói rõ vì sao chưa gửi được. */
export function AidForm({ ally: { aidRules: { bat, fee, marks } }, camp, to, run, onBack }: { ally: AllyState; camp: CampState; to: AllyMember; run: Run; onBack: () => void }) {
  const blocked = !bat ? "Máy chủ này đang tắt viện trợ." : marksOf(camp) < marks ? `Từ Bậc Trại ${marks} mới gửi viện trợ được. Bạn đang ở Bậc Trại ${marksOf(camp)}.` : null;
  if (blocked) return <div className="block"><p className="warn">{blocked}</p><button onClick={onBack}>Quay lại</button></div>;
  return (
    <BagForm
      camp={camp} title={`Gửi tài nguyên cho ${to.name}`} action="Gửi đi"
      hint={`Gửi bao nhiêu cũng được. Dọc đường hao ${(fee * 100).toLocaleString("vi-VN", { maximumFractionDigits: 1 })}%.`}
      note={(bag) => `${to.name} sẽ nhận: ${listBag(Object.fromEntries(RESOURCES.flatMap((r) => (bag[r] ? [[r, Math.floor(bag[r] * (1 - fee))]] : []))))}.`}
      onSend={(bag) => run({ t: "allyAid", player: to.id, bag })} onBack={onBack}
    />
  );
}

export function BagForm({ camp, title, hint, note, action, onSend, onBack }: {
  camp: CampState; title: string; hint: string; note?: (bag: Partial<Bag>) => string; action: string; onSend: (bag: Partial<Bag>) => Promise<boolean>; onBack?: () => void;
}) {
  const [bag, setBag] = useState<Partial<Bag>>({});
  const [busy, setBusy] = useState(false);
  const total = RESOURCES.reduce((n, r) => n + (bag[r] ?? 0), 0);
  return (
    <div className="block">
      <h3>{title}</h3>
      <p className="muted">{hint}</p>
      {RESOURCES.map((r) => {
        const max = Math.max(0, Math.floor(camp.resources[r]));
        return (
          <div key={r} className="troop">
            <Icon name={r} size={40} />
            <div><p><b>{RESOURCE_NAME[r]}</b> <small>có {num(camp.resources[r])}</small></p><Slider value={Math.min(bag[r] ?? 0, max)} max={max} label={RESOURCE_NAME[r]} onChange={(n) => setBag({ ...bag, [r]: n })} /></div>
          </div>
        );
      })}
      {note && total > 0 && <p className="hint">{note(bag)}</p>}
      <div className="row">
        <button className="primary" disabled={total === 0 || busy} onClick={async () => {
          setBusy(true);
          const done = await onSend(Object.fromEntries(Object.entries(bag).filter(([, n]) => n > 0)));
          setBusy(false);
          if (done) { setBag({}); onBack?.(); }
        }}>{action}</button>
        {onBack && <button onClick={onBack}>Quay lại</button>}
      </div>
    </div>
  );
}
