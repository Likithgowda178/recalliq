const revisions = [
  { x: 150, to: 40, label: "1st revision" },
  { x: 270, to: 36, label: "2nd" },
  { x: 410, to: 33, label: "3rd" },
];

/** A concept drawing, not data: each revision makes forgetting slower. */
export function RecallCurve() {
  return (
    <figure className="rounded-xl border bg-card p-4 sm:p-6">
      <svg
        viewBox="0 0 560 210"
        role="img"
        aria-label="Sketch of memory over time. Without revision it drops quickly. After each revision it returns to the top and then drops more slowly."
        className="h-auto w-full"
      >
        <path
          d="M40 16V170H548"
          fill="none"
          className="stroke-border"
          strokeWidth="1.5"
        />
        <path
          d="M40 32C70 96 110 150 540 160"
          fill="none"
          className="stroke-muted-foreground"
          strokeWidth="2"
          strokeDasharray="5 6"
        />
        <path
          d="M40 32C62 78 100 98 150 108V40C180 68 220 82 270 88V36C310 56 350 66 410 70V33C450 46 490 50 540 52"
          fill="none"
          className="stroke-primary"
          strokeWidth="3"
          strokeLinejoin="round"
          strokeLinecap="round"
        />
        {revisions.map(({ x, to, label }) => (
          <g key={label}>
            <circle cx={x} cy={to} r="5" className="fill-primary" />
            <path
              d={`M${x} 166v8`}
              className="stroke-muted-foreground"
              strokeWidth="1.5"
            />
            <text
              x={x}
              y="194"
              textAnchor="middle"
              className="fill-muted-foreground text-[22px] sm:text-[15px]"
            >
              {label}
            </text>
          </g>
        ))}
      </svg>
      <figcaption className="mt-3 flex flex-wrap gap-x-6 gap-y-1 text-sm text-muted-foreground">
        <span className="flex items-center gap-2">
          <span className="h-0.5 w-5 rounded bg-primary" aria-hidden="true" />
          With revision
        </span>
        <span className="flex items-center gap-2">
          <span
            className="w-5 border-t-2 border-dashed border-muted-foreground"
            aria-hidden="true"
          />
          Without revision
        </span>
        <span>Illustration, not measured data</span>
      </figcaption>
    </figure>
  );
}
