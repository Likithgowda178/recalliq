import type { Metadata } from "next";
import { CircleCheck } from "lucide-react";
import { z } from "zod";

import { ButtonLink } from "@/components/shared/button-link";
import { EmptyState } from "@/components/shared/empty-state";
import { PageHeader } from "@/components/shared/page-header";
import { Card } from "@/components/ui/card";
import { firstParam } from "@/features/problems/list-params";
import { RecallCard } from "@/features/revision/components/recall-card";
import { getRecall, getRevisionSummary } from "@/features/revision/service";
import { requireUserContext } from "@/lib/auth/session";
import { formatDay } from "@/lib/utils/dates";

export const metadata: Metadata = { title: "Recall mode" };

export default async function RecallPage({
  searchParams,
}: PageProps<"/revision/recall">) {
  const { db, user, today } = await requireUserContext();
  const requested = z
    .uuid()
    .safeParse(firstParam((await searchParams).problem));
  const [recall, summary] = await Promise.all([
    getRecall(db, user.id, today, requested.data),
    getRevisionSummary(db, user.id, today),
  ]);

  return (
    <>
      <PageHeader
        title="Recall mode"
        description="Work out the approach from memory. Your notes stay hidden until you ask for them."
        actions={
          <ButtonLink href="/revision" variant="outline" size="lg">
            Stop for now
          </ButtonLink>
        }
      />
      {recall ? (
        <RecallCard
          // A new problem, or a new date for the same one, starts from scratch.
          key={`${recall.problem.id}-${recall.problem.reviseOn}`}
          recall={recall}
          doneToday={summary.doneToday}
          dueText={
            recall.problem.reviseOn < today
              ? `Overdue since ${formatDay(recall.problem.reviseOn)}`
              : "Due today"
          }
        />
      ) : (
        <Card>
          <EmptyState
            size="page"
            headingLevel={2}
            icon={CircleCheck}
            title={
              summary.doneToday
                ? "You are done for today"
                : "Nothing to revise today"
            }
            description={
              summary.doneToday
                ? `You revised ${summary.doneToday} ${summary.doneToday === 1 ? "problem" : "problems"} today.`
                : "Solved problems come back on their revision date."
            }
            action={
              <>
                <ButtonLink href="/revision?view=upcoming" size="lg">
                  See what is next
                </ButtonLink>
                <ButtonLink href="/analytics" variant="outline" size="lg">
                  Open analytics
                </ButtonLink>
              </>
            }
          />
        </Card>
      )}
    </>
  );
}
