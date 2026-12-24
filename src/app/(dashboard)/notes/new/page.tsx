import type { Metadata } from "next";
import { z } from "zod";

import { PageHeader } from "@/components/shared/page-header";
import { NoteForm } from "@/features/notes/components/note-form";
import { firstParam } from "@/features/problems/list-params";
import { getProblem, listTopics } from "@/features/problems/service";
import { requireUserContext } from "@/lib/auth/session";

export const metadata: Metadata = { title: "New note" };

export default async function NewNotePage({
  searchParams,
}: PageProps<"/notes/new">) {
  const { db, user } = await requireUserContext();
  const problemId = z
    .uuid()
    .safeParse(firstParam((await searchParams).problem)).data;
  const [topics, problem] = await Promise.all([
    listTopics(db),
    problemId ? getProblem(db, user.id, problemId) : null,
  ]);

  return (
    <>
      <PageHeader
        title="New note"
        description="Useful things to write down: the clue, the key idea, the trap and the cost."
      />
      <NoteForm
        key={problem?.id}
        topics={topics}
        problemTitle={problem?.title}
        defaultValues={{
          title: "",
          content: "",
          problemId: problem?.id ?? "",
          topicId: problem?.topics[0]?.id ?? "",
          tags: "",
          isFavorite: false,
        }}
      />
    </>
  );
}
