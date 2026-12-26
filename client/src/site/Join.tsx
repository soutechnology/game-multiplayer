import { useState, type CSSProperties } from "react";
import { FACTION_NAME, LEADER_NAME, ORIGIN, ORIGINS, type Faction, type Origin } from "@game/shared";
import { audio } from "../fx/audio.ts";
import { register } from "../net.ts";
import { iconSrc } from "../ui/common.tsx";
import type { Person } from "./Arrival.tsx";
import { reducedMotion } from "./gl.ts";
import { Leaders } from "./Leaders.tsx";
import { LEADER_OF } from "./lore.ts";

export type Step = "side" | "origin" | "enter";

const ORIGIN_ICON: Record<Origin, string> = { hai_luom: "nghe_hai_luom", don_go: "go", ghe_da: "da", dung_leu: "xay_dung", thay_la: "benh", do_duong: "nghe_do_duong" };

/** Sau khi có tên và mật khẩu: chọn phe, chọn nghề cũ, rồi vào game. */
export function Join({ person, faction, onFaction, step, onStep, onRename, onSignedIn }: {
  person: Person; faction: Faction; onFaction: (faction: Faction) => void; step: Step; onStep: (step: Step) => void; onRename: () => void; onSignedIn: (token: string) => void;
}) {
  const [origin, setOrigin] = useState<Origin>("hai_luom");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const leader = LEADER_OF[faction];
  const go = (next: Step) => { setError(null); onStep(next); audio.play("nhan_do"); };
  const enter = async () => {
    setError(null);
    setBusy(true);
    try {
      const { token } = await register(person.name, person.password, { faction, origin, leader });
      audio.play("trieu");
      onStep("enter");
      setTimeout(() => onSignedIn(token), reducedMotion() ? 0 : 1300);
    } catch (cause) {
      setError((cause as Error).message);
      audio.play("loi");
      setBusy(false);
    }
  };
  return (
    <main className={`muster ${step} ${faction}`}>
      <header>
        <button type="button" className="back" aria-label={step === "side" ? "Sửa tên và mật khẩu" : "Chọn lại phe"} disabled={busy} onClick={() => (step === "side" ? onRename() : go("side"))}>
          <svg viewBox="0 0 24 24"><path d="M15 5 8 12l7 7" /></svg>
        </button>
        <h1>{step === "side" ? `${person.name.trim()} theo ai?` : `Trước đây ${person.name.trim()} làm gì?`}</h1>
      </header>

      {step === "side" ? (
        <Leaders faction={faction} onPick={(id) => { onFaction(id); audio.play("mo"); navigator.vibrate?.(20); }}>
          <button className="primary" type="button" onClick={() => go("origin")}>Theo {FACTION_NAME[faction]}</button>
        </Leaders>
      ) : (
        <section className="trades">
          <img className="sworn" src={`/tuong_dung/${leader}.webp`} alt={LEADER_NAME[leader]} width={720} height={953} />
          <fieldset disabled={busy}>
            <legend>Nghề cũ</legend>
            {ORIGINS.map((id, i) => (
              <label key={id} style={{ "--i": i } as CSSProperties}>
                <input type="radio" name="origin" checked={origin === id} onChange={() => { setOrigin(id); audio.play("mo"); }} />
                <span><img src={iconSrc(ORIGIN_ICON[id])} alt="" width={84} height={84} /><b>{ORIGIN[id].name}</b><small>{ORIGIN[id].perk}</small></span>
              </label>
            ))}
          </fieldset>
          <div className="strip pledge">
            {error
              ? <p className="error" role="alert">{error} <button type="button" className="link" onClick={onRename}>Sửa tên, mật khẩu</button></p>
              : <p><b>{person.name.trim()}</b> của {FACTION_NAME[faction]}, dưới cờ {LEADER_NAME[leader]}</p>}
            <button className="primary" type="button" disabled={busy} onClick={() => void enter()}>{busy ? "Đang dựng trại…" : "Vào game"}</button>
          </div>
        </section>
      )}
    </main>
  );
}
