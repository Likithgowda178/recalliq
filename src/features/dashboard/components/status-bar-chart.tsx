"use client";

import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

import {
  ChartLegend,
  ChartTable,
  ChartTooltip,
  statusSeries,
} from "@/features/dashboard/components/chart-parts";

export type StatusRow = {
  label: string;
  solved: number;
  attempted: number;
  notStarted?: number;
};

type StatusBarChartProps = {
  /** Read by screen readers in place of the drawing. */
  caption: string;
  rowHeader: string;
  rows: StatusRow[];
  statuses: (keyof typeof statusSeries)[];
  /** "vertical" bars stand up. "horizontal" bars run along the page. */
  direction: "vertical" | "horizontal";
};

const axis = {
  tickLine: false,
  axisLine: false,
  tick: { fill: "var(--muted-foreground)", fontSize: 12 },
} as const;

/** Stacked bars that split a count by status. */
export function StatusBarChart({
  caption,
  rowHeader,
  rows,
  statuses,
  direction,
}: StatusBarChartProps) {
  const series = statuses.map((status) => statusSeries[status]);
  const isVertical = direction === "vertical";
  const countAxis = { ...axis, type: "number", allowDecimals: false } as const;
  const labelAxis = { ...axis, type: "category", dataKey: "label" } as const;

  return (
    <div>
      <ChartLegend series={series} />
      <ChartTable
        caption={caption}
        rowHeader={rowHeader}
        series={series}
        rows={rows}
      />
      <div aria-hidden="true" className="h-52">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart
            data={rows}
            // Recharts names layouts after the value axis, not the bars.
            layout={isVertical ? "horizontal" : "vertical"}
            margin={{ top: 4, right: 8, bottom: 0, left: 0 }}
            accessibilityLayer={false}
          >
            <CartesianGrid
              vertical={!isVertical}
              horizontal={isVertical}
              stroke="var(--border)"
            />
            {isVertical ? (
              <>
                <XAxis {...labelAxis} />
                <YAxis {...countAxis} width={28} />
              </>
            ) : (
              <>
                <XAxis {...countAxis} />
                <YAxis {...labelAxis} width={64} />
              </>
            )}
            <Tooltip
              cursor={{ fill: "var(--muted)", opacity: 0.6 }}
              content={<ChartTooltip series={series} />}
            />
            {series.map(({ key, color }) => (
              <Bar
                key={key}
                dataKey={key}
                stackId="status"
                fill={color}
                // A line in the card colour leaves a gap between the parts.
                stroke="var(--card)"
                strokeWidth={2}
                maxBarSize={24}
                radius={4}
                // An animation would start over whenever the width changes.
                isAnimationActive={false}
              />
            ))}
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
