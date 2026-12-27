"use client";

import { AreaChart, ChartTooltip, LineChart } from "@mantine/charts";
import { Text, Title } from "@mantine/core";
import type { LoadPoint, LoadStats } from "@game/shared";
import { num } from "./format.ts";

const HOUR = 3_600_000;
const DAY = 24 * HOUR;
/** Giờ Việt Nam lệch chừng này so với giờ gốc, để vạch chia rơi đúng giờ tròn và nửa đêm. */
const ZONE = 7 * HOUR;
const hour = new Intl.DateTimeFormat("vi-VN", { hour: "2-digit", minute: "2-digit", timeZone: "Asia/Ho_Chi_Minh" });
const dayMonth = new Intl.DateTimeFormat("vi-VN", { day: "2-digit", month: "2-digit", timeZone: "Asia/Ho_Chi_Minh" });
/** Trình duyệt viết "21-12", người Việt quen "21/12". */
const date = (at: number) => dayMonth.format(at).replace("-", "/");
const percent = (part: number) => `${Math.round(part * 100)}%`;
const PEOPLE = [{ name: "online", label: "Người trực tuyến", color: "#0088a8" }];
const POWER = [{ name: "cpu", label: "CPU", color: "#c97b10" }, { name: "ram", label: "RAM", color: "#7a5bbf" }];

/** Vạch chia thời gian, tối đa khoảng tám vạch. */
function ticksOf(from: number, to: number): number[] {
  const gap = [3 * HOUR, 6 * HOUR, DAY, 2 * DAY, 5 * DAY, 10 * DAY].find((g) => (to - from) / g <= 8.5) ?? 10 * DAY;
  const ticks = [];
  for (let at = Math.ceil((from + ZONE) / gap) * gap - ZONE; at <= to; at += gap) ticks.push(at);
  return ticks;
}
/** Chỗ máy chủ tắt thì chèn ô trống, để đường vẽ bị hở chứ không nối bừa. */
function withGaps(points: readonly LoadPoint[], step: number) {
  return points.flatMap((p, i) => {
    const before = points[i - 1];
    return before && p.at - before.at > step * 1.5 ? [{ at: before.at + step, online: null, cpu: null, ram: null }, p] : [p];
  });
}

/** Số người ở trên, CPU và RAM ở dưới, chung một trục thời gian để nhìn là thấy đông người thì máy nặng tới đâu. */
export function LoadChart({ stats, power = true }: { stats: Pick<LoadStats, "from" | "to" | "step" | "points">; power?: boolean }) {
  const { from, to, step, points } = stats;
  if (points.length < 2) return <Text c="dimmed" ta="center" py="xl">Mới bắt đầu ghi. Vài phút nữa sẽ có biểu đồ.</Text>;
  const data = withGaps(points, step);
  const long = to - from > 1.5 * DAY;
  const shared = (series: typeof PEOPLE, text: (n: number) => string) => ({
    h: 180, data, dataKey: "at", series, withDots: false, curveType: "linear" as const, connectNulls: false, strokeWidth: 2, valueFormatter: text,
    xAxisProps: { type: "number" as const, domain: [from, to], ticks: ticksOf(from, to), tickFormatter: (at: number) => (long ? date(at) : hour.format(at)) },
    tooltipProps: { content: ({ label, payload }: { label?: unknown; payload?: readonly Record<string, any>[] }) => Number.isFinite(label) && <ChartTooltip label={`${hour.format(label as number)} ngày ${date(label as number)}`} payload={payload} series={series} valueFormatter={text} /> },
  });
  return (
    <div className="pad">
      {power && <Title order={3}>Người trực tuyến</Title>}
      <AreaChart {...shared(PEOPLE, num)} yAxisProps={{ allowDecimals: false, width: 40, domain: [0, "auto"] }} />
      {power && (
        <>
          <Title order={3}>Sức máy</Title>
          <LineChart {...shared(POWER, percent)} withLegend yAxisProps={{ width: 40, domain: [0, 1], ticks: [0, 0.5, 1] }} />
          <Text c="dimmed" size="xs">Rê chuột hoặc chạm vào biểu đồ để xem từng lúc. Chỗ hở là lúc máy chủ tắt.</Text>
        </>
      )}
    </div>
  );
}
