import { useEffect, useState, type ReactNode } from "react";
import {
  ALLIANCE, ALLY_COLORS, GOODS, GOOD_NAME, ALLY_LINE, ALLY_LINES, ALLY_MAX_LEVEL, BRANCH, FLAG, HELP, POINTS, RANK_NAME, RESOURCES, RESOURCE_NAME,
  allyPrice, allyLevel, canPay, garrisonMax, helpsLeft, isWarLand, marksOf, maxFlags,
  type AllyBrief, type AllyListing, type AllyMember, type AllyNews, type AllyState, type Bag, type Goods, type CampState, type FlagView, type PlayerInfo,
} from "@game/shared";
import { Cost, Icon, Progress, Sheet, Slider, duration, num, type Run } from "./common.tsx";

export const cssColor = (index: number) => `#${ALLY_COLORS[index]!.toString(16).padStart(6, "0")}`;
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

type Tab = "chung" | "nguoi" | "kho" | "hoc" | "co";
const TABS: Record<Tab, string> = { chung: "Tin tức", nguoi: "Thành viên", kho: "Kho chung", hoc: "Nghiên cứu", co: "Cột cờ" };

interface Props {
  ally: AllyState | null; allies: readonly AllyListing[] | null; flags: ReadonlyMap<string, FlagView>;
  camp: CampState; player: PlayerInfo; now: number; pace: number; run: Run;
  onBrowse: () => void; onShow: (x: number, y: number) => void; onPlant: () => void; onClose: () => void;
}

export function AlliancePanel(props: Props) {
  const { ally, onClose } = props;
  return (
    <Sheet title={ally ? ally.name : "Liên minh"} icon={ally ? <AllyTag ally={ally} /> : <Icon name="lien_minh" size={52} />} onClose={onClose} wide>
      {ally ? <Inside {...props} ally={ally} /> : <Outside {...props} />}
    </Sheet>
  );
}

// ------------------------------------------------------------------ Chưa có liên minh

function Outside({ allies, camp, run, onBrowse }: Props) {
  const [creating, setCreating] = useState(false);
  useEffect(onBrowse, [onBrowse]);
  if (creating) return <Create camp={camp} run={run} onBack={() => setCreating(false)} />;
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
      <h3>Liên minh trong phe của bạn</h3>
      {allies === null ? <p className="muted">Đang tải…</p> : allies.length === 0 && <p className="muted">Phe bạn chưa có liên minh nào. Hãy là người đầu tiên.</p>}
      {allies?.map((a) => (
        <div key={a.id} className="line">
          <AllyTag ally={a} />
          <div><strong>{a.name}</strong><small>{a.members}/{ALLIANCE.maxMembers} người, {a.open ? "vào tự do" : "phải chờ duyệt"}</small></div>
          <button disabled={a.asked || a.members >= ALLIANCE.maxMembers} onClick={async () => { if (await run({ t: "allyJoin", ally: a.id })) onBrowse(); }}>
            {a.asked ? "Đang chờ duyệt" : a.members >= ALLIANCE.maxMembers ? "Đã đủ người" : a.open ? "Vào" : "Xin vào"}
          </button>
        </div>
      ))}
      </div>
    </div>
  );
}

function Create({ camp, run, onBack }: { camp: CampState; run: Run; onBack: () => void }) {
  const [name, setName] = useState("");
  const [tag, setTag] = useState("");
  const [color, setColor] = useState(0);
  const { marks, cost } = ALLIANCE.create;
  const block = marksOf(camp) < marks ? `Cần Bậc Trại ${marks}.` : canPay(camp, cost) ? null : "Chưa đủ tài nguyên.";
  return (
    <form className="block" onSubmit={(e) => { e.preventDefault(); void run({ t: "allyCreate", name: name.trim(), tag: tag.trim(), color }); }}>
      <label className="field">Tên liên minh<input value={name} onChange={(e) => setName(e.target.value)} minLength={3} maxLength={24} required pattern="[\p{L}\p{M}\p{N}_ ]+" title="Chỉ gồm chữ, số, dấu cách" /></label>
      <label className="field">Ký hiệu, 2 đến 4 ký tự<input value={tag} onChange={(e) => setTag(e.target.value.toUpperCase())} minLength={2} maxLength={4} required pattern="[\p{L}\p{M}\p{N}_ ]+" title="Chỉ gồm chữ và số" /></label>
      <fieldset className="swatches" aria-label="Màu cờ">
        {ALLY_COLORS.map((_, i) => <button key={i} type="button" className={i === color ? "on" : ""} style={{ background: cssColor(i) }} onClick={() => setColor(i)} aria-label={`Màu ${i + 1}`} aria-pressed={i === color} />)}
      </fieldset>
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
  const Page = { chung: News, nguoi: Members, kho: Treasury, hoc: Studies, co: Flags }[tab];
  return (
    <>
      <div className="tabs" role="tablist">
        {(Object.keys(TABS) as Tab[]).map((t) => (
          <button key={t} role="tab" aria-selected={t === tab} className={t === tab ? "on" : ""} onClick={() => setTab(t)}>
            {TABS[t]}{t === "nguoi" && ally.requests.length > 0 && ` (${ally.requests.length} chờ)`}
          </button>
        ))}
      </div>
      <div key={tab} className="tab-page"><Page {...props} /></div>
    </>
  );
}

type PageProps = Props & { ally: AllyState };

function News({ ally, player, camp, now, pace, run, onShow }: PageProps) {
  const me = ally.members.find((m) => m.id === player.id);
  const boosts = ALLY_LINES.filter((l) => l !== "cam_co" && l !== "cap" && ally.levels[l]);
  return (
    <div className="block luoi">
      <p className={`outlook ${me?.inLand ? "good" : "mid"}`}>
        {me?.inLand
          ? boosts.length ? `Trại bạn nằm trong đất liên minh: ${boosts.map((l) => `${{ khai_thac: "thu thập", nghien_cuu: "học", luyen_binh: "luyện lính" }[l as "khai_thac"]} nhanh hơn ${percent(ally.levels[l] * ALLY_LINE[l].step)}`).join(", ")}.` : "Trại bạn nằm trong đất liên minh. Chủ liên minh nâng nghiên cứu thì bạn được làm nhanh hơn."
          : "Trại bạn đang ở ngoài đất liên minh nên chưa được làm nhanh hơn. Hãy bấm vào một chỗ trống trong đất liên minh trên bản đồ để dời trại tới."}
      </p>
      {ally.toHelp > 0 && (
        <div className="job">
          <div className="job-head"><strong>Đồng minh đang có {ally.toHelp} việc cần giúp</strong><span>Còn được điểm {Math.max(0, helpsLeft(camp, pace))} việc hôm nay</span></div>
          <p className="muted">Mỗi việc nhanh thêm {percent(HELP.share)}, ít nhất {HELP.leastSeconds} giây. Bạn được điểm nghề Quây quần.</p>
          <button className="primary" onClick={() => run({ t: "allyHelp" })}><Icon name="lien_minh" />Giúp hết</button>
        </div>
      )}
      {ally.incoming.map((a) => (
        <div key={a.id} className="job"><div className="job-head"><strong>{a.from} gửi {listBag(a.bag)}</strong><span>Còn {duration((a.arriveAt - now) / 1000)}</span></div></div>
      ))}
      {ally.news.length === 0 && <p className="muted">Chưa có tin gì. Khi có người bị đánh hoặc cờ bị đốt, cả liên minh sẽ thấy ở đây.</p>}
      {ally.news.map((n) => (
        <article key={n.id} className={`report ${n.kind === "alarm" || n.kind === "burning" || n.kind === "lost" ? "lost" : n.kind === "text" ? "" : "won"}`}>
          <header><span>{newsText(n)}</span><time>{time.format(n.at)}</time></header>
          {"x" in n && n.x !== undefined && n.y !== undefined && <button className="link" onClick={() => onShow(n.x!, n.y!)}>Xem trên bản đồ</button>}
        </article>
      ))}
    </div>
  );
}

function Members({ ally, player, camp, run, onShow }: PageProps) {
  const [opened, setOpened] = useState<string | null>(null);
  const [aiding, setAiding] = useState<AllyMember | null>(null);
  const officer = ally.rank !== "thanh_vien";
  const order = { chu: 0, pho: 1, thanh_vien: 2 };
  if (aiding) {
    return <AidForm ally={ally} camp={camp} to={aiding} run={run} onBack={() => setAiding(null)} />;
  }
  return (
    <div className="block luoi">
      {officer && ally.requests.map((r) => (
        <div key={r.id} className="line">
          <div><strong>{r.name}</strong><small>Bậc Trại {r.marks}, xin vào</small></div>
          <button className="primary" onClick={() => run({ t: "allyAnswer", player: r.id, accept: true })}>Nhận</button>
          <button onClick={() => run({ t: "allyAnswer", player: r.id, accept: false })}>Từ chối</button>
        </div>
      ))}
      <p className="muted">{ally.members.length}/{ALLIANCE.maxMembers} người, {ally.members.filter((m) => m.online).length} đang chơi. {ally.open ? "Ai cùng phe cũng vào được." : "Người mới phải chờ duyệt."}</p>
      {officer && <button onClick={() => run({ t: "allyOpen", open: !ally.open })}>{ally.open ? "Chuyển sang phải duyệt" : "Cho vào tự do"}</button>}
      {[...ally.members].sort((a, b) => order[a.rank] - order[b.rank] || Number(b.online) - Number(a.online) || b.given - a.given).map((m) => (
        <div key={m.id} className="member">
          <button className="line" aria-expanded={opened === m.id} onClick={() => setOpened(opened === m.id ? null : m.id)}>
            <i className={m.online ? "online" : "away"} title={m.online ? "Đang chơi" : "Không trực tuyến"} />
            <span><strong>{m.name}</strong><small>{RANK_NAME[m.rank]}, Bậc Trại {m.marks}, {m.inLand ? "trong đất liên minh" : "ngoài đất liên minh"}</small></span>
            <small>góp {num(m.given)}</small>
          </button>
          {opened === m.id && (
            <div className="row">
              <button onClick={() => onShow(m.camp.x, m.camp.y)}>Xem trại</button>
              {m.id !== player.id && <button className="primary" onClick={() => setAiding(m)}>Gửi tài nguyên</button>}
              {m.id !== player.id && ally.rank === "chu" && (
                <>
                  <button onClick={() => run({ t: "allyRank", player: m.id, rank: m.rank === "pho" ? "thanh_vien" : "pho" })}>{m.rank === "pho" ? "Thôi làm phó" : "Cho làm phó"}</button>
                  <Confirm text="Giao quyền chủ" onYes={() => run({ t: "allyRank", player: m.id, rank: "chu" })} />
                </>
              )}
              {m.id !== player.id && (ally.rank === "chu" || (ally.rank === "pho" && m.rank === "thanh_vien")) && <Confirm text="Mời ra" onYes={() => run({ t: "allyKick", player: m.id })} />}
            </div>
          )}
        </div>
      ))}
      <Confirm text={ally.members.length === 1 ? "Giải tán liên minh" : "Rời liên minh"} onYes={() => run({ t: "allyLeave" })} />
      {ally.members.length === 1 && <p className="muted">Bạn là người cuối cùng. Rời đi thì liên minh mất, cả cờ và kho chung.</p>}
    </div>
  );
}

function Treasury({ ally, camp, run }: PageProps) {
  return (
    <div className="cols">
      <div className="col">
      <p>Kho chung dùng để nghiên cứu và cắm cờ. Tài nguyên góp vào không rút ra được.</p>
      <ul className="cost">{RESOURCES.map((r) => <li key={r} aria-label={RESOURCE_NAME[r]}><Icon name={r} size={24} />{num(ally.treasury[r])}</li>)}</ul>
      </div>
      <BagForm camp={camp} limit={ally.giveLeft} title="Góp vào kho" action="Góp" hint={`Mỗi ngày góp được tối đa ${ALLIANCE.giveTrips} chuyến, tính lại lúc 5 giờ sáng.`} onSend={(bag) => run({ t: "allyGive", bag })} />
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
      {ally.rank !== "chu" && <p className="muted">Chỉ chủ liên minh mới chọn được nghiên cứu. Bạn giúp bằng cách góp vào kho chung.</p>}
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
      <p className="gain"><span>Cột cờ</span><span>{own.length} / {max}</span></p>
      <p className="gain"><span>Đất đang giữ</span><span>{num(ally.tiles)} ô</span></p>
      <p className="muted">Đất hai liên minh chồng nhau thì thuộc về bên cắm cờ trước. Thành viên khai thác trên đất mình thì kho chung được thêm {percent(ally.share)}.</p>
      {own.length < max && (ally.rank === "thanh_vien" ? <p className="muted">Chủ liên minh và phó mới cắm được cờ.</p> : (
        <>
          <p className="gain"><span>Giá cột kế tiếp, trả từ kho chung</span><span>{own.length === 0 ? "miễn phí" : listBag(flagPrice(own.length))}</span></p>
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
