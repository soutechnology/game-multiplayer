"use client";

import { useState } from "react";
import {
  BEAST, BEASTS, BEAST_LEVELS, isShip, BRANCH, GENERAL, GENERALS, GROUND_NAME, SKILL_MAX, TROOPS, TIERS, battleSeconds, beastSide, countTroops, fight, troopKey,
  type BattleSide, type Beast, type General, type Ground, type LeadSide, type Tier, type Troop as Kind, type Tuning,
} from "@game/shared";
import { num } from "../../../lib/format.ts";
import { forceClash } from "./draft.ts";

interface Troop { kind: Kind; tier: Tier; count: string; general: General | "" }
/** Đánh thử với tướng có mọi kỹ năng cấp 5, chưa chọn loại đất quen, ra lệnh ngay nhịp đầu. */
const leading = (general: General | ""): { lead?: LeadSide } => (general ? { lead: { chief: { id: general, skills: [SKILL_MAX, SKILL_MAX, SKILL_MAX, SKILL_MAX], ground: null }, beat: 1 } } : {});
type Foe = { side: "troop" } & Troop | { side: "beast"; kind: Beast; level: number };
const seconds = new Intl.NumberFormat("vi-VN", { maximumFractionDigits: 1 });
const count = (text: string) => Math.min(1_000_000, Math.max(0, Math.floor(Number(text.replace(/\D/g, "")))));

/** Đánh thử bằng đúng hàm tính trận của máy chủ, chạy ngay trong trình duyệt nên không đụng tới game. */
export function Trial({ live, draft }: { live: Tuning; draft: Tuning | null }) {
  const [ours, setOurs] = useState<Troop>({ kind: "vach_da", tier: 1, count: "1.000", general: "" });
  const [foe, setFoe] = useState<Foe>({ side: "troop", kind: "cung_bup", tier: 1, count: "1.000", general: "" });
  const [ground, setGround] = useState<Ground | "">("");
  const [flag, setFlag] = useState(false);

  const attacker: BattleSide = { troops: { [troopKey(ours.kind, ours.tier)]: count(ours.count) }, ...leading(ours.general) };
  const defender: BattleSide = foe.side === "beast" ? beastSide(foe.kind, foe.level) : { troops: { [troopKey(foe.kind, foe.tier)]: count(foe.count) }, ...leading(foe.general) };
  const sizes = [countTroops(attacker.troops), countTroops(defender.troops)] as const;
  const mixed = foe.side === "beast" ? isShip(ours.kind) : forceClash(ours.kind, foe.kind);
  const ready = sizes[0] > 0 && sizes[1] > 0 && !mixed;
  const outcome = (tuning: Tuning) => {
    const result = fight(attacker, defender, ground || undefined, tuning);
    const time = foe.side === "beast" ? battleSeconds("beast", result.beats, foe.level, tuning) : battleSeconds(flag ? "siege" : "field", result.beats, undefined, tuning);
    return [result.won ? "Bên đánh thắng" : "Bên giữ thắng", `${seconds.format(time)} giây, ${result.beats} nhịp`, `${num(sizes[0] - result.left)} trên ${num(sizes[0])}`, `${num(sizes[1] - result.enemyLeft)} trên ${num(sizes[1])}`];
  };
  const now = ready ? outcome(live) : null;
  const next = ready && draft ? outcome(draft) : null;

  return (
    <>
      <p className="muted">Cho hai bên đánh nhau bằng đúng cách tính của game để xem ai thắng. Không ảnh hưởng tới người chơi.</p>
      <div className="sides">
        <fieldset>
          <legend>Bên đánh</legend>
          <TroopPicker troop={ours} onChange={setOurs} />
        </fieldset>
        <fieldset>
          <legend>Bên giữ</legend>
          <label>Loại<select value={foe.side} onChange={(e) => setFoe(e.target.value === "beast" ? { side: "beast", kind: "oc_bun", level: 5 } : { side: "troop", kind: "cung_bup", tier: 1, count: "1.000", general: "" })}>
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
          <thead><tr><th /><th>Đang dùng</th><th>Số vừa sửa</th></tr></thead>
          <tbody>
            {["Kết quả", "Thời gian", "Bên đánh mất", "Bên giữ mất"].map((label, i) => (
              <tr key={label}><th>{label}</th><td>{now[i]}</td><td className={next && next[i] !== now[i] ? "changed" : ""}>{next ? next[i] : "Còn ô nhập sai"}</td></tr>
            ))}
          </tbody>
        </table>
      ) : <p className="muted">{mixed ? "Thuyền chỉ đánh thử được với thuyền." : "Nhập số lính cho cả hai bên để xem kết quả."}</p>}
    </>
  );
}

function TroopPicker({ troop, onChange }: { troop: Troop; onChange: (troop: Troop) => void }) {
  const { kind, tier, count: text, general } = troop;
  return (
    <>
      <label>Loại quân<select value={kind} onChange={(e) => onChange({ ...troop, kind: e.target.value as Kind })}>{TROOPS.map((b) => <option key={b} value={b}>{BRANCH[b].name}</option>)}</select></label>
      <label>Bậc<select value={tier} onChange={(e) => onChange({ ...troop, tier: Number(e.target.value) as Tier })}>{TIERS.map((t) => <option key={t} value={t}>{t}</option>)}</select></label>
      <label>Số lính<input inputMode="numeric" value={text} onChange={(e) => onChange({ ...troop, count: e.target.value.replace(/\D/g, "") && num(count(e.target.value)) })} /></label>
      <label>Tướng<select value={general} onChange={(e) => onChange({ ...troop, general: e.target.value as General | "" })}><option value="">Không có</option>{GENERALS.map((g) => <option key={g} value={g}>{GENERAL[g].name}</option>)}</select></label>
    </>
  );
}
