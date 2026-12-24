import type { Metadata } from "next";
import { z } from "zod";

import { PageHeader } from "@/components/shared/page-header";
import { MistakeForm } from "@/features/mistakes/components/mistake-form";
import { firstParam } from "@/features/problems/list-params";
import { getProblem, listTopics } from "@/features/problems/service";
import { requireUserContext } from "@/lib/auth/session";

export const metadata: Metadata = { title: "Record a mistake" };

export default async function NewMistakePage({
  searchParams,
}: PageProps<"/preparation/mistake-journal/new">) {
  const { db, user, today } = await requireUserContext();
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
        title="Record a mistake"
        description="One problem can have several mistakes. Record each one on its own."
      />
      <MistakeForm
        key={`${problem?.id}-${today}`}
        topics={topics}
        problemTitle={problem?.title}
        today={today}
        defaultValues={{
          category: "",
          description: "",
          understanding: "",
          prevention: "",
          problemId: problem?.id ?? "",
          topicId: "",
          tags: "",
          occurredOn: today,
        }}
      />
    </>
  );
}
