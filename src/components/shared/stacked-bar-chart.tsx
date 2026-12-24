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
  chartSeries,
} from "@/components/shared/chart-parts";

type SeriesName = keyof typeof chartSeries;
type ChartRow = { label: string } & Partial<Record<SeriesName, number>>;

type StackedBarChartProps = {
  /** Read by screen readers in place of the drawing. */
  caption: string;
  rowHeader: string;
  rows: ChartRow[];
  /** From the axis outwards. */
  parts: SeriesName[];
  /** "vertical" bars stand up. "horizontal" bars run along the page. */
  direction: "vertical" | "horizontal";
  /** Room for the names beside horizontal bars, in pixels. */
  labelWidth?: number;
};

const axis = {
  tickLine: false,
  axisLine: false,
  tick: { fill: "var(--muted-foreground)", fontSize: 12 },
} as const;

const ROW_HEIGHT = 28;

/** Stacked bars that split a count, such as problems by status. */
export function StackedBarChart({
  caption,
  rowHeader,
  rows,
  parts,
  direction,
  labelWidth = 64,
}: StackedBarChartProps) {
  const series = parts.map((part) => chartSeries[part]);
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
      <div
        aria-hidden="true"
        className="min-h-52"
        // Long lists of horizontal bars grow, so that every name is shown.
        style={{
          height: isVertical ? undefined : rows.length * ROW_HEIGHT + 30,
        }}
      >
        <ResponsiveContainer width="100%" height="100%" minHeight={208}>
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
                <YAxis {...labelAxis} width={labelWidth} interval={0} />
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
                stackId="total"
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
