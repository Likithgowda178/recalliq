"use client";

import { SearchBar } from "@/components/shared/search-bar";
import {
  NativeSelect,
  NativeSelectOption,
} from "@/components/ui/native-select";
import {
  roadmapCategories,
  roadmapCategoryLabels,
} from "@/features/roadmaps/types";
import { useSearchText, useUrlState } from "@/hooks/use-url-state";

type RoadmapFiltersProps = { search: string; category: string };

export function RoadmapFilters({ search, category }: RoadmapFiltersProps) {
  const { pending, update } = useUrlState();
  const [text, setText] = useSearchText(search, (q) => update({ q }));

  return (
    <div className="mb-4 flex flex-wrap gap-2">
      <SearchBar
        label="Search roadmaps"
        value={text}
        onValueChange={(value) => setText(value)}
        className="min-w-0 basis-full sm:max-w-sm sm:flex-1 sm:basis-auto"
      />
      <NativeSelect
        aria-label="Category"
        value={pending.category ?? category}
        onChange={(event) => update({ category: event.target.value })}
        className="w-full sm:w-44 [&>select]:h-9"
      >
        <NativeSelectOption value="">All categories</NativeSelectOption>
        {roadmapCategories.map((value) => (
          <NativeSelectOption key={value} value={value}>
            {roadmapCategoryLabels[value]}
          </NativeSelectOption>
        ))}
      </NativeSelect>
    </div>
  );
}
