import { useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import { FACTION_NAME, HOME_LAND, LAND_BONUS, ORIGIN, ORIGINS, RESOURCE_NAME, RegisterBody, type Faction, type Origin, type Resource } from "@game/shared";
import { audio } from "../fx/audio.ts";
import { register } from "../net.ts";
import { iconSrc } from "../ui/common.tsx";
import type { SHOTS } from "./Dawn.tsx";
import { reducedMotion } from "./gl.ts";
import { LEADER_OF, LINE_UP, MOTTO } from "./lore.ts";

export type Step = "side" | "name" | "origin" | "enter";
export const SHOT_OF: Record<Step, keyof typeof SHOTS> = { side: "side", name: "name", origin: "name", enter: "enter" };

const ORIGIN_ICON: Record<Origin, string> = { hai_luom: "nghe_hai_luom", don_go: "go", ghe_da: "da", dung_leu: "xay_dung", thay_la: "benh", do_duong: "nghe_do_duong" };
const RESOURCE_ICON: Partial<Record<Resource, string>> = { luong: "luong", go: "go", da: "da", quang: "quang" };
const STEPS = [["side", "Phe", "lien_minh"], ["name", "Tên", "tuong"], ["origin", "Nghề", "nghe_che_tac"]] as const;
const MIN_PASSWORD = 8;
const FIRES = [4, MIN_PASSWORD, 11, 14];
const FIRE_WORD = ["Cần 8 ký tự", "Cần 8 ký tự", "Tạm được", "Chắc", "Rất chắc"];

/** Tia sáng bắn ra từ ô nhập mỗi lần gõ. */
function useStrike(): [ReactNode, () => void] {
  const [hits, setHits] = useState<number[]>([]);
  const next = useRef(0);
  const strike = () => {
    if (reducedMotion()) return;
    const id = next.current++;
    setHits((all) => [...all.slice(-5), id]);
    setTimeout(() => setHits((all) => all.filter((h) => h !== id)), 600);
  };
  return [hits.map((id) => <i key={id} className="strike" style={{ "--goc": `${(id * 47) % 70}deg` } as React.CSSProperties}><b /><b /><b /><b /><b /></i>), strike];
}

function Slot({ icon, label, good, note, children, onType }: { icon: string; label: string; good: boolean; note: string; children: (typed: () => void) => ReactNode; onType: () => void }) {
  const [sparks, strike] = useStrike();
  return (
    <label className={`slot ${good ? "good" : ""}`}>
      <span className="slot-name">{label}</span>
      <span className="slot-box">
        <img src={iconSrc(icon)} alt="" width={84} height={84} />
        {children(() => { strike(); onType(); })}
        <span className="medal" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M5 12.5 10 17.5 19.5 7" /></svg></span>
        {sparks}
      </span>
      <small>{note}</small>
    </label>
  );
}

function Lands({ faction, onPick, onGo }: { faction: Faction; onPick: (faction: Faction) => void; onGo: () => void }) {
  return (
    <fieldset className="lands">
      <legend>Bạn đứng về phe nào?</legend>
      {LINE_UP.map((id, i) => {
        const land = HOME_LAND[id];
        const on = id === faction;
        return (
          <div key={id} className={`land-card ${id} ${on ? "on" : ""}`} style={{ "--i": i } as React.CSSProperties}>
            <label>
              <input type="radio" name="faction" checked={on} onChange={() => onPick(id)} />
              <span className="art"><img src={`/web/ngay_${id}.webp`} alt="" /></span>
              <b>{FACTION_NAME[id]}</b>
            </label>
            <div className="land-more" inert={!on}>
              <q>{MOTTO[id]}</q>
              <p>{land.name}</p>
              <ul>
                <li className="up"><img src={iconSrc(RESOURCE_ICON[land.strong]!)} alt={RESOURCE_NAME[land.strong]} width={84} height={84} />+{LAND_BONUS.strong * 100}%</li>
                <li className="down"><img src={iconSrc(RESOURCE_ICON[land.weak]!)} alt={RESOURCE_NAME[land.weak]} width={84} height={84} />{LAND_BONUS.weak * 100}%</li>
              </ul>
              <button className="primary" type="button" onClick={onGo}>Theo {FACTION_NAME[id]}</button>
            </div>
          </div>
        );
      })}
    </fieldset>
  );
}

export function Join({ faction, onFaction, onStep, onSignedIn }: { faction: Faction; onFaction: (faction: Faction) => void; onStep: (step: Step) => void; onSignedIn: (token: string) => void }) {
  const [step, setStep] = useState<Step>("side");
  const [origin, setOrigin] = useState<Origin>("hai_luom");
  const [name, setName] = useState("");
  const [password, setPassword] = useState("");
  const [shown, setShown] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const go = (next: Step) => { setError(null); setStep(next); onStep(next); scrollTo(0, 0); };
  useEffect(() => { onStep("side"); }, []);

  const person = { name, password, faction, origin, leader: LEADER_OF[faction] };
  const nameCheck = RegisterBody.shape.name.safeParse(name);
  const fires = FIRES.filter((n) => password.length >= n).length;
  const strong = RegisterBody.shape.password.safeParse(password).success;
  const complain = (text: string) => { setError(text); audio.play("loi"); };
  const toOrigin = (event: FormEvent) => {
    event.preventDefault();
    const checked = RegisterBody.safeParse(person);
    if (!checked.success) return complain(checked.error.issues[0]!.message);
    audio.play("nhan_do");
    go("origin");
  };
  const enter = async () => {
    setError(null);
    setBusy(true);
    try {
      const { token } = await register(name, password, { faction, origin, leader: LEADER_OF[faction] });
      audio.play("trieu");
      setStep("enter");
      onStep("enter");
      setTimeout(() => onSignedIn(token), reducedMotion() ? 0 : 1500);
    } catch (cause) {
      complain((cause as Error).message);
      setBusy(false);
    }
  };
  const at = STEPS.findIndex(([id]) => id === step);
  return (
    <main className={`muster ${step} ${faction}`}>
      <nav aria-label="Các bước tạo nhân vật">
        <a className="back" href="#" aria-label="Về trang đầu"><svg viewBox="0 0 24 24"><path d="M15 5 8 12l7 7" /></svg></a>
        <ol>
          {STEPS.map(([id, label, icon], i) => (
            <li key={id} className={i < at ? "done" : i === at ? "now" : ""} aria-current={i === at ? "step" : undefined}>
              <button type="button" disabled={i >= at} onClick={() => go(id)}><img src={iconSrc(icon)} alt="" width={84} height={84} /><span>{label}</span></button>
            </li>
          ))}
        </ol>
        <a className="sign-in" href="#dang-nhap">Đăng nhập</a>
      </nav>

      {step === "side" && <Lands faction={faction} onPick={(id) => { onFaction(id); audio.play("mo"); navigator.vibrate?.(20); }} onGo={() => go("name")} />}

      {step === "name" && (
        <>
          <p className={`banner ${name.trim() ? "named" : ""}`} aria-hidden="true">
            <img src={`/web/ngay_${faction}.webp`} alt="" />
            <span key={name.length}>{name.trim() || "Tên bạn"}</span>
            <small>{FACTION_NAME[faction]}</small>
          </p>
          <form className={`board ${error ? "wrong" : ""}`} onSubmit={toOrigin} noValidate>
            <h1>Người mới ghi danh</h1>
            <Slot icon="tuong" label="Tên trong game" good={nameCheck.success} onType={() => setError(null)}
              note={name && !nameCheck.success ? nameCheck.error.issues[0]!.message : `${[...name].length}/20 ký tự, dùng được dấu và khoảng trắng`}>
              {(typed) => <input value={name} onChange={(e) => { setName(e.target.value); typed(); }} autoComplete="username" maxLength={20} placeholder="Nhập tên của bạn" autoFocus />}
            </Slot>
            <Slot icon="khoa" label="Mật khẩu" good={strong} onType={() => setError(null)} note={password ? FIRE_WORD[fires]! : "Ít nhất 8 ký tự, càng dài lửa càng cao"}>
              {(typed) => (
                <>
                  <input type={shown ? "text" : "password"} value={password} onChange={(e) => { setPassword(e.target.value); typed(); }} autoComplete="new-password" placeholder="Đặt mật khẩu" />
                  <button type="button" className="eye" aria-pressed={shown} aria-label="Hiện mật khẩu" onClick={() => setShown(!shown)}><svg viewBox="0 0 24 24"><path d="M2 12s4-6.5 10-6.5S22 12 22 12s-4 6.5-10 6.5S2 12 2 12Z" /><circle cx="12" cy="12" r="3" />{!shown && <path d="M4 4l16 16" />}</svg></button>
                </>
              )}
            </Slot>
            <div className="fires" aria-hidden="true">{FIRES.map((n, i) => <i key={n} className={i < fires ? "lit" : ""}><b /></i>)}</div>
            {error && <p className="error" role="alert">{error}</p>}
            <button className={`primary ${nameCheck.success && strong ? "ready" : ""}`}>Tiếp tục</button>
          </form>
        </>
      )}

      {step === "origin" && (
        <section className="trades">
          <h1>Trước đây {name.trim()} làm gì?</h1>
          <fieldset disabled={busy}>
            <legend>Nghề cũ</legend>
            {ORIGINS.map((id, i) => (
              <label key={id} style={{ "--i": i } as React.CSSProperties}>
                <input type="radio" name="origin" checked={origin === id} onChange={() => { setOrigin(id); audio.play("mo"); }} />
                <span><img src={iconSrc(ORIGIN_ICON[id])} alt="" width={84} height={84} /><b>{ORIGIN[id].name}</b><small>{ORIGIN[id].perk}</small></span>
              </label>
            ))}
          </fieldset>
          {error && <p className="error" role="alert">{error}</p>}
          <button className="primary ready" type="button" disabled={busy} onClick={() => void enter()}>{busy ? "Đang dựng trại…" : "Vào game"}</button>
        </section>
      )}
    </main>
  );
}
