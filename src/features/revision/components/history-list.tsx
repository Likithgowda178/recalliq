import Link from "next/link";

import { ConfidenceBadge } from "@/features/revision/components/confidence-badge";
import type { HistoryEntry } from "@/features/revision/service";
import { formatDay } from "@/lib/utils/dates";

type HistoryListProps = {
  entries: HistoryEntry[];
  /** Leave the title out on the page of the problem itself. */
  showTitle?: boolean;
};

export function HistoryList({ entries, showTitle = true }: HistoryListProps) {
  return (
    <ul className="divide-y">
      {entries.map((entry) => (
        <li
          key={entry.id}
          className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 py-3 first:pt-0 last:pb-0"
        >
          <div className="min-w-0">
            {showTitle ? (
              entry.problemId ? (
                <Link
                  href={`/problems/${entry.problemId}`}
                  className="font-medium break-words underline-offset-4 hover:underline"
                >
                  {entry.title}
                </Link>
              ) : (
                <span className="font-medium break-words">
                  {entry.title}{" "}
                  <span className="font-normal text-muted-foreground">
                    (deleted)
                  </span>
                </span>
              )
            ) : null}
            <p className={showTitle ? "text-muted-foreground" : "font-medium"}>
              Revised {formatDay(entry.revisedOn)}
            </p>
            <p className="text-muted-foreground">
              {entry.revisedOn === entry.dueOn
                ? "On time"
                : `Was due ${formatDay(entry.dueOn)}`}
              . Next date {formatDay(entry.nextOn)}
            </p>
          </div>
          <ConfidenceBadge confidence={entry.confidence} />
        </li>
      ))}
    </ul>
  );
}
