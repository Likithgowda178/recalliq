"use client";

import Link from "next/link";
import { Bot, SearchX } from "lucide-react";

import { EmptyState } from "@/components/shared/empty-state";
import { PaginationBar } from "@/components/shared/pagination-bar";
import { SearchBar } from "@/components/shared/search-bar";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import {
  NativeSelect,
  NativeSelectOption,
} from "@/components/ui/native-select";
import { NoteStatusBadge } from "@/features/ai-revision/components/note-status-badge";
import type { AiNoteListParams } from "@/features/ai-revision/list-params";
import {
  aiNoteStatusLabels,
  type AiNoteStatus,
} from "@/features/ai-revision/types";
import { useSearchText, useUrlState } from "@/hooks/use-url-state";
import { aiNoteStatuses } from "@/lib/db/schema/enums";

type AiNoteListProps = {
  notes: {
    id: string;
    status: AiNoteStatus;
    title: string;
    summary: string;
    updated: string;
  }[];
  total: number;
  pageSize: number;
  params: AiNoteListParams;
};

export function AiNoteList({
  notes,
  total,
  pageSize,
  params,
}: AiNoteListProps) {
  const { isPending, pending, update } = useUrlState();
  const [search, setSearch] = useSearchText(params.search, (q) =>
    update({ q }),
  );
  const status = pending.status ?? params.status;
  const isFiltered = Boolean(params.search || status);

  if (total === 0 && !isFiltered && !isPending) {
    return (
      <Card>
        <EmptyState
          size="page"
          headingLevel={2}
          icon={Bot}
          title="No AI notes yet"
          description="Choose a problem and generate notes for it. They are kept here, apart from your personal notes."
        />
      </Card>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2">
        <SearchBar
          label="Search AI notes"
          value={search}
          onValueChange={(text) => setSearch(text)}
          className="min-w-0 basis-full sm:max-w-sm sm:flex-1 sm:basis-auto"
        />
        <NativeSelect
          aria-label="Status"
          value={status}
          onChange={(event) => update({ status: event.target.value })}
          className="min-w-0 flex-1 sm:max-w-44 [&>select]:h-9"
        >
          <NativeSelectOption value="">All versions</NativeSelectOption>
          {aiNoteStatuses.map((option) => (
            <NativeSelectOption key={option} value={option}>
              {aiNoteStatusLabels[option]}
            </NativeSelectOption>
          ))}
        </NativeSelect>
      </div>
      <p className="text-sm text-muted-foreground" aria-live="polite">
        {total} {total === 1 ? "AI note" : "AI notes"}
      </p>
      <div
        aria-busy={isPending}
        className={isPending ? "space-y-4 opacity-60" : "space-y-4"}
      >
        {notes.length ? (
          <ul className="grid gap-3">
            {notes.map((note) => (
              <li
                key={note.id}
                className="relative rounded-xl border bg-card p-4 transition-colors hover:border-primary/50"
              >
                <div className="flex items-start justify-between gap-2">
                  <h2 className="min-w-0 font-medium break-words">
                    <Link
                      href={`/ai-studio/${note.id}`}
                      className="after:absolute after:inset-0"
                    >
                      {note.title}
                    </Link>
                  </h2>
                  <NoteStatusBadge status={note.status} />
                </div>
                <p className="mt-1 line-clamp-2 text-sm break-words text-muted-foreground">
                  {note.summary}
                </p>
                <p className="mt-2 text-sm text-muted-foreground">
                  Written by AI · Updated {note.updated}
                </p>
              </li>
            ))}
          </ul>
        ) : (
          <Card>
            <EmptyState
              size="page"
              headingLevel={2}
              icon={SearchX}
              title="No matching AI notes"
              action={
                <Button
                  variant="outline"
                  size="lg"
                  onClick={() => {
                    setSearch("", true);
                    update({ q: "", status: "" });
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
    </div>
  );
}
