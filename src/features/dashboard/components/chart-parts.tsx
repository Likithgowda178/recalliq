"use client";

import type { TooltipContentProps } from "recharts";

export type ChartSeries = { key: string; label: string; color: string };

/** The same status has the same colour in every chart. */
export const statusSeries = {
  solved: { key: "solved", label: "Solved", color: "var(--chart-1)" },
  attempted: { key: "attempted", label: "Attempted", color: "var(--chart-2)" },
  notStarted: {
    key: "notStarted",
    label: "Not started",
    color: "var(--chart-3)",
  },
} satisfies Record<string, ChartSeries>;

export function ChartLegend({ series }: { series: ChartSeries[] }) {
  return (
    <ul className="mb-3 flex flex-wrap gap-x-4 gap-y-1 text-sm text-muted-foreground">
      {series.map(({ key, label, color }) => (
        <li key={key} className="flex items-center gap-1.5">
          <span
            aria-hidden="true"
            className="size-2.5 rounded-xs"
            style={{ background: color }}
          />
          {label}
        </li>
      ))}
    </ul>
  );
}

export function ChartTooltip({
  active,
  payload,
  label,
  series,
}: Partial<TooltipContentProps> & { series: ChartSeries[] }) {
  if (!active || !payload?.length) return null;
  const row = payload[0].payload as Record<string, number>;

  return (
    <div className="rounded-lg border bg-popover px-3 py-2 text-sm text-popover-foreground shadow-md">
      <p className="font-medium">{label}</p>
      <ul className="mt-1 space-y-0.5">
        {series.map(({ key, label: name, color }) => (
          <li key={key} className="flex items-center gap-1.5">
            <span
              aria-hidden="true"
              className="size-2.5 rounded-xs"
              style={{ background: color }}
            />
            <span className="text-muted-foreground">{name}</span>
            <span className="ml-auto pl-4 font-medium tabular-nums">
              {row[key]}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

type ChartTableProps = {
  caption: string;
  rowHeader: string;
  series: ChartSeries[];
  rows: ({ label: string } & Record<string, string | number>)[];
};

/** The numbers behind a chart, for screen readers. */
export function ChartTable({
  caption,
  rowHeader,
  series,
  rows,
}: ChartTableProps) {
  return (
    <table className="sr-only">
      <caption>{caption}</caption>
      <thead>
        <tr>
          <th scope="col">{rowHeader}</th>
          {series.map(({ key, label }) => (
            <th key={key} scope="col">
              {label}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {rows.map((row) => (
          <tr key={row.label}>
            <th scope="row">{row.label}</th>
            {series.map(({ key }) => (
              <td key={key}>{row[key]}</td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  );
}
