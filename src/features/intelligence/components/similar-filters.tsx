"use client";

import { RefreshCw, X } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  NativeSelect,
  NativeSelectOption,
} from "@/components/ui/native-select";
import type { SimilarParams } from "@/features/intelligence/list-params";
import type { NamedGroup } from "@/features/intelligence/types";
import { ProblemPicker } from "@/features/problems/components/problem-picker";
import { difficulties, difficultyLabels } from "@/features/problems/types";
import { useUrlState } from "@/hooks/use-url-state";

type SimilarFiltersProps = {
  params: SimilarParams;
  anchorTitle: string | null;
  roadmapTitle: string | null;
  topics: NamedGroup[];
  patterns: NamedGroup[];
  batchCount: number;
};

export function SimilarFilters({
  params,
  anchorTitle,
  roadmapTitle,
  topics,
  patterns,
  batchCount,
}: SimilarFiltersProps) {
  const { isPending, pending, update } = useUrlState();
  /** Every change of what is asked for starts with the best matches. */
  const change = (changes: Record<string, string>) =>
    update({ ...changes, batch: "" });
  const isOn = (name: "weak" | "solved", saved: boolean) =>
    pending[name] === undefined ? saved : pending[name] === "1";
  const weakOnly = isOn("weak", params.weakOnly);
  const includeSolved = isOn("solved", params.includeSolved);

  const selects = [
    {
      name: "difficulty" as const,
      label: "Difficulty",
      all: "All difficulties",
      options: difficulties.map((value) => ({
        value: value as string,
        label: difficultyLabels[value],
      })),
    },
    {
      name: "topic" as const,
      label: "Topic",
      all: "All topics",
      options: topics.map(({ slug, name }) => ({ value: slug, label: name })),
    },
    {
      name: "pattern" as const,
      label: "Pattern",
      all: "All patterns",
      options: patterns.map(({ slug, name }) => ({ value: slug, label: name })),
    },
  ];
  const chosen = [
    anchorTitle && {
      name: "problem",
      text: `Similar to ${anchorTitle}`,
      remove: "Stop comparing with this problem",
    },
    params.roadmap && {
      name: "roadmap",
      text: `Only from ${roadmapTitle ?? "a roadmap without problems"}`,
      remove: "Show problems from everywhere",
    },
  ].filter((entry) => entry !== null && entry !== "");

  return (
    <div className="space-y-3" aria-busy={isPending}>
      {chosen.map(({ name, text, remove }) => (
        <div
          key={name}
          className="flex items-center gap-2 rounded-lg border bg-card py-1 pr-1 pl-3"
        >
          <p className="min-w-0 flex-1 text-sm font-medium break-words">
            {text}
          </p>
          <Button
            variant="ghost"
            size="icon-sm"
            aria-label={remove}
            onClick={() => change({ [name]: "" })}
          >
            <X aria-hidden="true" />
          </Button>
        </div>
      ))}
      {anchorTitle ? null : (
        <ProblemPicker
          label="Find problems similar to"
          onPick={({ id }) => change({ problem: id })}
        />
      )}
      <div className="flex flex-wrap gap-2">
        {selects.map(({ name, label, all, options }) => (
          <NativeSelect
            key={name}
            aria-label={label}
            value={pending[name] ?? params[name]}
            onChange={(event) => change({ [name]: event.target.value })}
            className="min-w-32 flex-1 sm:max-w-44 [&>select]:h-9"
          >
            <NativeSelectOption value="">{all}</NativeSelectOption>
            {options.map((option) => (
              <NativeSelectOption key={option.value} value={option.value}>
                {option.label}
              </NativeSelectOption>
            ))}
          </NativeSelect>
        ))}
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <Button
          variant={weakOnly ? "secondary" : "outline"}
          size="lg"
          aria-pressed={weakOnly}
          onClick={() => change({ weak: weakOnly ? "" : "1" })}
        >
          Only weak patterns
        </Button>
        <Button
          variant={includeSolved ? "secondary" : "outline"}
          size="lg"
          aria-pressed={includeSolved}
          onClick={() => change({ solved: includeSolved ? "" : "1" })}
        >
          Include solved
        </Button>
        <Button
          variant="outline"
          size="lg"
          className="sm:ml-auto"
          disabled={batchCount < 2 || isPending}
          onClick={() =>
            update({ batch: String((params.batch + 1) % batchCount) })
          }
        >
          <RefreshCw
            aria-hidden="true"
            className={isPending ? "animate-spin" : ""}
          />
          Refresh
        </Button>
      </div>
    </div>
  );
}
