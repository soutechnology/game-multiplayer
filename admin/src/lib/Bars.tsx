"use client";

import { BarChart, ChartTooltip } from "@mantine/charts";
import { num } from "./format.ts";

export interface BarDay { day: string; up: number; down?: number; color?: string; note?: string; odd?: boolean }

/** "2,2 Tr" thay cho "2.200.000", để trục không bị cắt chữ. */
const short = new Intl.NumberFormat("vi-VN", { notation: "compact", maximumFractionDigits: 1 });

/** Mỗi ngày một cột. Rê chuột vào cột thì đọc được số và lời giải thích. */
export function Bars({ days, unit, names }: { days: BarDay[]; unit: string; names: { up: string; down?: string } }) {
  const series = [{ name: "up", label: names.up, color: "#0088a8" }, ...(names.down ? [{ name: "down", label: names.down, color: "#c97b10" }] : [])];
  return (
    <div className="pad">
      <BarChart h={200} data={days} dataKey="day" series={series} withLegend={series.length > 1} referenceLines={days.filter((d) => d.odd).map((d) => ({ x: d.day, color: "red.6", strokeDasharray: "4 4", label: "Vọt", labelPosition: "insideTopRight" as const }))} valueFormatter={num} yAxisProps={{ width: 48, allowDecimals: false, tickFormatter: (n: number) => short.format(n) }} legendProps={{ itemSorter: () => 0 }} maxBarWidth={22}
        tooltipProps={{ content: ({ label, payload }) => Boolean(label) && <ChartTooltip label={<>{label} ({unit}){days.find((d) => d.day === label)?.note && <><br />{days.find((d) => d.day === label)!.note}</>}</>} payload={payload} series={series} valueFormatter={num} /> }} />
    </div>
  );
}
