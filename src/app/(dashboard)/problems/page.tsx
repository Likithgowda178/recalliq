import type { Metadata } from "next";
import { Download, Plus, Upload } from "lucide-react";

import { ButtonLink } from "@/components/shared/button-link";
import { PageHeader } from "@/components/shared/page-header";
import { ProblemTracker } from "@/features/problems/components/problem-tracker";
import { parseProblemListParams } from "@/features/problems/list-params";
import { listProblems, listTopics } from "@/features/problems/service";
import { requireUserContext } from "@/lib/auth/session";

export const metadata: Metadata = { title: "Problems" };

export default async function ProblemsPage({
  searchParams,
}: PageProps<"/problems">) {
  const { db, user } = await requireUserContext();
  const params = parseProblemListParams(await searchParams);
  const [{ items, total, trackedTotal, page }, topics] = await Promise.all([
    listProblems(db, user.id, params),
    listTopics(db),
  ]);

  return (
    <>
      <PageHeader
        title="Problems"
        description="Every problem you are working on, in one list."
        actions={
          <>
            <ButtonLink href="/problems/import" variant="outline" size="lg">
              <Upload aria-hidden="true" />
              Import
            </ButtonLink>
            <ButtonLink href="/problems/export" variant="outline" size="lg">
              <Download aria-hidden="true" />
              Export
            </ButtonLink>
            <ButtonLink href="/problems/new" size="lg">
              <Plus aria-hidden="true" />
              Add problem
            </ButtonLink>
          </>
        }
      />
      <ProblemTracker
        problems={items}
        total={total}
        trackedTotal={trackedTotal}
        params={{ ...params, page }}
        topics={topics}
      />
    </>
  );
}
