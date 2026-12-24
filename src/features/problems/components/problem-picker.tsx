"use client";

import { useRef, useState } from "react";
import { Plus } from "lucide-react";

import { SearchBar } from "@/components/shared/search-bar";
import { searchProblemsAction } from "@/features/problems/actions";
import type { ProblemOption } from "@/features/problems/service";
import { difficultyLabels, platformLabels } from "@/features/problems/types";

type ProblemPickerProps = {
  label: string;
  /** Problems already chosen. They are left out of the results. */
  excludeIds?: ReadonlySet<string>;
  onPick: (problem: ProblemOption) => void;
};

/** Finds a problem by title among the catalogue and the user's own. */
export function ProblemPicker({
  label,
  excludeIds,
  onPick,
}: ProblemPickerProps) {
  const [search, setSearch] = useState("");
  const [results, setResults] = useState<ProblemOption[]>();
  const [failed, setFailed] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const latest = useRef("");

  function change(text: string) {
    const wanted = text.trim();
    setSearch(text);
    setFailed(false);
    latest.current = wanted;
    clearTimeout(timer.current);
    if (!wanted) return setResults(undefined);
    timer.current = setTimeout(async () => {
      const result = await searchProblemsAction(wanted).catch(() => null);
      // Ignore an answer to an earlier search.
      if (latest.current !== wanted) return;
      setResults(result?.ok ? result.data : undefined);
      setFailed(!result?.ok);
    }, 250);
  }

  const shown = results?.filter(({ id }) => !excludeIds?.has(id));

  return (
    <div>
      <SearchBar label={label} value={search} onValueChange={change} />
      <div aria-live="polite">
        {failed ? (
          <p className="mt-2 text-sm text-destructive">
            The search did not work. Try again.
          </p>
        ) : null}
        {shown?.length === 0 ? (
          <p className="mt-2 text-sm text-muted-foreground">
            No other problem has this in its title.
          </p>
        ) : null}
      </div>
      {shown?.length ? (
        <ul className="mt-2 max-h-64 divide-y overflow-y-auto rounded-lg border">
          {shown.map((problem) => (
            <li key={problem.id}>
              <button
                type="button"
                onClick={() => {
                  onPick(problem);
                  change("");
                }}
                className="flex w-full items-center gap-2 px-3 py-2 text-left text-sm hover:bg-muted focus-visible:bg-muted focus-visible:outline-none"
              >
                <Plus
                  className="size-4 shrink-0 text-primary"
                  aria-hidden="true"
                />
                <span className="min-w-0 flex-1 break-words">
                  {problem.title}
                </span>
                <span className="shrink-0 text-muted-foreground">
                  {difficultyLabels[problem.difficulty]},{" "}
                  {platformLabels[problem.platform]}
                </span>
              </button>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}
