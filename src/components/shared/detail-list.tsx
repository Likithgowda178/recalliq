import type { ReactNode } from "react";

type DetailListProps = { items: { label: string; value: ReactNode }[] };

/** Facts about one record. Empty values are shown as "Not set". */
export function DetailList({ items }: DetailListProps) {
  return (
    <dl className="space-y-3">
      {items.map(({ label, value }) => (
        <div
          key={label}
          className="flex items-center justify-between gap-4 text-right"
        >
          <dt className="shrink-0 text-muted-foreground">{label}</dt>
          <dd className="min-w-0 break-words">
            {value || <span className="text-muted-foreground">Not set</span>}
          </dd>
        </div>
      ))}
    </dl>
  );
}
