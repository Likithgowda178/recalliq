import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { PageHeader } from "@/components/shared/page-header";
import { ProblemForm } from "@/features/problems/components/problem-form";
import {
  getProblem,
  listPatterns,
  listTopics,
} from "@/features/problems/service";
import { requireUserContext } from "@/lib/auth/session";
import { requireIdParam } from "@/lib/utils/params";

export const metadata: Metadata = { title: "Edit problem" };

export default async function EditProblemPage({
  params,
}: PageProps<"/problems/[id]/edit">) {
  const { db, user } = await requireUserContext();
  const id = await requireIdParam(params);
  const [problem, topics, patterns] = await Promise.all([
    getProblem(db, user.id, id),
    listTopics(db),
    listPatterns(db),
  ]);
  if (!problem) notFound();

  return (
    <>
      <PageHeader
        title={`Edit ${problem.title}`}
        description={
          problem.isOwn
            ? undefined
            : "This problem is from the shared catalogue, so only your own progress can be changed."
        }
      />
      <ProblemForm
        // Start again from the saved values if they changed elsewhere.
        key={problem.updatedAt?.getTime()}
        mode={{ kind: problem.isOwn ? "edit" : "tracking", problemId: id }}
        topics={topics}
        patterns={patterns}
        defaultValues={{
          title: problem.title,
          url: problem.url ?? "",
          platform: problem.platform,
          difficulty: problem.difficulty,
          topicIds: problem.topics.map((topic) => topic.id),
          status: problem.status,
          solvedOn: problem.solvedOn ?? "",
          reviseOn: problem.reviseOn ?? "",
          solvedHow: problem.solvedHow ?? "",
          attempts: problem.attempts?.toString() ?? "",
          patternId: problem.patternId ?? "",
          timeComplexity: problem.timeComplexity ?? "",
          spaceComplexity: problem.spaceComplexity ?? "",
          remarks: problem.remarks ?? "",
        }}
      />
    </>
  );
}
