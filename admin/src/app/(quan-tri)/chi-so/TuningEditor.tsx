"use client";

import { Alert, Badge, Button, Group, Paper, Table, TableScrollContainer, TableTbody, TableTd, TableTh, TableThead, TableTr, Text, TextInput } from "@mantine/core";
import { useMemo, useState, useTransition, type ReactNode } from "react";
import { BATTLE_KINDS, BATTLE_KIND_NAME, BEAST, BEASTS, BRANCH, BRANCHES, FLYERS, GEAR, GEAR_KINDS, GRADES, GRADE_NAME, GENERAL, GENERALS, GIFT, LAND_KEYS, LEAD_KEYS, REGIONALS, RULE_KEYS, SHIPS, STAT_KEYS, STAT_NAME, TIERS, orderText, type Troop, type TuningList } from "@game/shared";
import { retune } from "../../../lib/actions.ts";
import { when } from "../../../lib/format.ts";
import { FIELDS, LAND_NAME, LEAD_NAME, RULE_NAME, TIME_KEYS, TIME_NAME, changesOf, fromDraft, inCell, isBad, stalemates, toDraft } from "./draft.ts";
import { Trial } from "./Trial.tsx";

const GROUPS = [
  { id: "quan", name: "Quân", has: BRANCHES.flatMap((b) => [`branch.${b}.`, `speed.${b}`]) },
  { id: "quan_vung", name: "Quân vùng", has: [...REGIONALS.flatMap((b) => [`branch.${b}.`, `speed.${b}`]), "land."] },
  { id: "thuyen", name: "Thuyền", has: SHIPS.flatMap((b) => [`branch.${b}.`, `speed.${b}`]) },
  { id: "quan_bay", name: "Quân bay", has: FLYERS.flatMap((b) => [`branch.${b}.`, `speed.${b}`]) },
  { id: "tuong", name: "Tướng", has: ["leader.", "lead.", "gear."] },
  { id: "thu", name: "Thú", has: ["beast."] },
  { id: "bac", name: "Bậc quân", has: ["tier.", "power."] },
  { id: "luat", name: "Luật trận", has: ["rules."] },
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
      <TableTd key={path} className={changed ? "changed" : ""}>
        <TextInput size="xs" miw={76} type="number" step="any" min={min} max={max} aria-label={FIELDS.get(path)!.name} error={isBad(path, draft[path]!)} value={draft[path]} onChange={(e) => edit({ ...draft, [path]: e.target.value })} />
        {changed && <small>trước là {plain.format(Number(saved[path]))}</small>}
      </TableTd>
    );
  };
  /** Bảng ô nhập, cuộn ngang được trên điện thoại. */
  const grid = (head: ReactNode[], rows: ReactNode) => (
    <TableScrollContainer minWidth={640}>
      <Table verticalSpacing={4}>
        <TableThead><TableTr>{head.map((h, i) => <TableTh key={i}>{h}</TableTh>)}</TableTr></TableThead>
        <TableTbody>{rows}</TableTbody>
      </Table>
    </TableScrollContainer>
  );
  const troops = (kinds: readonly Troop[]) => grid(["Loại quân", ...STAT_KEYS.map((k) => STAT_NAME[k]), "Tốc độ đi (ô/giây)"],
    kinds.map((b) => <TableTr key={b}><TableTh>{BRANCH[b].name}{BRANCH[b].role !== b && ` (${BRANCH[BRANCH[b].role].name})`}</TableTh>{STAT_KEYS.map((k) => cell(`branch.${b}.${k}`))}{cell(`speed.${b}`)}</TableTr>));
  const send = () => start(async () => {
    if (!tuning) return;
    const result = await retune({ base: list.live, tuning, note }).catch(() => ({ error: "Mất kết nối. Tải lại trang để xem đã áp dụng chưa." }));
    if (result?.error) setFailed(result.error);
  });

  const hint = (text: string) => <Text c="dimmed">{text}</Text>;
  const body: Record<Group, () => ReactNode> = {
    quan: () => <>{hint("Số của lính bậc 1. Bậc cao hơn thì nhân thêm hệ số ở mục Bậc quân.")}{troops(BRANCHES)}</>,
    quan_vung: () => (
      <>
        {hint("Số của lính bậc 1. Khắc chế giống binh chủng chung cùng vai, ghi trong ngoặc.")}
        {troops(REGIONALS)}
        {grid(["Cộng trừ theo đất (%)", ...LAND_KEYS.map((k) => LAND_NAME[k])], <TableTr><TableTh>Quân vùng</TableTh>{LAND_KEYS.map((k) => cell(`land.${k}`))}</TableTr>)}
      </>
    ),
    thuyen: () => <>{hint("Số của thuyền bậc 1. Vai nhanh (Thuyền Khoét) khắc vai ném (Bè Lao), vai ném khắc vai nặng (Bè Húc), vai nặng khắc vai nhanh. Tên trong ngoặc là vai của thuyền.")}{troops(SHIPS)}</>,
    quan_bay: () => <>{hint("Số của quân bay bậc 1. Vai săn (Cưỡi Én) khắc vai thả (Quắp Đá), vai thả khắc vai đỡ (Cưỡi Kền), vai đỡ khắc vai săn. Quân đánh gần chỉ đánh được quân bay bằng nửa sức. Tên trong ngoặc là vai.")}{troops(FLYERS)}</>,
    tuong: () => (
      <>
        {hint("Sức của lệnh tướng là ở kỹ năng cấp 5, cấp 1 bằng một nửa. Số nhịp bằng 0 là lệnh có tác dụng ngoài trận hoặc sau trận.")}
        {grid(["Tướng", "Sức (%)", "Số nhịp", "Tác dụng đang dùng"], GENERALS.map((g) => <TableTr key={g}><TableTh>{GENERAL[g].name}</TableTh>{cell(`leader.${g}.power`)}{cell(`leader.${g}.beats`)}<TableTd>{GENERAL[g].order}. {orderText(g, 1, live.tuning)}</TableTd></TableTr>))}
        {grid(["Kỹ năng ở cấp 5 (%)", ...LEAD_KEYS.map((k) => LEAD_NAME[k])], <TableTr><TableTh>Mọi tướng</TableTh>{LEAD_KEYS.map((k) => cell(`lead.${k}`))}</TableTr>)}
        {grid(["Trang bị của tướng chính (%)", ...GRADES.map((g) => GRADE_NAME[g])], GEAR_KINDS.map((k) => <TableTr key={k}><TableTh>{GEAR[k].name}. {GEAR[k].effect}</TableTh>{GRADES.map((g) => cell(`gear.${k}.${g}`))}</TableTr>))}
      </>
    ),
    thu: () => <>{hint("Số của thú bậc 1.")}{grid(["Loài", ...STAT_KEYS.map((k) => STAT_NAME[k])], BEASTS.map((b) => <TableTr key={b}><TableTh>{BEAST[b].name}</TableTh>{STAT_KEYS.map((k) => cell(`beast.${b}.${k}`))}</TableTr>))}</>,
    bac: () => (
      <>
        {hint("Hệ số nhân vào tấn công, giáp, xuyên giáp và máu của cả quân lẫn thú. Tốc độ đánh giữ nguyên.")}
        {grid(["", ...TIERS.map((t) => `Bậc ${t}`)], <>
          <TableTr><TableTh>Hệ số sức</TableTh>{TIERS.map((t) => cell(`tier.${t}`))}</TableTr>
          <TableTr><TableTh>Lực chiến một lính</TableTh>{TIERS.map((t) => cell(`power.${t}`))}</TableTr>
        </>)}
        {hint("Lực chiến chỉ để hiển thị, xếp hạng và gợi ý đội hình, không đổi thắng thua. Để gần với hệ số sức thì con số mới đúng với sức đánh thật.")}
      </>
    ),
    luat: () => (
      <>
        {hint("Áp cho mọi trận. Chỉ số giáp, tấn công, máu của từng loại quân chỉnh ở các mục quân.")}
        {grid(["Luật", "Giá trị"], RULE_KEYS.map((k) => <TableTr key={k}><TableTh>{RULE_NAME[k]}</TableTh>{cell(`rules.${k}`)}</TableTr>))}
      </>
    ),
    thoi_gian: () => (
      <>
        {hint("Tính bằng giây. Số nhịp tối đa của một trận chỉnh ở mục Luật trận, mức dài nhất ở đây phải đủ cho số nhịp đó. Khi đánh thú, mức dài nhất là cho thú cấp 15, cấp thấp ngắn hơn theo tỷ lệ.")}
        {grid(["Loại trận", ...TIME_KEYS.map((k) => TIME_NAME[k])], BATTLE_KINDS.map((b) => <TableTr key={b}><TableTh>{BATTLE_KIND_NAME[b]}</TableTh>{TIME_KEYS.map((k) => cell(`time.${b}.${k}`))}</TableTr>))}
      </>
    ),
    danh_thu: () => <Trial live={live.tuning} draft={tuning} />,
    ban_cu: () => (
      <ul className="list">
        {list.versions.map((v) => (
          <li key={v.version} className="row">
            <div><Group gap={6}><b>{v.version === 0 ? "Bộ số mặc định" : `Bản ${v.version}`}</b>{v.version === list.live && <Badge color="teal" variant="light" radius="sm">Đang dùng</Badge>}</Group><Text>{v.note}{v.at > 0 && <Text span c="dimmed"> {v.admin}, {when(v.at)}</Text>}</Text></div>
            {v.version !== list.live && <Button variant="default" size="xs" onClick={() => { edit(toDraft(v.tuning)); setNote(v.version === 0 ? "Quay lại mặc định" : `Quay lại bản ${v.version}`); }}>Lấy lại bản này</Button>}
          </li>
        ))}
      </ul>
    ),
  };

  return (
    <>
      <Group gap={4} role="group" aria-label="Nhóm chỉ số">
        {GROUPS.map((g) => {
          const count = changes.filter((c) => g.has.some((start) => c.path.startsWith(start))).length;
          return <Button key={g.id} size="xs" variant={g.id === group ? "filled" : "default"} aria-pressed={g.id === group} onClick={() => setGroup(g.id)} rightSection={count > 0 ? <Badge color="yellow.4" c="dark" size="sm" aria-label={`${count} chỗ đã sửa`}>{count}</Badge> : null}>{g.name}</Button>;
        })}
      </Group>
      <Paper component="section" withBorder className={`panel tuning ${group === "ban_cu" ? "" : "pad"}`}>{body[group]()}</Paper>

      {changes.length > 0 && (
        <section className="save" aria-label="Áp dụng thay đổi">
          {error && <Alert color="red" py={8} role="alert">{error}</Alert>}
          {newlyStuck.length > 0 && <Alert color="yellow" py={8}>Với số này, {newlyStuck.length} cặp quân ngang số đánh hết {tuning!.rules.maxBeats} nhịp vẫn chưa ngã ngũ, nên bên giữ luôn thắng: {newlyStuck.slice(0, 6).join("; ")}{newlyStuck.length > 6 && "; và các cặp khác"}. Tăng tấn công hoặc giảm máu, giáp.</Alert>}
          {failed && <Alert color="red" py={8} role="alert">{failed}</Alert>}
          {checking && <Text fw={600}>Mọi người đang chơi sẽ dùng số mới ngay. Trận đang đánh giữ kết quả cũ. Bạn quay lại bản cũ được.</Text>}
          <details><summary>{changes.length} chỗ đã sửa, chưa áp dụng</summary><ul>{changes.map((c) => <li key={c.path}>{c.name}: {plain.format(c.before)} thành <strong>{plain.format(c.after)}</strong></li>)}</ul></details>
          <Group gap="xs">
            <TextInput flex="1 1 240px" value={note} maxLength={GIFT.noteLength} onChange={(e) => setNote(e.target.value)} placeholder="Ghi chú vì sao đổi (không bắt buộc)" aria-label="Ghi chú vì sao đổi, không bắt buộc" />
            <Button variant="default" disabled={pending} onClick={() => { edit(saved); setNote(""); }}>Bỏ thay đổi</Button>
            {checking ? <Button disabled={pending || !tuning} onClick={send}>{pending ? "Đang áp dụng…" : "Chắc chắn, áp dụng"}</Button>
              : <Button disabled={!tuning} onClick={() => setChecking(true)}>Áp dụng vào game</Button>}
          </Group>
        </section>
      )}
    </>
  );
}
