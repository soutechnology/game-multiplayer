import { Table, TableScrollContainer, TableTbody, TableTd, TableTh, TableThead, TableTr, Text } from "@mantine/core";
import type { Metadata } from "next";
import {
  BATTLE_GROUPS, BATTLE_STATS, FLYERS, REGIONALS, SHIPS, battleVerdict, winRange, type Balance, type BattleGroup, type BattleRow, type BattleSides, type BattleStats,
} from "@game/shared";
import { load } from "../../../../lib/api.ts";
import { num } from "../../../../lib/format.ts";
import { Empty, LinkButton, LinkTabs, PageHead, Panel, Say, Tag, TextLink } from "../../../../lib/ui.tsx";
import { nameOf } from "../names.ts";
import { Views } from "../Views.tsx";

export const metadata: Metadata = { title: "Thống kê trận" };

const SPANS = [7, 30, 100];
const SIDE_NAME: Record<BattleSides, string> = { nguoi: "Đánh người", thu: "Đánh thú" };
const GROUP_NAME: Record<BattleGroup, string> = { quan: "Loại quân", tuong: "Tướng", phe: "Phe" };
const VERDICT: Record<Balance, { name: string; color: string }> = {
  manh: { name: "Quá mạnh", color: "red" }, yeu: { name: "Quá yếu", color: "yellow" }, can_bang: { name: "Cân bằng", color: "teal" }, it: { name: "Chưa đủ trận", color: "gray" },
};
const ORDER: Balance[] = ["manh", "yeu", "can_bang", "it"];
/** Tỉ lệ thắng xa một nửa từ mức này thì là mất cân bằng nặng. */
const SERIOUS = 0.1;
const percent = (n: number) => `${num(n * 100 + 0.5)}%`;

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
      <PageHead title="Chỉ số trận" lead={<>Máy xem các trận thật và báo loại quân, tướng hay phe nào quá mạnh hoặc quá yếu, để bạn chỉnh lại chỉ số. Đây không phải dấu hiệu gian lận, muốn tìm người gian lận thì vào <TextLink href="/dieu-tra">Điều tra gian lận</TextLink>.</>}>
        <Views at="thong-ke" />
      </PageHead>
      {fought.error && <Say tone="bad">{fought.error}</Say>}
      {fought.data && alerts.length > 0 && (
        <Panel title={`${alerts.length} chỗ mất cân bằng`} aside={<Text c="dimmed">{num(fought.data.versions[0]!.fights)} trận trong {span} ngày qua</Text>}>
          <ul className="alerts">
            {alerts.map((r) => {
              const tune = tuneAt(r.group, r.key);
              return (
                <li key={`${r.group}:${r.key}`} data-level={r.off >= SERIOUS ? 3 : 2}>
                  <Tag level={r.off >= SERIOUS ? 3 : 2}>{r.off >= SERIOUS ? "Nặng" : "Nhẹ"}</Tag>
                  <div><b>{r.group === "quan" ? "" : `${GROUP_NAME[r.group]} `}{nameOf(r.group, r.key)} đang quá {r.verdict === "manh" ? "mạnh" : "yếu"}</b><Text c="dimmed">{story(r, r.was)}</Text></div>
                  {tune ? <LinkButton size="xs" href={`/chi-so?nhom=${tune}&goi-y=${r.key}&ngay=${span}`}>Gợi ý chỉnh</LinkButton> : <Text c="dimmed">Phe không có chỉ số riêng</Text>}
                </li>
              );
            })}
          </ul>
        </Panel>
      )}
      {fought.data && alerts.length === 0 && (known
        ? <Say tone="good">Chưa thấy quân, tướng hay phe nào quá mạnh hoặc quá yếu.</Say>
        : <Panel><Empty>Chưa đủ trận để biết bên nào quá mạnh hay quá yếu. Cần từ {BATTLE_STATS.fights} trận ngang sức của ít nhất {BATTLE_STATS.players} người.</Empty></Panel>)}

      <details className="fold" id="so-lieu" open={Object.keys(asked).length > 0}>
        <summary>Số liệu đầy đủ</summary>
        <div className="filters">
          <LinkTabs label="Loại trận" items={(["nguoi", "thu"] as const).map((s) => ({ href: path({ tran: s }), name: SIDE_NAME[s], active: s === sides }))} />
          <LinkTabs label="So theo" items={BATTLE_GROUPS.map((g) => ({ href: path({ theo: g }), name: GROUP_NAME[g], active: g === group }))} />
          <LinkTabs label="Khoảng thời gian" items={SPANS.map((s) => ({ href: path({ ngay: String(s) }), name: `${s} ngày`, active: s === span }))} />
          {data && data.versions.length > 1 && (
            <LinkTabs label="Bản chỉ số" items={[...data.versions.slice(0, 8).map((v) => ({ href: path({ ban: String(v.version) }), name: versionName(v.version), active: v.version === version })), { href: path({ ban: "tat_ca" }), name: "Gộp mọi bản", active: version === null }]} />
          )}
        </div>
        {error ? <Say tone="bad">{error}</Say> : rows.length === 0 ? <Empty>Chưa có trận nào trong khoảng này.</Empty> : (
          <TableScrollContainer minWidth={640}>
            <Table className="fights" horizontalSpacing="md" tabularNums>
              <TableThead><TableTr><TableTh>{GROUP_NAME[group]}</TableTh><TableTh w="40%">Thắng khi ngang sức</TableTh>{before !== undefined && <TableTh>Trước đó, {versionName(before).toLowerCase()}</TableTh>}<TableTh>Quân gục mỗi trận</TableTh><TableTh>Mọi lượt ra trận</TableTh></TableTr></TableThead>
              <TableTbody>{rows.map((r) => {
                const [low, high] = winRange(r.won, r.even);
                const was = old.get(r.key);
                return (
                  <TableTr key={r.key}>
                    <TableTd><b>{nameOf(group, r.key)}</b> {people && <Tag color={VERDICT[r.verdict].color}>{VERDICT[r.verdict].name}</Tag>}</TableTd>
                    <TableTd>
                      {r.even === 0 ? <Text c="dimmed">Chưa có lượt ngang sức</Text> : (
                        <>
                          <span className="range" aria-hidden="true"><i style={{ left: `${low * 100}%`, right: `${(1 - high) * 100}%` }} /><u style={{ left: `${rate(r) * 100}%` }} /></span>
                          <Text><strong>{percent(rate(r))}</strong> <Text span c="dimmed">{num(r.won)} trên {num(r.even)} lượt, {num(r.players)} người</Text></Text>
                        </>
                      )}
                    </TableTd>
                    {before !== undefined && <TableTd>{was?.even ? <span>{percent(rate(was))} <Text span c="dimmed">trong {num(was.even)} lượt</Text></span> : <Text c="dimmed">Chưa có</Text>}</TableTd>}
                    <TableTd>{r.even ? percent(r.lost) : <Text c="dimmed">Chưa có</Text>}</TableTd>
                    <TableTd>{num(r.fights)}</TableTd>
                  </TableTr>
                );
              })}</TableTbody>
            </Table>
          </TableScrollContainer>
        )}
        <details className="inner">
          <summary>Cách tính</summary>
          <ul className="how">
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
