import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { PageHeader } from "@/components/shared/page-header";
import { MistakeForm } from "@/features/mistakes/components/mistake-form";
import { getMistake } from "@/features/mistakes/service";
import { listTopics } from "@/features/problems/service";
import { requireUserContext } from "@/lib/auth/session";
import { requireIdParam } from "@/lib/utils/params";

export const metadata: Metadata = { title: "Edit mistake" };

export default async function EditMistakePage({
  params,
}: PageProps<"/preparation/mistake-journal/[id]/edit">) {
  const { db, user, today } = await requireUserContext();
  const id = await requireIdParam(params);
  const [mistake, topics] = await Promise.all([
    getMistake(db, user.id, id),
    listTopics(db),
  ]);
  if (!mistake) notFound();

  return (
    <>
      <PageHeader
        title="Edit mistake"
        description="The text as it is now stays available as an earlier version."
      />
      <MistakeForm
        // Start again from the saved values if they changed elsewhere.
        key={mistake.updatedAt.getTime()}
        mistakeId={id}
        topics={topics}
        problemTitle={mistake.problemId ? mistake.problemTitle : null}
        deletedProblemTitle={mistake.problemId ? null : mistake.problemTitle}
        today={today}
        defaultValues={{
          category: mistake.category,
          description: mistake.description,
          understanding: mistake.understanding ?? "",
          prevention: mistake.prevention ?? "",
          problemId: mistake.problemId ?? "",
          topicId: mistake.topicId ?? "",
          tags: mistake.tags.join(", "),
          occurredOn: mistake.occurredOn,
        }}
      />
    </>
  );
}
