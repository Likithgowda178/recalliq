"use client";

import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

import {
  ChartTable,
  ChartTooltip,
  type ChartSeries,
} from "@/components/shared/chart-parts";

const series: ChartSeries[] = [
  { key: "score", label: "Score", color: "var(--primary)" },
];
const axis = {
  tickLine: false,
  axisLine: false,
  tick: { fill: "var(--muted-foreground)", fontSize: 12 },
} as const;

type ScoreLineChartProps = {
  /** Read by screen readers in place of the drawing. */
  caption: string;
  rowHeader: string;
  /** A row without a score leaves a gap in the line. */
  rows: { label: string; score: number | null }[];
};

/** How a score out of 100 changed over time. */
export function ScoreLineChart({
  caption,
  rowHeader,
  rows,
}: ScoreLineChartProps) {
  return (
    <div>
      <ChartTable
        caption={caption}
        rowHeader={rowHeader}
        series={series}
        rows={rows.map(({ label, score }) => ({
          label,
          score: score ?? "No score",
        }))}
      />
      <div aria-hidden="true" className="h-52">
        <ResponsiveContainer width="100%" height="100%" minHeight={208}>
          <LineChart
            data={rows}
            margin={{ top: 8, right: 16, bottom: 0, left: 0 }}
            accessibilityLayer={false}
          >
            <CartesianGrid vertical={false} stroke="var(--border)" />
            <XAxis {...axis} dataKey="label" padding={{ left: 12 }} />
            <YAxis
              {...axis}
              domain={[0, 100]}
              ticks={[0, 25, 50, 75, 100]}
              width={32}
            />
            <Tooltip
              cursor={{ stroke: "var(--muted-foreground)" }}
              content={<ChartTooltip series={series} />}
            />
            <Line
              dataKey="score"
              stroke="var(--primary)"
              strokeWidth={2}
              dot={{
                r: 4,
                fill: "var(--primary)",
                stroke: "var(--card)",
                strokeWidth: 2,
              }}
              activeDot={{ r: 5 }}
              isAnimationActive={false}
            />
          </LineChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
