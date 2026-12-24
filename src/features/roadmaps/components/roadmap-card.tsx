import Link from "next/link";

import { ProgressMeter } from "@/components/shared/progress-meter";
import { Badge } from "@/components/ui/badge";
import type { RoadmapSummary } from "@/features/roadmaps/service";
import { roadmapCategoryLabels } from "@/features/roadmaps/types";

export function RoadmapCard({ roadmap }: { roadmap: RoadmapSummary }) {
  const { id, title, description, category, total, solved, startedAt, isOwn } =
    roadmap;

  return (
    <article className="relative flex h-full flex-col rounded-xl border bg-card p-4 transition-colors hover:border-primary/50">
      <div className="flex items-start justify-between gap-3">
        <h2 className="min-w-0 font-medium break-words">
          <Link
            href={`/roadmaps/${id}`}
            className="after:absolute after:inset-0"
          >
            {title}
          </Link>
        </h2>
        {startedAt ? <Badge>Started</Badge> : null}
      </div>
      {description ? (
        <p className="mt-1 text-sm text-pretty break-words text-muted-foreground">
          {description}
        </p>
      ) : null}
      <div className="mt-auto pt-4">
        {total > 0 ? (
          <ProgressMeter
            label={`${Math.floor((solved / total) * 100)}% complete`}
            value={solved}
            max={total}
          />
        ) : (
          <p className="text-sm text-muted-foreground">
            {isOwn ? "No problems added yet" : "Problem list not included yet"}
          </p>
        )}
        <p className="mt-3 text-sm text-muted-foreground">
          {roadmapCategoryLabels[category]}
        </p>
      </div>
    </article>
  );
}
