"use client";

import { Fieldset, NativeSelect, SimpleGrid, Table, TableTbody, TableTd, TableTh, TableThead, TableTr, Text, TextInput } from "@mantine/core";
import { useState } from "react";
import {
  BEAST, BEASTS, BEAST_LEVELS, isShip, BRANCH, GENERAL, GENERALS, GROUND_NAME, SKILL_MAX, TROOPS, TIERS, battleSeconds, beastSide, countTroops, fight, troopKey,
  type BattleSide, type Beast, type General, type Ground, type LeadSide, type Tier, type Troop as Kind, type Tuning,
} from "@game/shared";
import { num } from "../../../lib/format.ts";
import { forceClash } from "./draft.ts";

interface Troop { kind: Kind; tier: Tier; count: string; general: General | "" }
/** Đánh thử với tướng có mọi kỹ năng cấp 5, chưa chọn loại đất quen. Lệnh tự ra khi nộ đầy, như trong trận thật. */
const leading = (general: General | ""): { lead?: LeadSide } => (general ? { lead: { chief: { id: general, skills: [SKILL_MAX, SKILL_MAX, SKILL_MAX, SKILL_MAX], ground: null } } } : {});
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
      <Text c="dimmed">Cho hai bên đánh nhau bằng đúng cách tính của game để xem ai thắng. Không ảnh hưởng tới người chơi.</Text>
      <SimpleGrid cols={{ base: 1, sm: 3 }} spacing="md">
        <Fieldset legend="Bên đánh">
          <TroopPicker troop={ours} onChange={setOurs} />
        </Fieldset>
        <Fieldset legend="Bên giữ">
          <NativeSelect label="Loại" value={foe.side} onChange={(e) => setFoe(e.target.value === "beast" ? { side: "beast", kind: "oc_bun", level: 5 } : { side: "troop", kind: "cung_bup", tier: 1, count: "1.000", general: "" })}
            data={[{ value: "troop", label: "Quân người chơi" }, { value: "beast", label: "Thú" }]} />
          {foe.side === "troop" ? <TroopPicker troop={foe} onChange={(t) => setFoe({ side: "troop", ...t })} /> : (
            <>
              <NativeSelect label="Loài" value={foe.kind} onChange={(e) => setFoe({ ...foe, kind: e.target.value as Beast })} data={BEASTS.map((b) => ({ value: b, label: BEAST[b].name }))} />
              <NativeSelect label="Cấp" value={foe.level} onChange={(e) => setFoe({ ...foe, level: Number(e.target.value) })} data={BEAST_LEVELS.map(([n, tier], i) => ({ value: String(i + 1), label: `${i + 1} (${num(n)} con, bậc ${tier})` }))} />
            </>
          )}
        </Fieldset>
        <Fieldset legend="Nơi đánh">
          <NativeSelect label="Địa hình" value={ground} onChange={(e) => setGround(e.target.value as Ground | "")}
            data={[{ value: "", label: "Không tính" }, ...(Object.keys(GROUND_NAME) as Ground[]).map((g) => ({ value: g, label: GROUND_NAME[g] }))]} />
          {foe.side === "troop" && <NativeSelect label="Kiểu trận" value={flag ? "siege" : "field"} onChange={(e) => setFlag(e.target.value === "siege")} data={[{ value: "field", label: "Gặp nhau ngoài đồng" }, { value: "siege", label: "Đánh giành cờ" }]} />}
        </Fieldset>
      </SimpleGrid>
      {now ? (
        <Table aria-live="polite" withTableBorder>
          <TableThead><TableTr><TableTh /><TableTh>Đang dùng</TableTh><TableTh>Số vừa sửa</TableTh></TableTr></TableThead>
          <TableTbody>
            {["Kết quả", "Thời gian", "Bên đánh mất", "Bên giữ mất"].map((label, i) => (
              <TableTr key={label}><TableTh>{label}</TableTh><TableTd>{now[i]}</TableTd><TableTd className={next && next[i] !== now[i] ? "changed-text" : ""}>{next ? next[i] : "Còn ô nhập sai"}</TableTd></TableTr>
            ))}
          </TableTbody>
        </Table>
      ) : <Text c="dimmed">{mixed ? "Thuyền chỉ đánh thử được với thuyền." : "Nhập số lính cho cả hai bên để xem kết quả."}</Text>}
    </>
  );
}

function TroopPicker({ troop, onChange }: { troop: Troop; onChange: (troop: Troop) => void }) {
  const { kind, tier, count: text, general } = troop;
  return (
    <>
      <NativeSelect label="Loại quân" value={kind} onChange={(e) => onChange({ ...troop, kind: e.target.value as Kind })} data={TROOPS.map((b) => ({ value: b, label: BRANCH[b].name }))} />
      <NativeSelect label="Bậc" value={tier} onChange={(e) => onChange({ ...troop, tier: Number(e.target.value) as Tier })} data={TIERS.map((t) => ({ value: String(t), label: String(t) }))} />
      <TextInput label="Số lính" inputMode="numeric" value={text} onChange={(e) => onChange({ ...troop, count: e.target.value.replace(/\D/g, "") && num(count(e.target.value)) })} />
      <NativeSelect label="Tướng" value={general} onChange={(e) => onChange({ ...troop, general: e.target.value as General | "" })} data={[{ value: "", label: "Không có" }, ...GENERALS.map((g) => ({ value: g, label: GENERAL[g].name }))]} />
    </>
  );
}
