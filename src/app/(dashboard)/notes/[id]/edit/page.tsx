import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { PageHeader } from "@/components/shared/page-header";
import { NoteForm } from "@/features/notes/components/note-form";
import { getNote } from "@/features/notes/service";
import { listTopics } from "@/features/problems/service";
import { requireUserContext } from "@/lib/auth/session";
import { requireIdParam } from "@/lib/utils/params";

export const metadata: Metadata = { title: "Edit note" };

export default async function EditNotePage({
  params,
}: PageProps<"/notes/[id]/edit">) {
  const { db, user } = await requireUserContext();
  const id = await requireIdParam(params);
  const [note, topics] = await Promise.all([
    getNote(db, user.id, id),
    listTopics(db),
  ]);
  if (!note) notFound();

  return (
    <>
      <PageHeader title={`Edit ${note.title}`} />
      <NoteForm
        // Start again from the saved values if they changed elsewhere.
        key={note.updatedAt.getTime()}
        noteId={id}
        topics={topics}
        problemTitle={note.problemTitle}
        defaultValues={{
          title: note.title,
          content: note.content,
          problemId: note.problemId ?? "",
          topicId: note.topicId ?? "",
          tags: note.tags.join(", "),
          isFavorite: note.isFavorite,
        }}
      />
    </>
  );
}
