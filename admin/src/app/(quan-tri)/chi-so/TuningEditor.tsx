"use client";

import { useMemo, useState, useTransition } from "react";
import { BATTLE_KINDS, BATTLE_KIND_NAME, BEAST, BEASTS, BRANCH, BRANCHES, FLYERS, GENERAL, GENERALS, GIFT, LAND_KEYS, LEAD_KEYS, REGIONALS, SHIPS, STAT_KEYS, STAT_NAME, TIERS, orderText, type Troop, type TuningList } from "@game/shared";
import { retune } from "../../../lib/actions.ts";
import { when } from "../../../lib/format.ts";
import { FIELDS, LAND_NAME, LEAD_NAME, TIME_KEYS, TIME_NAME, changesOf, fromDraft, isBad, stalemates, toDraft } from "./draft.ts";
import { Trial } from "./Trial.tsx";

const plain = new Intl.NumberFormat("vi-VN", { maximumFractionDigits: 3 });

export function TuningEditor({ list }: { list: TuningList }) {
  const live = list.versions[0]!;
  const saved = useMemo(() => toDraft(live.tuning), [live]);
  const [draft, setDraft] = useState(saved);
  const [note, setNote] = useState("");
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

  return (
    <>
      <p className="muted">{list.live === 0 ? "Đang dùng bộ số có sẵn của game." : `Đang dùng bản ${live.version}, ${live.admin} áp dụng lúc ${when(live.at)}.`} Sửa ở đây chỉ là bản nháp cho tới khi bạn bấm áp dụng.</p>

      <h2>Quân, ở bậc 1</h2>
      {troops(BRANCHES)}

      <h2>Quân vùng, ở bậc 1</h2>
      <p className="muted">Khắc chế giống binh chủng chung cùng vai, ghi trong ngoặc. Lúc đầu chỉ số bằng nhau, khác biệt nằm ở tài riêng và ở đất đánh.</p>
      {troops(REGIONALS)}
      <div className="scroll"><table className="grid">
        <thead><tr><th>Cộng trừ theo đất (%)</th>{LAND_KEYS.map((k) => <th key={k}>{LAND_NAME[k]}</th>)}</tr></thead>
        <tbody><tr><th>Mọi quân vùng</th>{LAND_KEYS.map((k) => cell(`land.${k}`))}</tr></tbody>
      </table></div>

      <h2>Thuyền, ở bậc 1</h2>
      <p className="muted">Vai nhanh (Thuyền Khoét) khắc vai ném (Bè Lao), vai ném khắc vai nặng (Bè Húc), vai nặng khắc vai nhanh. Tên trong ngoặc là vai của thuyền.</p>
      {troops(SHIPS)}

      <h2>Quân bay, ở bậc 1</h2>
      <p className="muted">Vai săn (Cưỡi Én) khắc vai thả (Quắp Đá), vai thả khắc vai đỡ (Cưỡi Kền), vai đỡ khắc vai săn. Quân đánh gần chỉ đánh được quân bay bằng nửa sức. Tên trong ngoặc là vai.</p>
      {troops(FLYERS)}

      <h2>Tướng</h2>
      <p className="muted">Sức của lệnh tướng là ở kỹ năng cấp 5, cấp 1 bằng một nửa. Số nhịp bằng 0 là lệnh có tác dụng ngoài trận hoặc sau trận.</p>
      <div className="scroll"><table className="grid">
        <thead><tr><th>Tướng</th><th>Sức (%)</th><th>Số nhịp</th><th>Tác dụng đang dùng</th></tr></thead>
        <tbody>{GENERALS.map((g) => <tr key={g}><th>{GENERAL[g].name}</th>{cell(`leader.${g}.power`)}{cell(`leader.${g}.beats`)}<td>{GENERAL[g].order}. {orderText(g, 1, live.tuning)}</td></tr>)}</tbody>
      </table></div>
      <div className="scroll"><table className="grid">
        <thead><tr><th>Kỹ năng ở cấp 5 (%)</th>{LEAD_KEYS.map((k) => <th key={k}>{LEAD_NAME[k]}</th>)}</tr></thead>
        <tbody><tr><th>Mọi tướng</th>{LEAD_KEYS.map((k) => cell(`lead.${k}`))}</tr></tbody>
      </table></div>

      <h2>Hệ số theo bậc</h2>
      <p className="muted">Nhân vào tấn công, giáp, xuyên giáp và máu của cả quân lẫn thú. Tốc độ đánh giữ nguyên.</p>
      <div className="scroll"><table className="grid">
        <thead><tr>{TIERS.map((t) => <th key={t}>Bậc {t}</th>)}</tr></thead>
        <tbody><tr>{TIERS.map((t) => cell(`tier.${t}`))}</tr></tbody>
      </table></div>

      <h2>Thú, ở bậc 1</h2>
      <div className="scroll"><table className="grid">
        <thead><tr><th>Loài</th>{STAT_KEYS.map((k) => <th key={k}>{STAT_NAME[k]}</th>)}</tr></thead>
        <tbody>{BEASTS.map((b) => <tr key={b}><th>{BEAST[b].name}</th>{STAT_KEYS.map((k) => cell(`beast.${b}.${k}`))}</tr>)}</tbody>
      </table></div>

      <h2>Thời gian trận, tính bằng giây</h2>
      <p className="muted">Một trận có tối đa 10 nhịp. Khi đánh thú, mức dài nhất là cho thú cấp 15, cấp thấp ngắn hơn theo tỷ lệ.</p>
      <div className="scroll"><table className="grid">
        <thead><tr><th>Loại trận</th>{TIME_KEYS.map((k) => <th key={k}>{TIME_NAME[k]}</th>)}</tr></thead>
        <tbody>{BATTLE_KINDS.map((b) => <tr key={b}><th>{BATTLE_KIND_NAME[b]}</th>{TIME_KEYS.map((k) => cell(`time.${b}.${k}`))}</tr>)}</tbody>
      </table></div>

      <Trial live={live.tuning} draft={tuning} />

      <section className="card apply">
        <h2>Áp dụng vào game</h2>
        {error && <p className="error" role="alert">{error}</p>}
        {newlyStuck.length > 0 && <p className="warn">Với bản nháp này, {newlyStuck.length} cặp quân ngang số đánh hết 10 nhịp vẫn chưa ngã ngũ, nên bên giữ luôn thắng: {newlyStuck.slice(0, 6).join("; ")}{newlyStuck.length > 6 && "; và các cặp khác"}. Tăng tấn công hoặc giảm máu, giáp.</p>}
        {changes.length === 0 ? <p className="muted">Bản nháp chưa khác gì bản đang dùng.</p> : (
          <>
            <ul className="changes">{changes.map((c) => <li key={c.path}>{c.name}: {plain.format(c.before)} thành <strong>{plain.format(c.after)}</strong></li>)}</ul>
            <label>Ghi chú cho lần đổi này (không bắt buộc)<input value={note} maxLength={GIFT.noteLength} onChange={(e) => setNote(e.target.value)} placeholder="Quăng Lửa yếu quá, tăng máu" /></label>
            {failed && <p className="error" role="alert">{failed}</p>}
            {checking && <p>Mọi người đang chơi sẽ dùng số mới ngay. Trận đang đánh giữ kết quả cũ. Bạn quay lại bản cũ được.</p>}
            <div className="buttons">
              {checking ? <button className="primary" disabled={pending || !tuning} onClick={send}>{pending ? "Đang áp dụng…" : "Áp dụng cho cả game"}</button>
                : <button className="primary" disabled={!tuning} onClick={() => setChecking(true)}>Áp dụng {changes.length} thay đổi</button>}
              <button disabled={pending} onClick={() => edit(saved)}>Bỏ bản nháp</button>
            </div>
          </>
        )}
      </section>

      <h2>Các bản đã dùng</h2>
      <div className="scroll"><table>
        <thead><tr><th>Bản</th><th>Lúc</th><th>Người đổi</th><th>Ghi chú</th><th /></tr></thead>
        <tbody>
          {list.versions.map((v) => (
            <tr key={v.version}>
              <td>{v.version === 0 ? "Mặc định" : v.version}</td><td className="time">{v.at ? when(v.at) : ""}</td><td>{v.admin}</td><td>{v.note}</td>
              <td>{v.version === list.live ? <span className="online">Đang dùng</span> : <button onClick={() => { edit(toDraft(v.tuning)); setNote(v.version === 0 ? "Quay lại mặc định" : `Quay lại bản ${v.version}`); }}>Lấy làm bản nháp</button>}</td>
            </tr>
          ))}
        </tbody>
      </table></div>
    </>
  );
}
