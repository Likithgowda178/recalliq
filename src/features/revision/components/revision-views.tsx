import Link from "next/link";

import { cn } from "@/lib/utils";

export const revisionViews = ["due", "overdue", "upcoming", "history"] as const;
export type RevisionView = (typeof revisionViews)[number];

const labels: Record<RevisionView, string> = {
  due: "Due",
  overdue: "Overdue",
  upcoming: "Upcoming",
  history: "History",
};

type RevisionViewsProps = {
  current: RevisionView;
  counts: Partial<Record<RevisionView, number>>;
};

/** Links styled as tabs, because each view has its own address and pages. */
export function RevisionViews({ current, counts }: RevisionViewsProps) {
  return (
    <nav aria-label="Revision lists" className="max-w-full overflow-x-auto">
      <ul className="inline-flex h-9 items-center rounded-lg bg-muted p-[3px]">
        {revisionViews.map((view) => (
          <li key={view} className="h-full">
            <Link
              href={view === "due" ? "/revision" : `/revision?view=${view}`}
              aria-current={view === current ? "page" : undefined}
              scroll={false}
              className={cn(
                "flex h-full items-center gap-1.5 rounded-md px-2.5 text-sm font-medium whitespace-nowrap text-muted-foreground hover:text-foreground sm:px-3",
                view === current && "bg-background text-foreground shadow-sm",
              )}
            >
              {labels[view]}
              {counts[view] ? (
                <span className="text-xs tabular-nums">{counts[view]}</span>
              ) : null}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
