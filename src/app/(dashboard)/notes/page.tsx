import type { Metadata } from "next";
import { Plus } from "lucide-react";

import { ButtonLink } from "@/components/shared/button-link";
import { PageHeader } from "@/components/shared/page-header";
import { NoteList } from "@/features/notes/components/note-list";
import { toExcerpt } from "@/features/notes/excerpt";
import { parseNoteListParams } from "@/features/notes/list-params";
import { listNotes, listTags, NOTES_PAGE_SIZE } from "@/features/notes/service";
import { listTopics } from "@/features/problems/service";
import { requireUserContext } from "@/lib/auth/session";
import { formatMoment } from "@/lib/utils/dates";

export const metadata: Metadata = { title: "My Notes" };

export default async function NotesPage({ searchParams }: PageProps<"/notes">) {
  const { db, user, profile } = await requireUserContext();
  const params = parseNoteListParams(await searchParams);
  const [{ items, total, page }, tags, topics] = await Promise.all([
    listNotes(db, user.id, params),
    listTags(db, user.id),
    listTopics(db),
  ]);

  return (
    <>
      <PageHeader
        title="My Notes"
        description="Your own words about the problems you solve. AI never changes them."
        actions={
          <ButtonLink href="/notes/new" size="lg">
            <Plus aria-hidden="true" />
            New note
          </ButtonLink>
        }
      />
      <NoteList
        notes={items.map(({ updatedAt, excerpt, ...note }) => ({
          ...note,
          excerpt: toExcerpt(excerpt),
          updated: formatMoment(updatedAt, profile.timeZone),
        }))}
        total={total}
        pageSize={NOTES_PAGE_SIZE}
        params={{ ...params, page }}
        topics={topics}
        tags={tags.map(({ tag }) => tag)}
      />
    </>
  );
}
