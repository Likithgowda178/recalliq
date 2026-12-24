import type { Metadata } from "next";

import { PageHeader } from "@/components/shared/page-header";
import { ProblemForm } from "@/features/problems/components/problem-form";
import { listPatterns, listTopics } from "@/features/problems/service";
import { requireUserContext } from "@/lib/auth/session";

export const metadata: Metadata = { title: "Add problem" };

export default async function NewProblemPage() {
  const { db } = await requireUserContext();
  const [topics, patterns] = await Promise.all([
    listTopics(db),
    listPatterns(db),
  ]);

  return (
    <>
      <PageHeader
        title="Add problem"
        description="Record a problem from any platform, or one of your own."
      />
      <ProblemForm
        mode={{ kind: "create" }}
        topics={topics}
        patterns={patterns}
      />
    </>
  );
}
