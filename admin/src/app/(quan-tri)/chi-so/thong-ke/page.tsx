import type { Metadata } from "next";
import Link from "next/link";
import {
  BATTLE_GROUPS, BATTLE_STATS, BRANCH, FACTION_NAME, FLYERS, GENERAL, REGIONALS, SHIPS, battleVerdict, winRange, type Balance, type BattleGroup, type BattleRow, type BattleSides, type BattleStats, type Faction, type General, type Troop,
} from "@game/shared";
import { load } from "../../../../lib/api.ts";
import { num } from "../../../../lib/format.ts";
import { Views } from "../Views.tsx";

export const metadata: Metadata = { title: "Thống kê trận" };

const SPANS = [7, 30, 100];
const SIDE_NAME: Record<BattleSides, string> = { nguoi: "Đánh người", thu: "Đánh thú" };
const GROUP_NAME: Record<BattleGroup, string> = { quan: "Loại quân", tuong: "Tướng", phe: "Phe" };
const VERDICT: Record<Balance, { name: string; tag: string }> = {
  manh: { name: "Quá mạnh", tag: "tag" }, yeu: { name: "Quá yếu", tag: "tag weak" }, can_bang: { name: "Cân bằng", tag: "tag on" }, it: { name: "Chưa đủ trận", tag: "tag off" },
};
const ORDER: Balance[] = ["manh", "yeu", "can_bang", "it"];
/** Tỉ lệ thắng xa một nửa từ mức này thì là mất cân bằng nặng. */
const SERIOUS = 0.1;
const percent = (n: number) => `${num(n * 100 + 0.5)}%`;
/** Loại quân, tướng đã bỏ khỏi game thì vẫn hiện mã, để số liệu cũ còn đọc được. */
const nameOf = (group: BattleGroup, key: string): string =>
  (group === "quan" ? BRANCH[key as Troop]?.name : group === "tuong" ? GENERAL[key as General]?.name : FACTION_NAME[key as Faction]) ?? key;

/** Mục có ô chỉnh của loại quân hay tướng này. Phe không có chỉ số riêng. */
function tuneAt(group: BattleGroup, key: string): string | null {
  if (group === "phe") return null;
  if (group === "tuong") return "tuong";
  const has = (list: readonly string[]) => list.includes(key);
  return has(REGIONALS) ? "quan_vung" : has(SHIPS) ? "thuyen" : has(FLYERS) ? "quan_bay" : "quan";
}
const rate = (r: BattleRow) => (r.even ? r.won / r.even : 0);
const versionName = (v: number) => (v === 0 ? "Bộ số mặc định" : `Bản ${v}`);
const of100 = (n: number) => num(n * 100 + 0.5);

/** Một câu nói lệch tới đâu, và lần chỉnh vừa rồi có đỡ hơn không. */
function story(r: BattleRow, was: BattleRow | undefined): string {
  const now = `Cứ 100 trận ngang sức thì thắng khoảng ${of100(rate(r))}, cân bằng là 50.`;
  if (!was || was.even < BATTLE_STATS.fights) return now;
  const change = Math.abs(rate(r) - 0.5) - Math.abs(rate(was) - 0.5);
  return `${now} Trước lần chỉnh gần nhất là ${of100(rate(was))}, ${change < -0.03 ? "nên đã đỡ hơn" : change > 0.03 ? "nên đang nặng hơn" : "gần như chưa đổi"}.`;
}

export default async function Page({ searchParams }: PageProps<"/chi-so/thong-ke">) {
  const asked = await searchParams;
  const sides: BattleSides = asked.tran === "thu" ? "thu" : "nguoi";
  const span = SPANS.find((s) => String(s) === asked.ngay) ?? 30;
  const group = BATTLE_GROUPS.find((g) => g === asked.theo) ?? "quan";
  const read = (s: BattleSides) => load<BattleStats>(`/battle-stats?tran=${s}&ngay=${span}`);
  const [fought, hunted] = await Promise.all([read("nguoi"), sides === "thu" ? read("thu") : null]);
  const { data, error } = hunted ?? fought;

  // Mặc định xem bản chỉ số mới nhất đã có trận, vì bản cũ lệch thì đã chỉnh rồi.
  const newest = (stats: BattleStats | null) => stats?.versions[0]?.version ?? null;
  const previous = (stats: BattleStats | null, v: number | null) => (v === null ? undefined : stats?.versions.find((o) => o.version < v)?.version);
  const current = newest(fought.data);
  const last = previous(fought.data, current);
  const alerts = (fought.data?.rows ?? []).filter((r) => r.tuning === current).flatMap((r) => {
    const verdict = battleVerdict(r);
    return verdict === "manh" || verdict === "yeu" ? [{ ...r, verdict, off: Math.abs(rate(r) - 0.5), was: fought.data!.rows.find((o) => o.tuning === last && o.group === r.group && o.key === r.key) }] : [];
  }).sort((a, b) => b.off - a.off);
  const known = (fought.data?.rows ?? []).some((r) => r.tuning === current && battleVerdict(r) !== "it");

  const version = asked.ban === "tat_ca" ? null : data?.versions.find((v) => String(v.version) === asked.ban)?.version ?? newest(data);
  const path = (change: Partial<Record<"tran" | "ngay" | "theo" | "ban", string>>) =>
    `/chi-so/thong-ke?${new URLSearchParams({ tran: sides, ngay: String(span), theo: group, ...(typeof asked.ban === "string" && { ban: asked.ban }), ...change })}#so-lieu`;
  const people = sides === "nguoi";
  const before = previous(data, version);
  const pick = (tuning: number | null) => (data?.rows ?? []).filter((r) => r.group === group && r.tuning === tuning);
  const old = new Map(before === undefined ? [] : pick(before).map((r) => [r.key, r]));
  const rows = pick(version).map((r) => ({ ...r, verdict: battleVerdict(r) }))
    .sort((a, b) => (people ? ORDER.indexOf(a.verdict) - ORDER.indexOf(b.verdict) : 0) || Number(b.even > 0) - Number(a.even > 0) || (a.verdict === "yeu" ? rate(a) - rate(b) : rate(b) - rate(a)) || b.fights - a.fights);

  return (
    <>
      <div className="head">
        <div><h1>Chỉ số trận</h1><p className="lead">Máy xem các trận thật và báo loại quân, tướng hay phe nào quá mạnh hoặc quá yếu, để bạn chỉnh lại chỉ số. Đây không phải dấu hiệu gian lận, muốn tìm người gian lận thì vào <Link href="/dieu-tra">Điều tra gian lận</Link>.</p></div>
        <Views at="thong-ke" />
      </div>
      {fought.error && <p className="error" role="alert">{fought.error}</p>}
      {fought.data && alerts.length > 0 && (
        <section className="panel">
          <header><h2>{alerts.length} chỗ mất cân bằng</h2><span className="muted">{num(fought.data.versions[0]!.fights)} trận trong {span} ngày qua</span></header>
          <ul className="alerts">
            {alerts.map((r) => {
              const tune = tuneAt(r.group, r.key);
              return (
                <li key={`${r.group}:${r.key}`} data-level={r.off >= SERIOUS ? 3 : 2}>
                  <span className="tag" data-level={r.off >= SERIOUS ? 3 : 2}>{r.off >= SERIOUS ? "Nặng" : "Nhẹ"}</span>
                  <div><b>{r.group === "quan" ? "" : `${GROUP_NAME[r.group]} `}{nameOf(r.group, r.key)} đang quá {r.verdict === "manh" ? "mạnh" : "yếu"}</b><span>{story(r, r.was)}</span></div>
                  {tune ? <Link className="button" href={`/chi-so?nhom=${tune}`}>Chỉnh lại</Link> : <span className="muted">Phe không có chỉ số riêng</span>}
                </li>
              );
            })}
          </ul>
        </section>
      )}
      {fought.data && alerts.length === 0 && (known
        ? <p className="good">Chưa thấy quân, tướng hay phe nào quá mạnh hoặc quá yếu.</p>
        : <p className="panel empty">Chưa đủ trận để biết bên nào quá mạnh hay quá yếu. Cần từ {BATTLE_STATS.fights} trận ngang sức của ít nhất {BATTLE_STATS.players} người.</p>)}

      <details className="panel about" id="so-lieu" open={Object.keys(asked).length > 0}>
        <summary>Số liệu đầy đủ</summary>
        <div className="filters">
          <nav className="tabs" aria-label="Loại trận">{(["nguoi", "thu"] as const).map((s) => <Link key={s} href={path({ tran: s })} aria-current={s === sides ? "page" : undefined}>{SIDE_NAME[s]}</Link>)}</nav>
          <nav className="tabs" aria-label="So theo">{BATTLE_GROUPS.map((g) => <Link key={g} href={path({ theo: g })} aria-current={g === group ? "page" : undefined}>{GROUP_NAME[g]}</Link>)}</nav>
          <nav className="tabs" aria-label="Khoảng thời gian">{SPANS.map((s) => <Link key={s} href={path({ ngay: String(s) })} aria-current={s === span ? "page" : undefined}>{s} ngày</Link>)}</nav>
          {data && data.versions.length > 1 && (
            <nav className="tabs" aria-label="Bản chỉ số">
              {data.versions.slice(0, 8).map((v) => <Link key={v.version} href={path({ ban: String(v.version) })} aria-current={v.version === version ? "page" : undefined}>{versionName(v.version)}</Link>)}
              <Link href={path({ ban: "tat_ca" })} aria-current={version === null ? "page" : undefined}>Gộp mọi bản</Link>
            </nav>
          )}
        </div>
        {error ? <p className="error" role="alert">{error}</p> : rows.length === 0 ? <p className="empty">Chưa có trận nào trong khoảng này.</p> : (
          <table className="fights">
            <thead><tr><th>{GROUP_NAME[group]}</th><th>Thắng khi ngang sức</th>{before !== undefined && <th>Trước đó, {versionName(before).toLowerCase()}</th>}<th>Quân gục mỗi trận</th><th>Mọi lượt ra trận</th></tr></thead>
            <tbody>{rows.map((r) => {
              const [low, high] = winRange(r.won, r.even);
              const was = old.get(r.key);
              return (
                <tr key={r.key}>
                  <td><b>{nameOf(group, r.key)}</b>{people && <span className={VERDICT[r.verdict].tag}>{VERDICT[r.verdict].name}</span>}</td>
                  <td className="won">
                    {r.even === 0 ? <span className="muted">Chưa có lượt ngang sức</span> : (
                      <>
                        <span className="range" aria-hidden="true"><i style={{ left: `${low * 100}%`, right: `${(1 - high) * 100}%` }} /><u style={{ left: `${rate(r) * 100}%` }} /></span>
                        <span><strong>{percent(rate(r))}</strong> <span className="muted">{num(r.won)} trên {num(r.even)} lượt, {num(r.players)} người</span></span>
                      </>
                    )}
                  </td>
                  {before !== undefined && <td data-label={`Trước đó, ${versionName(before).toLowerCase()}`}>{was?.even ? <span>{percent(rate(was))} <span className="muted">trong {num(was.even)} lượt</span></span> : <span className="muted">Chưa có</span>}</td>}
                  <td data-label="Quân gục mỗi trận">{r.even ? percent(r.lost) : <span className="muted">Chưa có</span>}</td>
                  <td data-label="Mọi lượt ra trận">{num(r.fights)}</td>
                </tr>
              );
            })}</tbody>
          </table>
        )}
        <details>
          <summary>Cách tính</summary>
          <ul>
            <li>Hai bên ngang sức là khi sức chênh nhau không quá {percent(BATTLE_STATS.even - 1)}, đã tính số lính, bậc lính, đói, mỏi và các phần cộng sức. Chưa tính tướng. Tướng đi một mình thì không tính.</li>
            <li>{people ? "Bỏ những lượt hai bên cùng loại, vì lúc đó luôn một thắng một thua." : "Thú không có tướng và phe, nên bảng này chỉ cho biết đánh thú bằng gì thì dễ hơn."}</li>
              {group === "quan" && <li>Mỗi đạo tính theo loại quân chiếm từ một nửa trở lên. Các loại quân khắc nhau, nên loại hay gặp đúng kèo khắc sẽ có tỉ lệ cao hơn.</li>}
            <li>Vạch là tỉ lệ thắng, dải màu là khoảng có thể xảy ra vì may rủi, nét đứng ở giữa là 50%.</li>
              {people && <li>Chỉ kết luận khi có từ {BATTLE_STATS.fights} lượt của ít nhất {BATTLE_STATS.players} người, và cả dải màu nằm hẳn một phía của 50%.</li>}
          </ul>
        </details>
      </details>
    </>
  );
}
