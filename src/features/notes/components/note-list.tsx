"use client";

import Link from "next/link";
import { NotebookPen, SearchX, Star } from "lucide-react";

import { ButtonLink } from "@/components/shared/button-link";
import { EmptyState } from "@/components/shared/empty-state";
import { PaginationBar } from "@/components/shared/pagination-bar";
import { SearchBar } from "@/components/shared/search-bar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import {
  NativeSelect,
  NativeSelectOption,
} from "@/components/ui/native-select";
import { FavoriteButton } from "@/features/notes/components/favorite-button";
import type { NoteListParams } from "@/features/notes/list-params";
import type { ReferenceOption } from "@/features/problems/types";
import { useSearchText, useUrlState } from "@/hooks/use-url-state";

export type NoteCard = {
  id: string;
  title: string;
  excerpt: string;
  tags: string[];
  isFavorite: boolean;
  updated: string;
  problemTitle: string | null;
  topicName: string | null;
};

type NoteListProps = {
  notes: NoteCard[];
  total: number;
  pageSize: number;
  params: NoteListParams;
  topics: ReferenceOption[];
  tags: string[];
};

export function NoteList({
  notes,
  total,
  pageSize,
  params,
  topics,
  tags,
}: NoteListProps) {
  const { isPending, pending, update } = useUrlState();
  const [search, setSearch] = useSearchText(params.search, (q) =>
    update({ q }),
  );
  const topic = pending.topic ?? params.topic;
  const tag = pending.tag ?? params.tag;
  const favoritesOnly =
    pending.favorites === undefined
      ? params.favoritesOnly
      : pending.favorites === "1";
  const isFiltered = Boolean(params.search || topic || tag || favoritesOnly);

  if (total === 0 && !isFiltered && !isPending) {
    return (
      <Card>
        <EmptyState
          size="page"
          headingLevel={2}
          icon={NotebookPen}
          title="No notes yet"
          description="Write one for a problem you just solved, or for an idea you keep forgetting."
          action={
            <ButtonLink href="/notes/new" size="lg">
              New note
            </ButtonLink>
          }
        />
      </Card>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2">
        <SearchBar
          label="Search notes"
          value={search}
          onValueChange={(text) => setSearch(text)}
          className="min-w-0 basis-full sm:max-w-sm sm:flex-1 sm:basis-auto"
        />
        <NativeSelect
          aria-label="Topic"
          value={topic}
          onChange={(event) => update({ topic: event.target.value })}
          className="min-w-0 flex-1 sm:max-w-44 [&>select]:h-9"
        >
          <NativeSelectOption value="">All topics</NativeSelectOption>
          {topics.map(({ slug, name }) => (
            <NativeSelectOption key={slug} value={slug}>
              {name}
            </NativeSelectOption>
          ))}
        </NativeSelect>
        <NativeSelect
          aria-label="Tag"
          value={tag}
          onChange={(event) => update({ tag: event.target.value })}
          className="min-w-0 flex-1 sm:max-w-44 [&>select]:h-9"
        >
          <NativeSelectOption value="">All tags</NativeSelectOption>
          {(tag && !tags.includes(tag) ? [tag, ...tags] : tags).map((name) => (
            <NativeSelectOption key={name} value={name}>
              {name}
            </NativeSelectOption>
          ))}
        </NativeSelect>
        <Button
          variant={favoritesOnly ? "secondary" : "outline"}
          size="lg"
          aria-pressed={favoritesOnly}
          onClick={() => update({ favorites: favoritesOnly ? "" : "1" })}
        >
          <Star
            aria-hidden="true"
            className={favoritesOnly ? "fill-current text-warning" : ""}
          />
          Favourites
        </Button>
      </div>
      <p className="text-sm text-muted-foreground" aria-live="polite">
        {total} {total === 1 ? "note" : "notes"}
        {isFiltered ? (total === 1 ? " matches" : " match") : ""}
      </p>
      <div
        aria-busy={isPending}
        className={isPending ? "space-y-4 opacity-60" : "space-y-4"}
      >
        {notes.length ? (
          <ul className="grid gap-3 md:grid-cols-2">
            {notes.map((note) => (
              <li
                key={note.id}
                className="relative flex min-w-0 flex-col rounded-xl border bg-card p-4 transition-colors hover:border-primary/50"
              >
                <div className="flex items-start gap-2">
                  <h2 className="min-w-0 flex-1 font-medium break-words">
                    <Link
                      href={`/notes/${note.id}`}
                      className="after:absolute after:inset-0"
                    >
                      {note.title}
                    </Link>
                  </h2>
                  <div className="relative -my-1.5 -mr-1.5">
                    <FavoriteButton
                      noteId={note.id}
                      title={note.title}
                      isFavorite={note.isFavorite}
                    />
                  </div>
                </div>
                {note.excerpt ? (
                  <p className="mt-1 line-clamp-3 text-sm break-words text-muted-foreground">
                    {note.excerpt}
                  </p>
                ) : null}
                {note.tags.length ? (
                  <ul aria-label="Tags" className="mt-3 flex flex-wrap gap-1.5">
                    {note.tags.map((name) => (
                      <li key={name}>
                        <Badge variant="secondary">{name}</Badge>
                      </li>
                    ))}
                  </ul>
                ) : null}
                <p className="mt-auto pt-3 text-sm text-muted-foreground">
                  {[
                    note.problemTitle,
                    note.topicName,
                    `Updated ${note.updated}`,
                  ]
                    .filter(Boolean)
                    .join(" · ")}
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
              title="No matching notes"
              description="Try a different search, or remove some filters."
              action={
                <Button
                  variant="outline"
                  size="lg"
                  onClick={() => {
                    setSearch("", true);
                    update({ q: "", topic: "", tag: "", favorites: "" });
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
