"use client";

import { useMemo, useState, useTransition, type ReactNode } from "react";
import { BATTLE_KINDS, BATTLE_KIND_NAME, BEAST, BEASTS, BRANCH, BRANCHES, FLYERS, GEAR, GEAR_KINDS, GRADES, GRADE_NAME, GENERAL, GENERALS, GIFT, LAND_KEYS, LEAD_KEYS, REGIONALS, SHIPS, STAT_KEYS, STAT_NAME, TIERS, orderText, type Troop, type TuningList } from "@game/shared";
import { retune } from "../../../lib/actions.ts";
import { when } from "../../../lib/format.ts";
import { FIELDS, LAND_NAME, LEAD_NAME, TIME_KEYS, TIME_NAME, changesOf, fromDraft, inCell, isBad, stalemates, toDraft } from "./draft.ts";
import { Trial } from "./Trial.tsx";

const GROUPS = [
  { id: "quan", name: "Quân", has: BRANCHES.map((b) => `branch.${b}.`) },
  { id: "quan_vung", name: "Quân vùng", has: [...REGIONALS.map((b) => `branch.${b}.`), "land."] },
  { id: "thuyen", name: "Thuyền", has: SHIPS.map((b) => `branch.${b}.`) },
  { id: "quan_bay", name: "Quân bay", has: FLYERS.map((b) => `branch.${b}.`) },
  { id: "tuong", name: "Tướng", has: ["leader.", "lead.", "gear."] },
  { id: "thu", name: "Thú", has: ["beast."] },
  { id: "bac", name: "Bậc quân", has: ["tier."] },
  { id: "thoi_gian", name: "Thời gian trận", has: ["time."] },
  { id: "danh_thu", name: "Đánh thử", has: [] },
  { id: "ban_cu", name: "Các bản đã dùng", has: [] },
] as const;
type Group = (typeof GROUPS)[number]["id"];

const plain = new Intl.NumberFormat("vi-VN", { maximumFractionDigits: 3 });

/** open: mục mở sẵn khi tới từ trang khác. suggested: số gợi ý điền sẵn, vẫn chờ người quản trị áp dụng. */
export function TuningEditor({ list, open, suggested }: { list: TuningList; open: string | undefined; suggested: { path: string; to: number } | undefined }) {
  const live = list.versions[0]!;
  const saved = useMemo(() => toDraft(live.tuning), [live]);
  const [draft, setDraft] = useState(suggested ? { ...saved, [suggested.path]: inCell(suggested.path, suggested.to) } : saved);
  const [note, setNote] = useState(suggested ? "Theo gợi ý từ thống kê trận" : "");
  const [group, setGroup] = useState<Group>(GROUPS.find((g) => g.id === open)?.id ?? "quan");
  const [checking, setChecking] = useState(false);
  const [failed, setFailed] = useState<string | null>(null);
  const [pending, start] = useTransition();

  const { tuning, error } = useMemo(() => fromDraft(draft), [draft]);
  const changes = changesOf(saved, draft);
  const stuck = useMemo(() => (tuning ? stalemates(tuning) : []), [tuning]);
  const stuckBefore = useMemo(() => new Set(stalemates(live.tuning)), [live]);
  const newlyStuck = stuck.filter((pair) => !stuckBefore.has(pair));

  const edit = (next: typeof draft) => { setDraft(next); setChecking(false); setFailed(null); };
  const cell = (path: string) => {
    const changed = Number(draft[path]) !== Number(saved[path]);
    const [min, max] = FIELDS.get(path)!.range;
    return (
      <td key={path} className={changed ? "changed" : ""}>
        <input type="number" step="any" min={min} max={max} aria-label={FIELDS.get(path)!.name} aria-invalid={isBad(path, draft[path]!)} value={draft[path]} onChange={(e) => edit({ ...draft, [path]: e.target.value })} />
        {changed && <small>trước là {plain.format(Number(saved[path]))}</small>}
      </td>
    );
  };
  const troops = (kinds: readonly Troop[]) => (
    <div className="scroll"><table className="grid">
      <thead><tr><th>Loại quân</th>{STAT_KEYS.map((k) => <th key={k}>{STAT_NAME[k]}</th>)}</tr></thead>
      <tbody>{kinds.map((b) => <tr key={b}><th>{BRANCH[b].name}{BRANCH[b].role !== b && ` (${BRANCH[BRANCH[b].role].name})`}</th>{STAT_KEYS.map((k) => cell(`branch.${b}.${k}`))}</tr>)}</tbody>
    </table></div>
  );
  const send = () => start(async () => {
    if (!tuning) return;
    const result = await retune({ base: list.live, tuning, note }).catch(() => ({ error: "Mất kết nối. Tải lại trang để xem đã áp dụng chưa." }));
    if (result?.error) setFailed(result.error);
  });

  const body: Record<Group, () => ReactNode> = {
    quan: () => (
      <>
        <p className="muted">Số của lính bậc 1. Bậc cao hơn thì nhân thêm hệ số ở mục Bậc quân.</p>
        {troops(BRANCHES)}
      </>
    ),
    quan_vung: () => (
      <>
        <p className="muted">Số của lính bậc 1. Khắc chế giống binh chủng chung cùng vai, ghi trong ngoặc.</p>
        {troops(REGIONALS)}
        <div className="scroll"><table className="grid">
          <thead><tr><th>Cộng trừ theo đất (%)</th>{LAND_KEYS.map((k) => <th key={k}>{LAND_NAME[k]}</th>)}</tr></thead>
          <tbody><tr><th>Mọi quân vùng</th>{LAND_KEYS.map((k) => cell(`land.${k}`))}</tr></tbody>
        </table></div>
      </>
    ),
    thuyen: () => (
      <>
        <p className="muted">Số của thuyền bậc 1. Vai nhanh (Thuyền Khoét) khắc vai ném (Bè Lao), vai ném khắc vai nặng (Bè Húc), vai nặng khắc vai nhanh. Tên trong ngoặc là vai của thuyền.</p>
        {troops(SHIPS)}
      </>
    ),
    quan_bay: () => (
      <>
        <p className="muted">Số của quân bay bậc 1. Vai săn (Cưỡi Én) khắc vai thả (Quắp Đá), vai thả khắc vai đỡ (Cưỡi Kền), vai đỡ khắc vai săn. Quân đánh gần chỉ đánh được quân bay bằng nửa sức. Tên trong ngoặc là vai.</p>
        {troops(FLYERS)}
      </>
    ),
    tuong: () => (
      <>
        <p className="muted">Sức của lệnh tướng là ở kỹ năng cấp 5, cấp 1 bằng một nửa. Số nhịp bằng 0 là lệnh có tác dụng ngoài trận hoặc sau trận.</p>
        <div className="scroll"><table className="grid">
          <thead><tr><th>Tướng</th><th>Sức (%)</th><th>Số nhịp</th><th>Tác dụng đang dùng</th></tr></thead>
          <tbody>{GENERALS.map((g) => <tr key={g}><th>{GENERAL[g].name}</th>{cell(`leader.${g}.power`)}{cell(`leader.${g}.beats`)}<td>{GENERAL[g].order}. {orderText(g, 1, live.tuning)}</td></tr>)}</tbody>
        </table></div>
        <div className="scroll"><table className="grid">
          <thead><tr><th>Kỹ năng ở cấp 5 (%)</th>{LEAD_KEYS.map((k) => <th key={k}>{LEAD_NAME[k]}</th>)}</tr></thead>
          <tbody><tr><th>Mọi tướng</th>{LEAD_KEYS.map((k) => cell(`lead.${k}`))}</tr></tbody>
        </table></div>
        <div className="scroll"><table className="grid">
          <thead><tr><th>Trang bị của tướng chính (%)</th>{GRADES.map((g) => <th key={g}>{GRADE_NAME[g]}</th>)}</tr></thead>
          <tbody>{GEAR_KINDS.map((k) => <tr key={k}><th>{GEAR[k].name}. {GEAR[k].effect}</th>{GRADES.map((g) => cell(`gear.${k}.${g}`))}</tr>)}</tbody>
        </table></div>
      </>
    ),
    thu: () => (
      <>
        <p className="muted">Số của thú bậc 1.</p>
        <div className="scroll"><table className="grid">
          <thead><tr><th>Loài</th>{STAT_KEYS.map((k) => <th key={k}>{STAT_NAME[k]}</th>)}</tr></thead>
          <tbody>{BEASTS.map((b) => <tr key={b}><th>{BEAST[b].name}</th>{STAT_KEYS.map((k) => cell(`beast.${b}.${k}`))}</tr>)}</tbody>
        </table></div>
      </>
    ),
    bac: () => (
      <>
        <p className="muted">Nhân vào tấn công, giáp, xuyên giáp và máu của cả quân lẫn thú. Tốc độ đánh giữ nguyên.</p>
        <div className="scroll"><table className="grid">
          <thead><tr>{TIERS.map((t) => <th key={t}>Bậc {t}</th>)}</tr></thead>
          <tbody><tr>{TIERS.map((t) => cell(`tier.${t}`))}</tr></tbody>
        </table></div>
      </>
    ),
    thoi_gian: () => (
      <>
        <p className="muted">Tính bằng giây. Một trận có tối đa 10 nhịp. Khi đánh thú, mức dài nhất là cho thú cấp 15, cấp thấp ngắn hơn theo tỷ lệ.</p>
        <div className="scroll"><table className="grid">
          <thead><tr><th>Loại trận</th>{TIME_KEYS.map((k) => <th key={k}>{TIME_NAME[k]}</th>)}</tr></thead>
          <tbody>{BATTLE_KINDS.map((b) => <tr key={b}><th>{BATTLE_KIND_NAME[b]}</th>{TIME_KEYS.map((k) => cell(`time.${b}.${k}`))}</tr>)}</tbody>
        </table></div>
      </>
    ),
    danh_thu: () => <Trial live={live.tuning} draft={tuning} />,
    ban_cu: () => (
      <ul className="log">
        {list.versions.map((v) => (
          <li key={v.version}>
            <div><b>{v.version === 0 ? "Bộ số mặc định" : `Bản ${v.version}`}{v.version === list.live && <span className="tag on">Đang dùng</span>}</b><span>{v.note}{v.at > 0 && <span className="muted"> {v.admin}, {when(v.at)}</span>}</span></div>
            {v.version !== list.live && <button onClick={() => { edit(toDraft(v.tuning)); setNote(v.version === 0 ? "Quay lại mặc định" : `Quay lại bản ${v.version}`); }}>Lấy lại bản này</button>}
          </li>
        ))}
      </ul>
    ),
  };

  return (
    <>
      <div className="tabs" role="group" aria-label="Nhóm chỉ số">
        {GROUPS.map((g) => {
          const count = changes.filter((c) => g.has.some((start) => c.path.startsWith(start))).length;
          return <button key={g.id} aria-pressed={g.id === group} onClick={() => setGroup(g.id)}>{g.name}{count > 0 && <span className="count">{count}<span className="sr"> chỗ đã sửa</span></span>}</button>;
        })}
      </div>
      <section className={`panel tuning ${group === "ban_cu" ? "" : "pad"}`}>{body[group]()}</section>

      {changes.length > 0 && (
        <section className="save" aria-label="Áp dụng thay đổi">
          {error && <p className="error" role="alert">{error}</p>}
          {newlyStuck.length > 0 && <p className="warn">Với số này, {newlyStuck.length} cặp quân ngang số đánh hết 10 nhịp vẫn chưa ngã ngũ, nên bên giữ luôn thắng: {newlyStuck.slice(0, 6).join("; ")}{newlyStuck.length > 6 && "; và các cặp khác"}. Tăng tấn công hoặc giảm máu, giáp.</p>}
          {failed && <p className="error" role="alert">{failed}</p>}
          {checking && <p className="ask">Mọi người đang chơi sẽ dùng số mới ngay. Trận đang đánh giữ kết quả cũ. Bạn quay lại bản cũ được.</p>}
          <details><summary>{changes.length} chỗ đã sửa, chưa áp dụng</summary><ul>{changes.map((c) => <li key={c.path}>{c.name}: {plain.format(c.before)} thành <strong>{plain.format(c.after)}</strong></li>)}</ul></details>
          <div>
            <input value={note} maxLength={GIFT.noteLength} onChange={(e) => setNote(e.target.value)} placeholder="Ghi chú vì sao đổi (không bắt buộc)" aria-label="Ghi chú vì sao đổi, không bắt buộc" />
            <button disabled={pending} onClick={() => { edit(saved); setNote(""); }}>Bỏ thay đổi</button>
            {checking ? <button className="primary" disabled={pending || !tuning} onClick={send}>{pending ? "Đang áp dụng…" : "Chắc chắn, áp dụng"}</button>
              : <button className="primary" disabled={!tuning} onClick={() => setChecking(true)}>Áp dụng vào game</button>}
          </div>
        </section>
      )}
    </>
  );
}
