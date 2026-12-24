"use client";

import { useMemo } from "react";
import Link from "next/link";
import { ListChecks, SearchX } from "lucide-react";

import { ButtonLink } from "@/components/shared/button-link";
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
import { DifficultyBadge } from "@/features/problems/components/problem-badges";
import { StatusSelect } from "@/features/problems/components/status-select";
import {
  PROBLEMS_PAGE_SIZE,
  type ProblemListParams,
} from "@/features/problems/list-params";
import {
  difficulties,
  difficultyLabels,
  platformLabels,
  platforms,
  problemStatuses,
  statusLabels,
  type ProblemListItem,
  type ReferenceOption,
} from "@/features/problems/types";
import { useSearchText, useUrlState } from "@/hooks/use-url-state";

const column = dataTableColumnHelper<ProblemListItem>();

// Column ids match the names in `problemSorts`. The server does the sorting.
const columns = column.columns([
  column.accessor("title", {
    header: "Problem",
    cell: ({ row }) => <ProblemLink problem={row.original} />,
  }),
  column.accessor("topics", {
    header: "Topics",
    enableSorting: false,
    cell: ({ row }) => (
      <span className="block max-w-56 whitespace-normal text-muted-foreground">
        {row.original.topics.join(", ")}
      </span>
    ),
  }),
  column.accessor("platform", {
    header: "Platform",
    cell: ({ row }) => platformLabels[row.original.platform],
  }),
  column.accessor("difficulty", {
    header: "Difficulty",
    cell: ({ row }) => <DifficultyBadge difficulty={row.original.difficulty} />,
  }),
  column.accessor("status", {
    header: "Status",
    cell: ({ row: { original } }) => (
      <StatusSelect
        problemId={original.id}
        title={original.title}
        status={original.status}
      />
    ),
  }),
]);

function ProblemLink({ problem }: { problem: ProblemListItem }) {
  return (
    <Link
      href={`/problems/${problem.id}`}
      className="font-medium whitespace-normal underline-offset-4 hover:underline"
    >
      {problem.title}
    </Link>
  );
}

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
  {
    id: "platform",
    label: "Platform",
    options: platforms.map((value) => ({
      value,
      label: platformLabels[value],
    })),
  },
];

type ProblemTrackerProps = {
  problems: ProblemListItem[];
  /** Problems that match the search and filters, on all pages. */
  total: number;
  /** Every problem the user tracks, whatever the filters. */
  trackedTotal: number;
  params: ProblemListParams;
  topics: ReferenceOption[];
};

export function ProblemTracker({
  problems,
  total,
  trackedTotal,
  params,
  topics,
}: ProblemTrackerProps) {
  const { isPending, pending, update } = useUrlState();
  const [search, setSearch] = useSearchText(params.search, (q) =>
    update({ q }),
  );

  const filterGroups = useMemo(
    () => [
      ...fixedFilterGroups,
      {
        id: "topic",
        label: "Topic",
        options: topics.map(({ slug, name }) => ({ value: slug, label: name })),
      },
    ],
    [topics],
  );
  const shown = (name: "difficulty" | "status" | "platform" | "topic") =>
    pending[name]?.split(",").filter(Boolean) ?? params[name];
  const filters: FilterValues = {
    difficulty: shown("difficulty"),
    status: shown("status"),
    platform: shown("platform"),
    topic: shown("topic"),
  };

  function changeFilters(values: FilterValues) {
    update(
      Object.fromEntries(
        filterGroups.map(({ id }) => [id, (values[id] ?? []).join(",")]),
      ),
    );
  }

  if (trackedTotal === 0) {
    return (
      <div className="rounded-xl border bg-card">
        <EmptyState
          size="page"
          headingLevel={2}
          icon={ListChecks}
          title="No problems yet"
          description="Add a problem you are working on, or pick one from a roadmap."
          action={
            <>
              <ButtonLink href="/problems/new" size="lg">
                Add problem
              </ButtonLink>
              <ButtonLink href="/roadmaps" variant="outline" size="lg">
                Browse roadmaps
              </ButtonLink>
            </>
          }
        />
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex gap-2">
        <SearchBar
          label="Search problems"
          value={search}
          onValueChange={(text) => setSearch(text)}
          className="min-w-0 flex-1 sm:max-w-sm"
        />
        <FilterPanel
          title="Filter problems"
          groups={filterGroups}
          values={filters}
          onValuesChange={changeFilters}
        />
      </div>
      <p className="text-sm text-muted-foreground" aria-live="polite">
        {params.search || countActiveFilters(filters) > 0
          ? `${total} of ${trackedTotal} problems match`
          : `${trackedTotal} ${trackedTotal === 1 ? "problem" : "problems"}`}
      </p>
      <div aria-busy={isPending} className={isPending ? "opacity-60" : ""}>
        <DataTable
          caption="Problems"
          columns={columns}
          data={problems}
          getRowId={(problem) => problem.id}
          pageSize={PROBLEMS_PAGE_SIZE}
          server={{
            page: params.page,
            totalItems: total,
            sort: { id: params.sort, desc: params.descending },
            onPageChange: (page) => update({ page: String(page) }),
            onSortChange: ({ id, desc }) =>
              update({ sort: `${desc ? "-" : ""}${id}` }),
          }}
          renderListItem={(problem) => (
            <>
              <ProblemLink problem={problem} />
              <p className="mt-0.5 text-sm text-muted-foreground">
                {[platformLabels[problem.platform], ...problem.topics].join(
                  ", ",
                )}
              </p>
              <div className="mt-2 flex items-center justify-between gap-3">
                <DifficultyBadge difficulty={problem.difficulty} />
                <StatusSelect
                  problemId={problem.id}
                  title={problem.title}
                  status={problem.status}
                />
              </div>
            </>
          )}
          emptyState={
            <EmptyState
              size="page"
              headingLevel={2}
              icon={SearchX}
              title="No matching problems"
              description="Try a different search, or remove some filters."
              action={
                <Button
                  variant="outline"
                  size="lg"
                  onClick={() => {
                    setSearch("", true);
                    update({
                      q: "",
                      difficulty: "",
                      status: "",
                      platform: "",
                      topic: "",
                    });
                  }}
                >
                  Clear search and filters
                </Button>
              }
            />
          }
        />
      </div>
    </div>
  );
}
