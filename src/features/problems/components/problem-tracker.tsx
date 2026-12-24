"use client";

import { useMemo, useState } from "react";
import { ListChecks, SearchX } from "lucide-react";

import {
  DataTable,
  dataTableColumnHelper,
} from "@/components/shared/data-table";
import { EmptyState } from "@/components/shared/empty-state";
import {
  countActiveFilters,
  FilterPanel,
  type FilterGroup,
  type FilterValues,
} from "@/components/shared/filter-panel";
import { SearchBar } from "@/components/shared/search-bar";
import { Button } from "@/components/ui/button";
import {
  DifficultyBadge,
  StatusLabel,
} from "@/features/problems/components/problem-badges";
import { filterProblems } from "@/features/problems/filter-problems";
import {
  difficulties,
  difficultyLabels,
  problemStatuses,
  statusLabels,
  type ProblemListItem,
} from "@/features/problems/types";

const column = dataTableColumnHelper<ProblemListItem>();

// Difficulty and status sort by their natural order, not alphabetically.
const columns = column.columns([
  column.accessor("title", {
    header: "Problem",
    cell: ({ row }) => (
      <span className="font-medium">{row.original.title}</span>
    ),
  }),
  column.accessor("topic", { header: "Topic" }),
  column.accessor((problem) => difficulties.indexOf(problem.difficulty), {
    id: "difficulty",
    header: "Difficulty",
    cell: ({ row }) => <DifficultyBadge difficulty={row.original.difficulty} />,
  }),
  column.accessor((problem) => problemStatuses.indexOf(problem.status), {
    id: "status",
    header: "Status",
    cell: ({ row }) => <StatusLabel status={row.original.status} />,
  }),
]);

const fixedFilterGroups: FilterGroup[] = [
  {
    id: "difficulty",
    label: "Difficulty",
    options: difficulties.map((value) => ({
      value,
      label: difficultyLabels[value],
    })),
  },
  {
    id: "status",
    label: "Status",
    options: problemStatuses.map((value) => ({
      value,
      label: statusLabels[value],
    })),
  },
];

export function ProblemTracker({ problems }: { problems: ProblemListItem[] }) {
  const [search, setSearch] = useState("");
  const [filters, setFilters] = useState<FilterValues>({});

  const filterGroups = useMemo(() => {
    const topics = [...new Set(problems.map(({ topic }) => topic))].sort();
    if (topics.length === 0) return fixedFilterGroups;
    return [
      ...fixedFilterGroups,
      {
        id: "topic",
        label: "Topic",
        options: topics.map((topic) => ({ value: topic, label: topic })),
      },
    ];
  }, [problems]);

  const visibleProblems = useMemo(
    () => filterProblems(problems, search, filters),
    [problems, search, filters],
  );

  const isNarrowed = search.trim() !== "" || countActiveFilters(filters) > 0;

  function clearAll() {
    setSearch("");
    setFilters({});
  }

  return (
    <div className="space-y-4">
      <div className="flex gap-2">
        <SearchBar
          label="Search problems"
          value={search}
          onValueChange={setSearch}
          className="min-w-0 flex-1 sm:max-w-sm"
        />
        <FilterPanel
          title="Filter problems"
          groups={filterGroups}
          values={filters}
          onValuesChange={setFilters}
        />
      </div>
      <DataTable
        caption="Problems"
        columns={columns}
        data={visibleProblems}
        getRowId={(problem) => problem.id}
        renderListItem={(problem) => (
          <>
            <p className="font-medium">{problem.title}</p>
            <p className="mt-0.5 text-sm text-muted-foreground">
              {problem.topic}
            </p>
            <div className="mt-2 flex items-center gap-3">
              <DifficultyBadge difficulty={problem.difficulty} />
              <StatusLabel status={problem.status} />
            </div>
          </>
        )}
        emptyState={
          problems.length > 0 && isNarrowed ? (
            <EmptyState
              size="page"
              headingLevel={2}
              icon={SearchX}
              title="No matching problems"
              description="Try a different search, or remove some filters."
              action={
                <Button variant="outline" size="lg" onClick={clearAll}>
                  Clear search and filters
                </Button>
              }
            />
          ) : (
            <EmptyState
              size="page"
              headingLevel={2}
              icon={ListChecks}
              title="No problems yet"
              description="Problems you add will be listed here with their topic, difficulty and status. Adding problems is not available yet."
            />
          )
        }
      />
    </div>
  );
}
