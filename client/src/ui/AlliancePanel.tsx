import { useEffect, useState, type ReactNode } from "react";
import {
  ALLIANCE, ALLY_RANKS, FACTION_NAME, GOODS, GOOD_NAME, ALLY_LINE, ALLY_LINES, ALLY_MAX_LEVEL, BRANCH, EMBLEM_COUNT, FLAG, HELP, POINTS, PROFILE, RANK_LEVEL, RANK_NAME, RANK_USE, RESOURCES, RESOURCE_NAME, MERIT, OATH, OATHS, OATH_MAX, gameDay, oathBlocked, oathCap, oathPrice,
  allyPrice, allyLevel, canKick, canPay, canPromote, canRecruit, cssColor, garrisonMax, helpsLeft, toHelp, isOfficer, isWarLand, labelProblem, marksOf, maxFlags,
  type AllyBrief, type AllyListing, type AllyMember, type AllyNews, type AllyState, type Bag, type Goods, type CampState, type FlagView, type PlayerInfo,
} from "@game/shared";
import { Cost, Icon, Progress, Sheet, Slider, duration, num, type Run } from "./common.tsx";
import { SkillHead, SkillStage } from "./SkillStage.tsx";
import { Emblem, EmblemPicker } from "./Emblem.tsx";
import { magnified } from "../show.ts";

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
const TABS: Record<Tab, string> = { chung: "Tổng quan", nguoi: "Thành viên", kho: "Cống hiến", hoc: "Nghiên cứu", luyen: "Kỹ năng", co: "Cột cờ", minh: "Đồng minh", tin: "Tin tức", hoso: "Quản lý" };

interface Props {
  ally: AllyState | null; allies: readonly AllyListing[] | null; flags: ReadonlyMap<string, FlagView>;
  camp: CampState; player: PlayerInfo; now: number; pace: number; run: Run;
  onBrowse: () => void; onShow: (x: number, y: number) => void; onPlant: () => void; onChat: () => void; onClose: () => void;
}

export function AlliancePanel(props: Props) {
  const { ally, onClose } = props;
  return (
    <Sheet title={ally ? `[${ally.tag}] ${ally.name}` : "Liên minh"} icon={ally ? <Emblem emblem={ally.emblem} color={ally.color} /> : <Icon name="lien_minh" size={52} />} onClose={onClose} wide>
      {ally ? <Inside {...props} ally={ally} /> : <Outside {...props} />}
    </Sheet>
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
    <div className="cols">
      <div className="col">
      <p>Cùng liên minh thì được báo ngay khi có người bị đánh, gửi tài nguyên cho nhau, và làm nhanh hơn khi ở trong đất liên minh.</p>
      {allies !== null && (() => {
        const asked = allies.some((a) => a.asked && a.tag.startsWith("LQ") && a.name.startsWith("Làm Quen"));
        return (
          <div className="block">
            <p><b>Mới chơi?</b> Vào liên minh làm quen của phe, không cần Bậc Trại hay tài nguyên.</p>
            <button className="primary" disabled={asked} onClick={async () => { if (await run({ t: "allyStarter" })) onBrowse(); }}>
              {asked ? "Đang chờ duyệt" : "Vào liên minh làm quen"}
            </button>
          </div>
        );
      })()}
      <button onClick={() => setCreating(true)}>Lập liên minh mới</button>
      </div>
      <div className="col">
      <h3>Các liên minh</h3>
      {allies !== null && allies.length > 5 && <label className="field">Tìm theo tên hay ký hiệu<input value={search} onChange={(e) => setSearch(e.target.value)} /></label>}
      {allies === null ? <p className="muted">Đang tải…</p> : allies.length === 0 ? <p className="muted">Chưa có liên minh nào. Hãy là người đầu tiên.</p> : found.length === 0 && <p className="muted">Không có liên minh nào khớp.</p>}
      {found.map((a) => {
        const full = a.members >= ALLIANCE.maxMembers, low = mine < a.minMarks;
        return (
          <article key={a.id} className="ally-card">
            <Emblem emblem={a.emblem} color={a.color} size={52} />
            <div>
              <strong>[{a.tag}] {a.name}</strong>
              <small>{FACTION_NAME[a.faction]}. Minh chủ: {a.leader}. {a.members}/{ALLIANCE.maxMembers} người, lực chiến {magnified(a.power)}</small>
              <small className={low ? "warn" : ""}>{a.open ? "Vào tự do" : "Phải chờ duyệt"}{a.minMarks > 0 && `, từ Bậc Trại ${a.minMarks}`}</small>
              {a.intro && <p>{a.intro}</p>}
            </div>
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
    <form className="block" noValidate onSubmit={(e) => { e.preventDefault(); setTried(true); if (!badName && !badTag && !block) void run({ t: "allyCreate", name: name.trim(), tag: tag.trim(), emblem }); }}>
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

function Inside(props: Props & { ally: AllyState }) {
  const [tab, setTab] = useState<Tab>("chung");
  const { ally } = props;
  const officer = isOfficer(ally.rank);
  const Page = { chung: Overview, nguoi: Members, kho: Contribution, hoc: Studies, luyen: Oaths, co: Flags, minh: Pacts, tin: News, hoso: Manage }[tab];
  return (
    <>
      <div className="tabs" role="tablist">
        {(Object.keys(TABS) as Tab[]).filter((t) => t !== "hoso" || officer).map((t) => (
          <button key={t} role="tab" aria-selected={t === tab} className={t === tab ? "on" : ""} onClick={() => setTab(t)}>
            {TABS[t]}{t === "nguoi" && ally.requests.length > 0 && <i className="count">{ally.requests.length}</i>}
          </button>
        ))}
      </div>
      <div key={tab} className="tab-page"><Page onBack={() => setTab("chung")} {...props} /></div>
    </>
  );
}

type PageProps = Props & { ally: AllyState };

function Overview({ ally, player, camp, pace, now, run, onShow, onChat }: PageProps) {
  const waiting = toHelp(ally, now);
  const me = ally.members.find((m) => m.id === player.id);
  const boosts = ALLY_LINES.filter((l) => l !== "cam_co" && l !== "cap" && ally.levels[l]);
  const leader = ally.members.find((m) => m.rank === "chu");
  const top = ally.members.filter((m) => m.weekGiven || m.weekHelped).sort((a, b) => b.weekGiven - a.weekGiven || b.weekHelped - a.weekHelped).slice(0, 3);
  const stats: [string, string][] = [
    ["Lực chiến", magnified(ally.power)],
    ["Thành viên", `${ally.members.length}/${ALLIANCE.maxMembers}`],
    ["Đang chơi", num(ally.members.filter((m) => m.online).length)],
    ["Đất giữ", `${num(ally.tiles)} ô`],
  ];
  return (
    <div className="block luoi">
      <div className="ally-banner" style={{ borderColor: cssColor(ally.color) }}>
        <Emblem emblem={ally.emblem} color={ally.color} size={88} />
        <div>
          <h3>{ally.name}</h3>
          <small>Liên minh cấp {allyLevel(ally.levels)}. Minh chủ: {leader?.name}. Bạn là {RANK_NAME[ally.rank]}.</small>
          {ally.intro && <p>{ally.intro}</p>}
        </div>
        <dl className="stats">{stats.map(([name, value]) => <div key={name}><dt>{name}</dt><dd>{value}</dd></div>)}</dl>
      </div>
      <div className="ally-notice">
        <strong>Thông báo</strong>
        <p>{ally.notice || <span className="muted">Chưa có thông báo nào. {isOfficer(ally.rank) && "Viết ở mục Quản lý."}</span>}</p>
      </div>
      <div className="row">
        <button className="primary" disabled={waiting === 0} onClick={() => run({ t: "allyHelp" })}>
          <Icon name="lien_minh" />{waiting ? `Giúp hết (${waiting})` : "Chưa có việc cần giúp"}
        </button>
        <button onClick={onChat}><Icon name="chat" />Chat liên minh</button>
      </div>
      {waiting > 0 && <p className="muted">Mỗi việc nhanh thêm {percent(HELP.share)}. Còn được điểm nghề cho {Math.max(0, helpsLeft(camp, pace))} việc hôm nay.</p>}
      <p className={`outlook ${me?.inLand ? "good" : "mid"}`}>
        {me?.inLand
          ? boosts.length ? `Trại bạn nằm trong đất liên minh: ${boosts.map((l) => `${{ khai_thac: "thu thập", nghien_cuu: "học", luyen_binh: "luyện lính" }[l as "khai_thac"]} nhanh hơn ${percent(ally.levels[l] * ALLY_LINE[l].step)}`).join(", ")}.` : "Trại bạn nằm trong đất liên minh. Minh chủ nâng nghiên cứu thì bạn được làm nhanh hơn."
          : "Trại bạn đang ở ngoài đất liên minh nên chưa được làm nhanh hơn. Hãy bấm vào một chỗ trống trong đất liên minh trên bản đồ để dời trại tới."}
      </p>
      {ally.incoming.map((a) => (
        <div key={a.id} className="job"><div className="job-head"><strong>{a.from} gửi {listBag(a.bag)}</strong><span>Còn {duration((a.arriveAt - now) / 1000)}</span></div></div>
      ))}
      <div>
        <h3>Góp sức nhiều nhất tuần này</h3>
        {top.length === 0 && <p className="muted">Tuần này chưa ai góp hay giúp.</p>}
        {top.map((m, i) => <div key={m.id} className="line"><b className={`ally-place p${i + 1}`}>{i + 1}</b><div><strong>{m.name}</strong><small>Góp {num(m.weekGiven)}, giúp {num(m.weekHelped)} việc</small></div></div>)}
      </div>
      <div>
        <h3>Tin mới</h3>
        {ally.news.length === 0 && <p className="muted">Chưa có tin gì.</p>}
        {ally.news.slice(0, 3).map((n) => <NewsItem key={n.id} n={n} onShow={onShow} />)}
      </div>
    </div>
  );
}

function Pacts({ ally, now, run }: PageProps) {
  const { pact } = ally;
  const officer = isOfficer(ally.rank);
  const name = (a: AllyBrief) => <><AllyTag ally={a} /> {a.name} · {FACTION_NAME[a.faction]}</>;
  const left = (at: number) => duration(Math.max(0, at - now) / 1000);
  return (
    <div className="cols">
      <div className="col">
        <h3>Đồng minh ({pact.allies.length}/{ALLIANCE.pact.max})</h3>
        <p className="muted">Đồng minh không đánh được nhau, qua được ải của nhau và cùng công, cùng thủ ải.</p>
        {pact.allies.length === 0 && <p>Chưa có đồng minh nào.</p>}
        {pact.allies.map((a) => <p key={a.id}>{name(a)}{a.leaveAt !== null && <span className="warn"> · rời khối sau {left(a.leaveAt)}</span>}</p>)}
        {pact.leaveAt !== null && <p className="warn">Liên minh bạn rời khối sau {left(pact.leaveAt)}.</p>}
        {officer && pact.allies.length > 0 && pact.leaveAt === null && <Confirm text={`Rời khối đồng minh (báo trước ${ALLIANCE.pact.noticeHours} giờ)`} onYes={() => run({ t: "allyPactLeave" })} />}
      </div>
      {officer && <div className="col">
        {pact.offers.length > 0 && <h3>Lời mời</h3>}
        {pact.offers.map((a) => <p key={a.id}>{name(a)} <button className="primary" onClick={() => run({ t: "allyPactAnswer", ally: a.id, accept: true })}>Đồng ý</button> <button onClick={() => run({ t: "allyPactAnswer", ally: a.id, accept: false })}>Từ chối</button></p>)}
        <h3>Mời kết đồng minh</h3>
        {pact.sent.map((a) => <p key={a.id}>{name(a)} <span className="muted">đang chờ trả lời</span></p>)}
        {pact.others.map((a) => <p key={a.id}>{name(a)} <button onClick={() => run({ t: "allyPactOffer", ally: a.id })}>Mời</button></p>)}
      </div>}
    </div>
  );
}

function NewsItem({ n, onShow }: { n: AllyNews; onShow: Props["onShow"] }) {
  return (
    <article className={`report ${n.kind === "alarm" || n.kind === "burning" || n.kind === "lost" ? "lost" : n.kind === "text" ? "" : "won"}`}>
      <header><span>{newsText(n)}</span><time>{time.format(n.at)}</time></header>
      {"x" in n && n.x !== undefined && n.y !== undefined && <button className="link" onClick={() => onShow(n.x!, n.y!)}>Xem trên bản đồ</button>}
    </article>
  );
}

function News({ ally, onShow }: PageProps) {
  return (
    <div className="block">
      {ally.news.length === 0 && <p className="muted">Chưa có tin gì. Khi có người bị đánh hoặc cờ bị đốt, cả liên minh sẽ thấy ở đây.</p>}
      {ally.news.map((n) => <NewsItem key={n.id} n={n} onShow={onShow} />)}
    </div>
  );
}

const seen = (m: AllyMember, now: number) => m.online ? "đang chơi" : `vắng ${now - m.seenAt < 3_600_000 ? "dưới 1 giờ" : now - m.seenAt < 86_400_000 ? `${Math.floor((now - m.seenAt) / 3_600_000)} giờ` : `${Math.floor((now - m.seenAt) / 86_400_000)} ngày`}`;

function Members({ ally, player, camp, now, run, onShow }: PageProps) {
  const [opened, setOpened] = useState<string | null>(null);
  const [aiding, setAiding] = useState<AllyMember | null>(null);
  if (aiding) {
    return <AidForm ally={ally} camp={camp} to={aiding} run={run} onBack={() => setAiding(null)} />;
  }
  return (
    <div className="block">
      {canRecruit(ally.rank) && ally.requests.length > 0 && (
        <>
          <h3>Đang xin vào</h3>
          {ally.requests.map((r) => (
            <div key={r.id} className="line">
              <div><strong>{r.name}</strong><small>Bậc Trại {r.marks}</small></div>
              <button className="primary" onClick={() => run({ t: "allyAnswer", player: r.id, accept: true })}>Nhận</button>
              <button onClick={() => run({ t: "allyAnswer", player: r.id, accept: false })}>Từ chối</button>
            </div>
          ))}
        </>
      )}
      {ALLY_RANKS.map((rank) => {
        const group = ally.members.filter((m) => m.rank === rank).sort((a, b) => Number(b.online) - Number(a.online) || b.power - a.power);
        if (!group.length) return null;
        return (
          <section key={rank} className="rank-group">
            <header><h3>{RANK_NAME[rank]}</h3><span>{group.length} người</span></header>
            <p className="muted">{RANK_USE[rank]}</p>
            {group.map((m) => (
              <div key={m.id} className="member">
                <button className="line" aria-expanded={opened === m.id} onClick={() => setOpened(opened === m.id ? null : m.id)}>
                  <i className={m.online ? "online" : "away"} title={m.online ? "Đang chơi" : "Không trực tuyến"} />
                  <span><strong>{m.name}{m.id === player.id && " (bạn)"}</strong><small>Bậc Trại {m.marks}, {seen(m, now)}{!m.inLand && ", ngoài đất"}</small></span>
                  <span className="ally-figure"><strong>{magnified(m.power)}</strong><small>lực chiến</small></span>
                </button>
                {opened === m.id && (
                  <>
                    <p className="muted">Đã góp {num(m.given)}, giúp {num(m.helped)} việc. {m.inLand ? "Trại trong đất liên minh." : "Trại ngoài đất liên minh."}</p>
                    <div className="row">
                      <button onClick={() => onShow(ally.camps[m.id]!.x, ally.camps[m.id]!.y)}>Xem trại</button>
                      {m.id !== player.id && <button className="primary" onClick={() => setAiding(m)}>Gửi tài nguyên</button>}
                      {m.id !== player.id && ALLY_RANKS.filter((to) => to !== "chu" && to !== m.rank && canPromote(ally.rank, m.rank, to)).map((to) => (
                        <button key={to} onClick={() => run({ t: "allyRank", player: m.id, rank: to })}>{RANK_LEVEL[to] > RANK_LEVEL[m.rank] ? "Phong" : "Hạ xuống"} {RANK_NAME[to]}</button>
                      ))}
                      {m.id !== player.id && ally.rank === "chu" && <Confirm text="Giao quyền minh chủ" onYes={() => run({ t: "allyRank", player: m.id, rank: "chu" })} />}
                      {m.id !== player.id && canKick(ally.rank, m.rank) && <Confirm text="Mời ra" onYes={() => run({ t: "allyKick", player: m.id })} />}
                    </div>
                  </>
                )}
              </div>
            ))}
          </section>
        );
      })}
      <Confirm text={ally.members.length === 1 ? "Giải tán liên minh" : "Rời liên minh"} onYes={() => run({ t: "allyLeave" })} />
      {ally.members.length === 1 && <p className="muted">Bạn là người cuối cùng. Rời đi thì liên minh mất, cả cờ và kho chung.</p>}
    </div>
  );
}

function Contribution({ ally, player, camp, run }: PageProps) {
  const [all, setAll] = useState(false);
  const value = (m: AllyMember) => (all ? [m.given, m.helped] : [m.weekGiven, m.weekHelped]) as [number, number];
  const board = [...ally.members].sort((a, b) => value(b)[0] - value(a)[0] || value(b)[1] - value(a)[1]);
  return (
    <div className="cols">
      <div className="col">
        <h3>Kho chung</h3>
        <p>Dùng để nghiên cứu và cắm cờ. Tài nguyên góp vào không rút ra được.</p>
        <ul className="cost">{RESOURCES.map((r) => <li key={r} aria-label={RESOURCE_NAME[r]}><Icon name={r} size={24} />{num(ally.treasury[r])}</li>)}</ul>
        <BagForm camp={camp} limit={Infinity} title="Góp vào kho" action="Góp" hint="Góp bao nhiêu tùy lòng hảo tâm, không giới hạn mỗi ngày." onSend={(bag) => run({ t: "allyGive", bag })} />
      </div>
      <div className="col">
        <h3>Bảng cống hiến</h3>
        <div className="row">
          <button className={all ? "" : "primary"} aria-pressed={!all} onClick={() => setAll(false)}>Tuần này</button>
          <button className={all ? "primary" : ""} aria-pressed={all} onClick={() => setAll(true)}>Từ trước tới nay</button>
        </div>
        {!all && <p className="muted">Tính lại lúc 22 giờ tối Chủ nhật.</p>}
        {board.map((m, i) => (
          <div key={m.id} className={`line ${m.id === player.id ? "me" : ""}`}>
            <b className={`ally-place p${i + 1}`}>{i + 1}</b>
            <div><strong>{m.name}</strong><small>{RANK_NAME[m.rank]}</small></div>
            <span className="ally-figure"><strong>{num(value(m)[0])}</strong><small>giúp {num(value(m)[1])}</small></span>
          </div>
        ))}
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
    <div className="cols">
      <form className="col" noValidate onSubmit={(e) => { e.preventDefault(); void run({ t: "allyProfile", notice: notice.trim(), intro: intro.trim(), minMarks: marks }); }}>
        <label className="field">Thông báo cho thành viên<textarea rows={4} value={notice} onChange={(e) => setNotice(e.target.value)} />{count(notice, PROFILE.notice)}</label>
        <label className="field">Giới thiệu, người ngoài đọc được<textarea rows={2} value={intro} onChange={(e) => setIntro(e.target.value)} />{count(intro, PROFILE.intro)}</label>
        <label className="field">Bậc Trại tối thiểu để vào, 0 là không đòi<input type="number" inputMode="numeric" value={minMarks} onChange={(e) => setMinMarks(e.target.value)} />{badMarks && <small className="warn" role="alert">{badMarks}</small>}</label>
        <button className="primary" disabled={!changed || badMarks !== null || over(notice, PROFILE.notice) || over(intro, PROFILE.intro)}>{changed ? "Lưu hồ sơ" : "Đã lưu"}</button>
      </form>
      <div className="col">
        <h3>Cách vào liên minh</h3>
        <p>{ally.open ? "Phe nào cũng vào được." : "Người mới phải chờ Trưởng lão trở lên duyệt."}</p>
        <button onClick={() => run({ t: "allyOpen", open: !ally.open })}>{ally.open ? "Chuyển sang phải duyệt" : "Cho vào tự do"}</button>
        <h3>Huy hiệu</h3>
        <EmblemPicker value={ally.emblem} color={ally.color} onChange={(emblem) => void run({ t: "allyProfile", emblem })} />
      </div>
    </div>
  );
}

function Studies({ ally, now, pace, run }: PageProps) {
  const { study } = ally;
  return (
    <div className="block luoi">
      {study && (
        <div className="job">
          <div className="job-head"><strong>Đang nghiên cứu {ALLY_LINE[study.line].name}</strong><span>Còn {duration((study.endAt - now) / 1000)}</span></div>
          <Progress share={(now - study.startAt) / (study.endAt - study.startAt)} />
        </div>
      )}
      {ally.rank !== "chu" && <p className="muted">Chỉ Minh chủ mới chọn được nghiên cứu. Bạn giúp bằng cách góp vào kho chung.</p>}
      {ALLY_LINES.map((line) => {
        const { name, use, step } = ALLY_LINE[line];
        const level = ally.levels[line];
        const show = (n: number) => {
          const next = { ...ally.levels, [line]: n };
          if (line === "cap") return `liên minh cấp ${allyLevel(next)}: ${maxFlags(next)} cột cờ, mỗi thành chứa ${garrisonMax(next)} đạo`;
          return line === "cam_co" ? `${maxFlags(next)} cột cờ` : `nhanh hơn ${percent(n * step)}`;
        };
        const { cost, seconds } = allyPrice(level + 1);
        const short = RESOURCES.some((r) => ally.treasury[r] < (cost[r] ?? 0));
        return (
          <div key={line} className="study">
            <h3>{name}, cấp {level}</h3>
            <p>{use}. Đang {show(level)}{level < ALLY_MAX_LEVEL && `, cấp sau ${show(level + 1)}`}.</p>
            {level >= ALLY_MAX_LEVEL ? <p className="muted">Đã hết cấp.</p> : (
              <>
                <TreasuryCost cost={cost} ally={ally} seconds={seconds / pace} />
                {ally.rank === "chu" && <button className="primary" disabled={study !== null || short} onClick={() => run({ t: "allyStudy", line })}>{study ? "Đang nghiên cứu thứ khác" : short ? "Kho chung chưa đủ" : "Nghiên cứu"}</button>}
              </>
            )}
          </div>
        );
      })}
    </div>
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

function Flags({ ally, flags, now, onShow, onPlant, pace }: PageProps) {
  const own = [...flags.values()].filter((f) => f.ally.id === ally.id);
  const max = maxFlags(ally.levels);
  return (
    <div className="cols">
      <div className="col">
      <p>Mỗi cột cờ giữ đất quanh nó {FLAG.radius} ô. Cột mới phải cách một cột đang giữ đất không quá {FLAG.link} ô, nên đất nở dần ra. Mất một cột thì những cột đứt khỏi gốc cũng thôi giữ đất.</p>
      <p>Ở vùng giữa, phe khác đem quân tới đốt cờ trong {duration(FLAG.burnSeconds / pace)} thì cờ mất và chỗ đó thuộc về họ. Cờ ở vùng rìa thì an toàn.</p>
      <p className="gain"><span>Cấp liên minh</span><span>{allyLevel(ally.levels)}</span></p>
      <p className="gain"><span>Cột cờ</span><span>{ally.flagCount} / {max}</span></p>
      <p className="gain"><span>Đất đang giữ</span><span>{num(ally.tiles)} ô</span></p>
      <p className="muted">Đất hai liên minh chồng nhau thì thuộc về bên cắm cờ trước. Thành viên khai thác trên đất mình thì kho chung được thêm {percent(ally.share)}.</p>
      {ally.flagCount < max && (!isOfficer(ally.rank) ? <p className="muted">Minh chủ và Phó minh chủ mới cắm được cờ.</p> : (
        <>
          <p className="gain"><span>Giá cột kế tiếp, trả từ kho chung</span><span>{ally.flagCount === 0 ? "miễn phí" : listBag(flagPrice(ally.flagCount))}</span></p>
          <button className="primary" onClick={onPlant}>Chọn chỗ cắm cờ trên bản đồ</button>
        </>
      ))}
      </div>
      <div className="col">
      {ally.ruins.map((r) => (
        <div key={`${r.x},${r.y}`} className="line">
          <div><strong>Nền cờ vừa chiếm được</strong><small>Giữ chỗ cho liên minh mình thêm {duration((r.until - now) / 1000)}</small></div>
          <button className="primary" onClick={() => onShow(r.x, r.y)}>Tới dựng cờ</button>
        </div>
      ))}
      {ally.flagCount > own.length && <p className="muted">{ally.flagCount - own.length} cột cờ nữa nằm ở chỗ bạn chưa mở mây.</p>}
      {own.map((f) => (
        <div key={f.id} className="line">
          <div><strong>{f.first ? "Cột gốc" : "Cột cờ"} ({f.x}, {f.y})</strong><small className={f.state === "burning" || f.state === "cut" ? "warn" : ""}>{isWarLand(f.x, f.y) ? "Vùng giữa" : "Vùng an toàn"}, {FLAG_STATE[f.state]}{f.until && `, còn ${duration((f.until - now) / 1000)}`}</small></div>
          <button onClick={() => onShow(f.x, f.y)}>Xem</button>
        </div>
      ))}
      </div>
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
export function AidForm({ ally: { aidRules: { trips, fee, marks } }, camp, to, run, onBack }: { ally: AllyState; camp: CampState; to: AllyMember; run: Run; onBack: () => void }) {
  const blocked = trips === 0 ? "Máy chủ này đang tắt viện trợ." : marksOf(camp) < marks ? `Từ Bậc Trại ${marks} mới gửi viện trợ được. Bạn đang ở Bậc Trại ${marksOf(camp)}.` : null;
  if (blocked) return <div className="block"><p className="warn">{blocked}</p><button onClick={onBack}>Quay lại</button></div>;
  return (
    <BagForm
      camp={camp} limit={Infinity} title={`Gửi tài nguyên cho ${to.name}`} action="Gửi đi"
      hint={`Dọc đường hao ${(fee * 100).toLocaleString("vi-VN", { maximumFractionDigits: 1 })}%. Mỗi người nhận được tối đa ${trips.toLocaleString("vi-VN")} chuyến mỗi ngày.`}
      onSend={(bag) => run({ t: "allyAid", player: to.id, bag })} onBack={onBack}
    />
  );
}

export function BagForm({ camp, limit, title, hint, action, onSend, onBack }: {
  camp: CampState; limit: number; title: string; hint: string; action: string; onSend: (bag: Partial<Bag>) => Promise<boolean>; onBack?: () => void;
}) {
  const [bag, setBag] = useState<Partial<Bag>>({});
  const [busy, setBusy] = useState(false);
  const used = RESOURCES.reduce((n, r) => n + (bag[r] ?? 0) * POINTS[r], 0);
  const total = RESOURCES.reduce((n, r) => n + (bag[r] ?? 0), 0);
  return (
    <div className="block">
      <h3>{title}</h3>
      <p className="muted">{hint}</p>
      {RESOURCES.map((r) => {
        const max = Math.max(0, Math.floor(Math.min(camp.resources[r], (bag[r] ?? 0) + (limit - used) / POINTS[r])));
        return (
          <div key={r} className="troop">
            <Icon name={r} size={40} />
            <div><p><b>{RESOURCE_NAME[r]}</b> <small>có {num(camp.resources[r])}</small></p><Slider value={Math.min(bag[r] ?? 0, max)} max={max} label={RESOURCE_NAME[r]} onChange={(n) => setBag({ ...bag, [r]: n })} /></div>
          </div>
        );
      })}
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
