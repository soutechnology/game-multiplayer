"use client";

import { useState } from "react";
import {
  BEAST, BEASTS, BEAST_LEVELS, BRANCH, BRANCHES, GROUND_NAME, TIERS, battleSeconds, beastSide, countTroops, fight, troopKey,
  type BattleSide, type Beast, type Branch, type Ground, type Tier, type Tuning,
} from "@game/shared";
import { num } from "../../../lib/format.ts";

interface Troop { kind: Branch; tier: Tier; count: string }
type Foe = { side: "troop" } & Troop | { side: "beast"; kind: Beast; level: number };
const seconds = new Intl.NumberFormat("vi-VN", { maximumFractionDigits: 1 });
const count = (text: string) => Math.min(1_000_000, Math.max(0, Math.floor(Number(text.replace(/\D/g, "")))));

/** Đánh thử bằng đúng hàm tính trận của máy chủ, chạy ngay trong trình duyệt nên không đụng tới game. */
export function Trial({ live, draft }: { live: Tuning; draft: Tuning | null }) {
  const [ours, setOurs] = useState<Troop>({ kind: "vach_da", tier: 1, count: "1.000" });
  const [foe, setFoe] = useState<Foe>({ side: "troop", kind: "cung_bup", tier: 1, count: "1.000" });
  const [ground, setGround] = useState<Ground | "">("");
  const [flag, setFlag] = useState(false);

  const attacker: BattleSide = { troops: { [troopKey(ours.kind, ours.tier)]: count(ours.count) } };
  const defender: BattleSide = foe.side === "beast" ? beastSide(foe.kind, foe.level) : { troops: { [troopKey(foe.kind, foe.tier)]: count(foe.count) } };
  const sizes = [countTroops(attacker.troops), countTroops(defender.troops)] as const;
  const ready = sizes[0] > 0 && sizes[1] > 0;
  const outcome = (tuning: Tuning) => {
    const result = fight(attacker, defender, ground || undefined, tuning);
    const time = foe.side === "beast" ? battleSeconds("beast", result.beats, foe.level, tuning) : battleSeconds(flag ? "siege" : "field", result.beats, undefined, tuning);
    return [result.won ? "Bên đánh thắng" : "Bên giữ thắng", `${seconds.format(time)} giây, ${result.beats} nhịp`, `${num(sizes[0] - result.left)} trên ${num(sizes[0])}`, `${num(sizes[1] - result.enemyLeft)} trên ${num(sizes[1])}`];
  };
  const now = ready ? outcome(live) : null;
  const next = ready && draft ? outcome(draft) : null;

  return (
    <section className="card trial">
      <h2>Đánh thử</h2>
      <div className="sides">
        <fieldset>
          <legend>Bên đánh</legend>
          <TroopPicker troop={ours} onChange={setOurs} />
        </fieldset>
        <fieldset>
          <legend>Bên giữ</legend>
          <label>Loại<select value={foe.side} onChange={(e) => setFoe(e.target.value === "beast" ? { side: "beast", kind: "oc_bun", level: 5 } : { side: "troop", kind: "cung_bup", tier: 1, count: "1.000" })}>
            <option value="troop">Quân người chơi</option><option value="beast">Thú</option>
          </select></label>
          {foe.side === "troop" ? <TroopPicker troop={foe} onChange={(t) => setFoe({ side: "troop", ...t })} /> : (
            <>
              <label>Loài<select value={foe.kind} onChange={(e) => setFoe({ ...foe, kind: e.target.value as Beast })}>{BEASTS.map((b) => <option key={b} value={b}>{BEAST[b].name}</option>)}</select></label>
              <label>Cấp<select value={foe.level} onChange={(e) => setFoe({ ...foe, level: Number(e.target.value) })}>{BEAST_LEVELS.map(([n, tier], i) => <option key={i} value={i + 1}>{i + 1} ({num(n)} con, bậc {tier})</option>)}</select></label>
            </>
          )}
        </fieldset>
        <fieldset>
          <legend>Nơi đánh</legend>
          <label>Địa hình<select value={ground} onChange={(e) => setGround(e.target.value as Ground | "")}>
            <option value="">Không tính</option>{(Object.keys(GROUND_NAME) as Ground[]).map((g) => <option key={g} value={g}>{GROUND_NAME[g]}</option>)}
          </select></label>
          {foe.side === "troop" && <label>Kiểu trận<select value={flag ? "siege" : "field"} onChange={(e) => setFlag(e.target.value === "siege")}><option value="field">Gặp nhau ngoài đồng</option><option value="siege">Đánh giành cờ</option></select></label>}
        </fieldset>
      </div>
      {now ? (
        <table className="outcome" aria-live="polite">
          <thead><tr><th /><th>Đang dùng</th><th>Bản nháp</th></tr></thead>
          <tbody>
            {["Kết quả", "Thời gian", "Bên đánh mất", "Bên giữ mất"].map((label, i) => (
              <tr key={label}><th>{label}</th><td>{now[i]}</td><td className={next && next[i] !== now[i] ? "changed" : ""}>{next ? next[i] : "Bản nháp còn ô sai"}</td></tr>
            ))}
          </tbody>
        </table>
      ) : <p className="muted">Nhập số lính cho cả hai bên để xem kết quả.</p>}
    </section>
  );
}

function TroopPicker({ troop, onChange }: { troop: Troop; onChange: (troop: Troop) => void }) {
  const { kind, tier, count: text } = troop;
  return (
    <>
      <label>Loại quân<select value={kind} onChange={(e) => onChange({ kind: e.target.value as Branch, tier, count: text })}>{BRANCHES.map((b) => <option key={b} value={b}>{BRANCH[b].name}</option>)}</select></label>
      <label>Bậc<select value={tier} onChange={(e) => onChange({ kind, tier: Number(e.target.value) as Tier, count: text })}>{TIERS.map((t) => <option key={t} value={t}>{t}</option>)}</select></label>
      <label>Số lính<input inputMode="numeric" value={text} onChange={(e) => onChange({ kind, tier, count: e.target.value.replace(/\D/g, "") && num(count(e.target.value)) })} /></label>
    </>
  );
}
