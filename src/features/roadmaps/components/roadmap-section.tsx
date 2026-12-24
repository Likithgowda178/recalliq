"use client";

import { useState } from "react";
import Link from "next/link";
import { ChevronRight, ExternalLink } from "lucide-react";

import { DifficultyBadge } from "@/features/problems/components/problem-badges";
import { StatusSelect } from "@/features/problems/components/status-select";
import { platformLabels } from "@/features/problems/types";
import type { RoadmapDetails } from "@/features/roadmaps/service";

type RoadmapSectionProps = {
  section: RoadmapDetails["sections"][number];
  initiallyOpen: boolean;
};

export function RoadmapSection({
  section,
  initiallyOpen,
}: RoadmapSectionProps) {
  // Only the first value counts. Solving the last problem of a topic must not
  // close it while the user is still looking at it.
  const [open, setOpen] = useState(initiallyOpen);
  const { title, problems, solved } = section;

  return (
    <details
      open={open}
      onToggle={(event) => setOpen(event.currentTarget.open)}
      className="group rounded-xl border bg-card"
    >
      <summary className="flex cursor-pointer list-none items-center gap-2.5 rounded-xl px-4 py-3 outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50 [&::-webkit-details-marker]:hidden">
        <ChevronRight
          className="size-4 shrink-0 text-muted-foreground transition-transform group-open:rotate-90"
          aria-hidden="true"
        />
        <h2 className="min-w-0 flex-1 text-section-title break-words">
          {title}
        </h2>
        <span className="shrink-0 text-sm text-muted-foreground">
          {solved} of {problems.length}
          <span className="sr-only"> solved</span>
        </span>
      </summary>
      {problems.length ? (
        <ul className="divide-y border-t">
          {problems.map((problem) => (
            <li
              key={problem.id}
              className="flex flex-wrap items-center gap-x-4 gap-y-2 px-4 py-2.5"
            >
              <div className="min-w-0 basis-full sm:flex-1 sm:basis-0">
                <Link
                  href={`/problems/${problem.id}`}
                  className="font-medium break-words underline-offset-4 hover:underline"
                >
                  {problem.title}
                </Link>
              </div>
              <div className="w-20">
                <DifficultyBadge difficulty={problem.difficulty} />
              </div>
              {problem.url ? (
                <a
                  href={problem.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={`Open ${problem.title} on ${platformLabels[problem.platform]}`}
                  title={`Open on ${platformLabels[problem.platform]}`}
                  className="rounded-md p-2 text-muted-foreground hover:bg-muted hover:text-foreground"
                >
                  <ExternalLink className="size-4" aria-hidden="true" />
                </a>
              ) : null}
              <StatusSelect
                problemId={problem.id}
                title={problem.title}
                status={problem.status}
                className="ml-auto sm:ml-0"
              />
            </li>
          ))}
        </ul>
      ) : (
        <p className="border-t px-4 py-3 text-sm text-muted-foreground">
          No problems in this topic yet.
        </p>
      )}
    </details>
  );
}
