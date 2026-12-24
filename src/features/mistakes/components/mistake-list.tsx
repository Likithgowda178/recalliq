"use client";

import { SearchX } from "lucide-react";

import { EmptyState } from "@/components/shared/empty-state";
import { PaginationBar } from "@/components/shared/pagination-bar";
import { SearchBar } from "@/components/shared/search-bar";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import {
  NativeSelect,
  NativeSelectOption,
} from "@/components/ui/native-select";
import { MistakeCard } from "@/features/mistakes/components/mistake-items";
import type { MistakeListParams } from "@/features/mistakes/list-params";
import type { MistakeSummary } from "@/features/mistakes/service";
import {
  mistakeCategories,
  mistakeCategoryLabels,
} from "@/features/mistakes/types";
import { useSearchText, useUrlState } from "@/hooks/use-url-state";

type MistakeListProps = {
  mistakes: MistakeSummary[];
  total: number;
  pageSize: number;
  params: MistakeListParams;
  topics: { slug: string; name: string }[];
  tags: string[];
};

export function MistakeList({
  mistakes,
  total,
  pageSize,
  params,
  topics,
  tags,
}: MistakeListProps) {
  const { isPending, pending, update } = useUrlState();
  const [search, setSearch] = useSearchText(params.search, (q) =>
    update({ q }),
  );
  const category = pending.category ?? params.category;
  const topic = pending.topic ?? params.topic;
  const tag = pending.tag ?? params.tag;
  const isFiltered = Boolean(params.search || category || topic || tag);

  const filters = [
    {
      name: "category",
      label: "Kind of mistake",
      all: "All kinds",
      value: category,
      options: mistakeCategories.map((value) => ({
        value: value as string,
        label: mistakeCategoryLabels[value],
      })),
    },
    {
      name: "topic",
      label: "Topic",
      all: "All topics",
      value: topic,
      options: topics.map(({ slug, name }) => ({ value: slug, label: name })),
    },
    {
      name: "tag",
      label: "Tag",
      all: "All tags",
      value: tag,
      options: tags.map((name) => ({ value: name, label: name })),
    },
  ];

  return (
    <section aria-labelledby="journal" className="space-y-4">
      <h2 id="journal" className="text-section-title">
        Your mistakes
      </h2>
      <div className="flex flex-wrap gap-2">
        <SearchBar
          label="Search mistakes"
          value={search}
          onValueChange={(text) => setSearch(text)}
          className="min-w-0 basis-full sm:max-w-sm sm:flex-1 sm:basis-auto"
        />
        {filters.map(({ name, label, all, value, options }) => (
          <NativeSelect
            key={name}
            aria-label={label}
            value={value}
            onChange={(event) => update({ [name]: event.target.value })}
            className="min-w-28 flex-1 sm:max-w-44 [&>select]:h-9"
          >
            <NativeSelectOption value="">{all}</NativeSelectOption>
            {/* A value from the address that is no longer in use. */}
            {value && !options.some((option) => option.value === value) ? (
              <NativeSelectOption value={value}>{value}</NativeSelectOption>
            ) : null}
            {options.map((option) => (
              <NativeSelectOption key={option.value} value={option.value}>
                {option.label}
              </NativeSelectOption>
            ))}
          </NativeSelect>
        ))}
      </div>
      <p className="text-sm text-muted-foreground" aria-live="polite">
        {total} {total === 1 ? "mistake" : "mistakes"}
        {isFiltered ? (total === 1 ? " matches" : " match") : ""}
      </p>
      <div
        aria-busy={isPending}
        className={isPending ? "space-y-4 opacity-60" : "space-y-4"}
      >
        {mistakes.length ? (
          <ul className="grid gap-3 md:grid-cols-2">
            {mistakes.map((mistake) => (
              <MistakeCard key={mistake.id} mistake={mistake} />
            ))}
          </ul>
        ) : (
          <Card>
            <EmptyState
              size="page"
              headingLevel={3}
              icon={SearchX}
              title="No matching mistakes"
              description="Try a different search, or remove some filters."
              action={
                <Button
                  variant="outline"
                  size="lg"
                  onClick={() => {
                    setSearch("", true);
                    update({ q: "", category: "", topic: "", tag: "" });
                  }}
                >
                  Clear search and filters
                </Button>
              }
            />
          </Card>
        )}
        <PaginationBar
          page={params.page}
          pageSize={pageSize}
          totalItems={total}
          onPageChange={(page) => update({ page: String(page) })}
        />
      </div>
    </section>
  );
}
