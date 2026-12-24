import Link from "next/link";

type StatTileProps = {
  label: string;
  value: string | number;
  detail?: string;
  href?: string;
};

/** One headline number. The whole tile is a link when it has an address. */
export function StatTile({ label, value, detail, href }: StatTileProps) {
  return (
    <div className="relative rounded-xl border bg-card p-4 transition-colors has-[a]:hover:border-primary/50">
      <dt className="text-sm text-muted-foreground">
        {href ? (
          <Link href={href} className="after:absolute after:inset-0">
            {label}
          </Link>
        ) : (
          label
        )}
      </dt>
      <dd className="mt-1">
        <span className="text-2xl font-semibold tracking-tight">{value}</span>
        {detail ? (
          <span className="mt-0.5 block text-sm text-muted-foreground">
            {detail}
          </span>
        ) : null}
      </dd>
    </div>
  );
}
