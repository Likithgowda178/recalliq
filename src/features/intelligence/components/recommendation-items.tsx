import Link from "next/link";
import { ExternalLink } from "lucide-react";

import type { Recommendation } from "@/features/intelligence/recommendations";
import {
  DifficultyBadge,
  StatusLabel,
} from "@/features/problems/components/problem-badges";
import { platformLabels } from "@/features/problems/types";

type RecommendationListProps = {
  items: Recommendation[];
  /** A match says something about the user, so beginners do not see one. */
  showMatch: boolean;
  topicName: (slug: string) => string;
};

export function RecommendationList({
  items,
  showMatch,
  topicName,
}: RecommendationListProps) {
  return (
    <ol className="space-y-3">
      {items.map(({ problem, score, reasons }) => (
        <li key={problem.id} className="rounded-xl border bg-card p-4 text-sm">
          <div className="flex items-start justify-between gap-3">
            <h3 className="min-w-0 text-base font-medium break-words">
              <Link
                href={`/problems/${problem.id}`}
                className="underline-offset-4 hover:underline"
              >
                {problem.title}
              </Link>
            </h3>
            <DifficultyBadge difficulty={problem.difficulty} />
          </div>
          <p className="mt-0.5 text-muted-foreground">
            {[
              platformLabels[problem.platform],
              problem.topics.map(topicName).join(", "),
              showMatch ? `Match ${score} of 100` : null,
            ]
              .filter(Boolean)
              .join(" · ")}
          </p>
          <ul
            aria-label="Why it is here"
            className="mt-3 list-disc space-y-1 pl-5"
          >
            {reasons.map((reason) => (
              <li key={reason}>{reason}</li>
            ))}
          </ul>
          <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2">
            {problem.status === "not_started" ? null : (
              <StatusLabel status={problem.status} />
            )}
            {problem.url ? (
              <a
                href={problem.url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-primary underline underline-offset-4"
              >
                Open on {platformLabels[problem.platform]}
                <span className="sr-only">
                  : {problem.title}, opens in a new tab
                </span>
                <ExternalLink className="size-3.5" aria-hidden="true" />
              </a>
            ) : null}
            <Link
              href={`/preparation/similar-problems?problem=${problem.id}`}
              className="text-primary underline underline-offset-4"
            >
              Similar problems
              <span className="sr-only"> to {problem.title}</span>
            </Link>
          </div>
        </li>
      ))}
    </ol>
  );
}

/** A short list inside a card, with the main reason for each problem. */
export function RecommendationLinks({ items }: { items: Recommendation[] }) {
  return (
    <ul className="divide-y">
      {items.map(({ problem, reasons }) => (
        <li
          key={problem.id}
          className="flex items-start justify-between gap-3 py-2.5 first:pt-0 last:pb-0"
        >
          <div className="min-w-0">
            <Link
              href={`/problems/${problem.id}`}
              className="font-medium break-words underline-offset-4 hover:underline"
            >
              {problem.title}
            </Link>
            <p className="break-words text-muted-foreground">{reasons[0]}</p>
          </div>
          <DifficultyBadge difficulty={problem.difficulty} />
        </li>
      ))}
    </ul>
  );
}
