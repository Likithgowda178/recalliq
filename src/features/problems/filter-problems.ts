import type { FilterValues } from "@/components/shared/filter-panel";
import type { ProblemListItem } from "@/features/problems/types";

const filterKeys = ["topic", "difficulty", "status"] as const;

/** Options within a filter group are alternatives. Groups are combined. */
export function filterProblems(
  problems: ProblemListItem[],
  search: string,
  filters: FilterValues,
) {
  const query = search.trim().toLowerCase();

  return problems.filter((problem) => {
    if (query && !problem.title.toLowerCase().includes(query)) return false;

    return filterKeys.every((key) => {
      const selected = filters[key] ?? [];
      return selected.length === 0 || selected.includes(problem[key]);
    });
  });
}
