import Link from "next/link";

type BarListProps = {
  items: {
    key: string;
    label: string;
    value: number;
    /** Shown after the number, such as "2 recent". */
    detail?: string;
    href?: string;
  }[];
};

/** Compares a few counts. The bars repeat the numbers and are decoration. */
export function BarList({ items }: BarListProps) {
  const largest = Math.max(1, ...items.map(({ value }) => value));

  return (
    <ul className="space-y-3 text-sm">
      {items.map(({ key, label, value, detail, href }) => (
        <li key={key}>
          <div className="flex items-baseline justify-between gap-3">
            {href ? (
              <Link
                href={href}
                className="min-w-0 break-words underline-offset-4 hover:underline"
              >
                {label}
              </Link>
            ) : (
              <span className="min-w-0 break-words">{label}</span>
            )}
            <span className="shrink-0 tabular-nums">
              {value}
              {detail ? (
                <span className="text-muted-foreground">, {detail}</span>
              ) : null}
            </span>
          </div>
          <div aria-hidden="true" className="mt-1 h-1.5 rounded-full bg-muted">
            <div
              className="h-full rounded-full bg-primary"
              style={{ width: `${(value / largest) * 100}%` }}
            />
          </div>
        </li>
      ))}
    </ul>
  );
}
