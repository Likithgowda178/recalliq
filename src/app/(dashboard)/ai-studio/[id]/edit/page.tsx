import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { PageHeader } from "@/components/shared/page-header";
import { NoteForm } from "@/features/ai-revision/components/note-form";
import { getAiNote } from "@/features/ai-revision/service";
import { requireUserContext } from "@/lib/auth/session";
import { requireIdParam } from "@/lib/utils/params";

export const metadata: Metadata = { title: "Edit AI notes" };

export default async function EditAiNotePage({
  params,
}: PageProps<"/ai-studio/[id]/edit">) {
  const { db, user } = await requireUserContext();
  const id = await requireIdParam(params);
  const note = await getAiNote(db, user.id, id);
  // Earlier versions are kept as they were.
  if (!note || note.status === "archived") notFound();

  return (
    <>
      <PageHeader
        title={`Edit AI notes: ${note.title}`}
        description="This changes the AI notes only. Your personal notes are separate."
      />
      <NoteForm
        // Start again from the saved text if it changed elsewhere.
        key={note.updatedAt.getTime()}
        noteId={id}
        content={note.content}
      />
    </>
  );
}
