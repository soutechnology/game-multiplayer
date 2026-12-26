import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import {
  BRANCH, FACTION_NAME, GENERAL, LEADERS, LEADER_NAME, ORIGIN, ORIGINS, RESOURCE_NAME, isRegional, REGIONAL, REGIONAL_TRAINING, SHIP_ROLE_NAME, FLYER_ROLE_NAME, isFlyerRole, isShipRole,
  type AuthResult, type Faction, type General, type Leader, type Origin, type Role, type Troop,
} from "@game/shared";
import { audio } from "../fx/audio.ts";
import { SignedOut, factions, logout, start } from "../net.ts";
import { iconSrc } from "../ui/common.tsx";
import { reducedMotion } from "./gl.ts";
import { startLand } from "./landMotion.ts";
import { SoundToggle } from "./SoundToggle.tsx";
import { CREED, LAND_OF, LEADER_OF, LINE_UP, groundName, strengthOf } from "./lore.ts";

const ORIGIN_ICON: Record<Origin, string> = { hai_luom: "nghe_hai_luom", don_go: "go", ghe_da: "da", dung_leu: "xay_dung", thay_la: "benh", do_duong: "nghe_do_duong" };
const TABS = { dat: "Đất nhà", tuong: "Tướng", quan: "Đạo quân" } as const;
type Tab = keyof typeof TABS;

const roleText = (role: Role) => (isShipRole(role) ? `thuyền ${SHIP_ROLE_NAME[role].toLowerCase()}` : isFlyerRole(role) ? `quân bay ${FLYER_ROLE_NAME[role].toLowerCase()}` : BRANCH[role].name);
const orderText = (g: General) => GENERAL[g].text.replaceAll("{p}", String(Math.round(GENERAL[g].power * 100))).replace("{b} nhịp", `${GENERAL[g].beats} lượt đánh`);

function Bar({ level, of = 5 }: { level: number; of?: number }) {
  return <i className="pips">{Array.from({ length: of }, (_, i) => <i key={i} className={i < level ? "lit" : ""} />)}</i>;
}

function HomeLand({ faction }: { faction: Faction }) {
  const land = LAND_OF[faction];
  const [strong, weak] = [RESOURCE_NAME[land.strong].toLowerCase(), RESOURCE_NAME[land.weak].toLowerCase()];
  return (
    <section className="home-land">
      <h3>Quê nhà: {land.name}</h3>
      <div>
        <ul className="give">
          <li className="pro"><b>Lợi</b><span>Được nhiều {strong} hơn: nơi khác hái 100 thì ở đây {land.gain}.</span></li>
          <li className="con"><b>Hại</b><span>Được ít {weak} hơn: nơi khác hái 100 thì ở đây {land.loss}.</span></li>
          <li className="fit">{CREED[faction].suits}</li>
        </ul>
        <ul className="plenty" aria-label="Quanh nhà dễ kiếm gì">
          {land.plenty.map(({ resource, amount, level, word }) => (
            <li key={resource} className={`muc-${level}`}>
              <img src={iconSrc(resource)} alt="" width={84} height={84} /><b>{RESOURCE_NAME[resource]}{resource === land.strong ? <em className="up">Lợi</em> : resource === land.weak && <em className="down">Hại</em>}</b>
              <i className="bar"><i style={{ "--w": `${Math.min(100, (amount / 62) * 100)}%` } as CSSProperties} /></i><small>{word}</small>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

function TroopNote({ troop }: { troop: Troop }) {
  const { beats, strong } = BRANCH[troop];
  return (
    <div className="note" key={troop}>
      <dl>{strengthOf(troop).map(([name, level]) => <div key={name}><dt>{name}</dt><dd aria-label={`${level} trên 5`}><Bar level={level} /></dd></div>)}</dl>
      {isRegional(troop) ? (
        <p><b>{BRANCH[troop].name}.</b> {REGIONAL[troop].who}. {REGIONAL[troop].trait.replace("Nhịp đầu", "Lượt đánh đầu").replace("nhịp đầu", "lượt đánh đầu")} <em>Luyện được từ Bậc Trại {REGIONAL_TRAINING.marks}. Chỉ phe này có.</em></p>
      ) : (
        <p><b>{BRANCH[troop].name}.</b> Khắc {beats.map(roleText).join(", ")}. Đánh khỏe hơn ở {strong.map(groundName).join(" và ")}. <em>Phe nào cũng luyện được.</em></p>
      )}
    </div>
  );
}

function GeneralNote({ general }: { general: General }) {
  const { name, branch, order } = GENERAL[general];
  return (
    <div className="note" key={general}>
      <p><b>{name}.</b> {branch && <>Dẫn {roleText(branch)} giỏi nhất. </>}Lệnh {order}: {orderText(general)} <em>Phe nào cũng chiêu mộ được.</em></p>
    </div>
  );
}

/** Tranh quê nhà của một phe. Máy chạy nổi thì tranh cử động, không thì đứng yên. */
function Scene({ faction }: { faction: Faction }) {
  const image = useRef<HTMLImageElement>(null);
  const land = useRef<HTMLCanvasElement>(null);
  const air = useRef<HTMLCanvasElement>(null);
  useEffect(() => (reducedMotion() ? undefined : startLand(land.current!, air.current!, image.current!, faction)), [faction]);
  return (
    <div className="scene">
      <picture>
        <source media="(max-width: 1000px)" srcSet={`/web/phe_${faction}_nho.webp`} />
        <img ref={image} src={`/web/phe_${faction}.webp`} alt={`${LEADER_NAME[LEADER_OF[faction]]} đứng trước trại phe ${FACTION_NAME[faction]}`} width={1920} height={1088} />
      </picture>
      <canvas ref={land} className="moving" aria-hidden="true" />
      <canvas ref={air} aria-hidden="true" />
    </div>
  );
}

/** Trang chọn phe, rồi tới tướng và nghề cũ. Mở sau khi tạo tài khoản, và mỗi lần vào lại mà chưa chọn xong. */
export function FactionPage({ token, onStarted, onSignedOut }: { token: string; onStarted: (result: AuthResult) => void; onSignedOut: (reason: string | null) => void }) {
  const [faction, setFaction] = useState<Faction>("lam_uoc");
  const [seen, setSeen] = useState<Troop | General>(LAND_OF.lam_uoc.local);
  const [tab, setTab] = useState<Tab>("dat");
  const [second, setSecond] = useState(false);
  const [leader, setLeader] = useState<Leader>(LEADER_OF.lam_uoc);
  const [origin, setOrigin] = useState<Origin>("hai_luom");
  const [name, setName] = useState("");
  const [closed, setClosed] = useState<readonly Faction[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const land = LAND_OF[faction];
  const full = closed.includes(faction);

  const choose = (next: Faction) => {
    setFaction(next);
    setLeader(LEADER_OF[next]);
    setSeen(tab === "tuong" ? LAND_OF[next].generals[0]! : LAND_OF[next].local);
    setError(null);
  };
  useEffect(() => {
    let gone = false;
    factions(token).then((r) => {
      if (gone) return;
      setName(r.name);
      setClosed(r.closed);
      const open = LINE_UP.find((f) => !r.closed.includes(f));
      if (open && r.closed.includes("lam_uoc")) choose(open);
    }).catch((cause: Error) => { if (gone) return; if (cause instanceof SignedOut) onSignedOut(cause.message); else setError(cause.message); });
    return () => { gone = true; };
  }, [token, onSignedOut]);

  const enter = async () => {
    setError(null);
    setBusy(true);
    try {
      const result = await start(token, { faction, origin, leader });
      audio.play("trieu");
      onStarted(result);
    } catch (cause) {
      if (cause instanceof SignedOut) return onSignedOut(cause.message);
      setError((cause as Error).message);
      audio.play("loi");
      setBusy(false);
      factions(token).then((r) => { setClosed(r.closed); if (r.closed.includes(faction)) setSecond(false); }).catch(() => undefined);
    }
  };
  const pick = (id: Troop | General, image: string, label: string, mark?: ReactNode) => (
    <button key={id} type="button" className="face" aria-pressed={seen === id} onClick={() => { setSeen(id); audio.play("mo"); }}>
      <img src={image} alt="" width={224} height={224} /><b>{label}</b>{mark}
    </button>
  );

  return (
    <main className={`choosing ${faction}`}>
      <Scene key={faction} faction={faction} />
      <h1>{name && <span>{name}, </span>}{second ? "ai đi cùng bạn?" : "bạn theo phe nào?"}</h1>
      <SoundToggle />
      <fieldset className="banners" disabled={second || busy}>
        <legend>Chọn phe</legend>
        {LINE_UP.map((id) => (
          <label key={id} className={`${id} ${closed.includes(id) ? "closed" : ""}`}>
            <input type="radio" name="phe" checked={id === faction} onChange={() => { choose(id); audio.play("mo"); navigator.vibrate?.(20); }} />
            <img src={`/web/huy_hieu_${id}.webp`} alt="" width={262} height={262} /><b>{FACTION_NAME[id]}</b>{closed.includes(id) && <small>Tạm đông</small>}
          </label>
        ))}
      </fieldset>
      <section className={`tablet ${second ? "second" : ""}`} data-tab={tab}>
        <header key={faction}>
          <h2>{FACTION_NAME[faction]}</h2>
          <p>{second ? "Chọn tướng đầu tiên theo bạn, và nghề bạn từng làm." : CREED[faction].call}</p>
        </header>
        {!second ? (
          <>
            <nav aria-label="Thông tin phe">
              {(Object.keys(TABS) as Tab[]).map((id) => (
                <button key={id} type="button" aria-pressed={tab === id} onClick={() => { setTab(id); if (id !== "dat") setSeen(id === "tuong" ? land.generals[0]! : land.local); }}>{TABS[id]}</button>
              ))}
            </nav>
            <HomeLand faction={faction} />
            <section className="people">
              <h3>Tướng cùng quê</h3>
              <div>{land.generals.map((g) => pick(g, `/web/tuong_${g}.webp`, GENERAL[g].name))}</div>
            </section>
            <section className="troops">
              <h3>Quân hợp đất {groundName(land.ground)}</h3>
              <div>{[land.local, ...land.fitting].map((t) => pick(t, `/web/quan_${t}_${faction}.webp`, BRANCH[t].name, t === land.local && <small>Lính riêng</small>))}</div>
            </section>
            {seen in GENERAL ? <GeneralNote general={seen as General} /> : <TroopNote troop={seen as Troop} />}
          </>
        ) : (
          <>
            <fieldset className="leaders" disabled={busy}>
              <legend>Tướng đầu tiên</legend>
              <div>
                {LEADERS.map((id) => (
                  <label key={id} className="face">
                    <input type="radio" name="tuong" checked={leader === id} onChange={() => { setLeader(id); audio.play("mo"); }} />
                    <img src={`/web/tuong_${id}.webp`} alt="" width={224} height={224} /><b>{LEADER_NAME[id]}</b>
                  </label>
                ))}
              </div>
            </fieldset>
            <GeneralNote general={leader} />
            <fieldset className="trades" disabled={busy}>
              <legend>Trước đây bạn làm nghề gì?</legend>
              {ORIGINS.map((id) => (
                <label key={id}>
                  <input type="radio" name="origin" checked={origin === id} onChange={() => { setOrigin(id); audio.play("mo"); }} />
                  <span><img src={iconSrc(ORIGIN_ICON[id])} alt="" width={84} height={84} /><b>{ORIGIN[id].name}</b><small>{ORIGIN[id].perk}</small></span>
                </label>
              ))}
            </fieldset>
          </>
        )}
        {error && <p className="error" role="alert">{error}</p>}
        <footer>
          {second ? <button type="button" className="forge quiet" disabled={busy} onClick={() => { setSecond(false); setError(null); }}>Chọn lại phe</button>
            : <button type="button" className="forge quiet" onClick={() => { void logout(token); onSignedOut(null); }}>Đăng xuất</button>}
          {second ? <button type="button" className="forge" disabled={busy} onClick={() => void enter()}>{busy ? "Đang dựng trại…" : "Vào game"}</button>
            : <button type="button" className="forge" disabled={full} onClick={() => { setSecond(true); audio.play("len_duong"); }}>{full ? "Phe đang đông, chọn phe khác" : `Theo ${FACTION_NAME[faction]}`}</button>}
        </footer>
        {!second && <p className="fair-note">Mỗi phe một lính riêng, sức năm phe gần ngang nhau.</p>}
      </section>
    </main>
  );
}
