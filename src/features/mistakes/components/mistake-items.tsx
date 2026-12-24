import Link from "next/link";

import { Badge } from "@/components/ui/badge";
import type { MistakeSummary } from "@/features/mistakes/service";
import { mistakeCategoryLabels } from "@/features/mistakes/types";
import { formatDay } from "@/lib/utils/dates";

/** A short list of mistakes inside a card, such as those of one problem. */
export function MistakeItems({ mistakes }: { mistakes: MistakeSummary[] }) {
  return (
    <ul className="divide-y">
      {mistakes.map((mistake) => (
        <li key={mistake.id} className="py-2.5 first:pt-0 last:pb-0">
          <Link
            href={`/preparation/mistake-journal/${mistake.id}`}
            className="font-medium underline-offset-4 hover:underline"
          >
            {mistakeCategoryLabels[mistake.category]}
          </Link>
          <p className="line-clamp-2 break-words">{mistake.description}</p>
          {mistake.prevention ? (
            <p className="line-clamp-2 break-words text-muted-foreground">
              Next time: {mistake.prevention}
            </p>
          ) : null}
          <p className="text-muted-foreground">
            {formatDay(mistake.occurredOn)}
          </p>
        </li>
      ))}
    </ul>
  );
}

/** One mistake in the journal. The heading is a link that covers the card. */
export function MistakeCard({ mistake }: { mistake: MistakeSummary }) {
  return (
    <li className="relative flex min-w-0 flex-col rounded-xl border bg-card p-4 text-sm transition-colors hover:border-primary/50">
      <h3 className="text-base font-medium">
        <Link
          href={`/preparation/mistake-journal/${mistake.id}`}
          className="after:absolute after:inset-0"
        >
          {mistakeCategoryLabels[mistake.category]}
        </Link>
      </h3>
      <p className="mt-1 line-clamp-3 break-words">{mistake.description}</p>
      {mistake.prevention ? (
        <p className="mt-2 line-clamp-2 break-words text-muted-foreground">
          Next time: {mistake.prevention}
        </p>
      ) : null}
      {mistake.tags.length ? (
        <ul aria-label="Tags" className="mt-3 flex flex-wrap gap-1.5">
          {mistake.tags.map((tag) => (
            <li key={tag}>
              <Badge variant="secondary">{tag}</Badge>
            </li>
          ))}
        </ul>
      ) : null}
      <p className="mt-auto pt-3 break-words text-muted-foreground">
        {[mistake.problemTitle, formatDay(mistake.occurredOn)]
          .filter(Boolean)
          .join(" · ")}
      </p>
    </li>
  );
}
