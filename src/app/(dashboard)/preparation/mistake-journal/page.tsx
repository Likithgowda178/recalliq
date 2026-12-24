import type { Metadata } from "next";
import { NotebookText, Plus } from "lucide-react";

import { ButtonLink } from "@/components/shared/button-link";
import { EmptyState } from "@/components/shared/empty-state";
import { PageHeader } from "@/components/shared/page-header";
import { Card } from "@/components/ui/card";
import { MistakeList } from "@/features/mistakes/components/mistake-list";
import { MistakeStatisticsCards } from "@/features/mistakes/components/mistake-statistics";
import { parseMistakeListParams } from "@/features/mistakes/list-params";
import {
  getMistakeStatistics,
  listMistakes,
  listMistakeTags,
  MISTAKES_PAGE_SIZE,
} from "@/features/mistakes/service";
import { listTopics } from "@/features/problems/service";
import { requireUserContext } from "@/lib/auth/session";

export const metadata: Metadata = { title: "Mistake Journal" };

export default async function MistakeJournalPage({
  searchParams,
}: PageProps<"/preparation/mistake-journal">) {
  const { db, user, today } = await requireUserContext();
  const params = parseMistakeListParams(await searchParams);
  const [{ items, total, page }, statistics, tags, topics] = await Promise.all([
    listMistakes(db, user.id, params),
    getMistakeStatistics(db, user.id, today),
    listMistakeTags(db, user.id),
    listTopics(db),
  ]);

  return (
    <>
      <PageHeader
        title="Mistake Journal"
        description="What went wrong, what you understand now, and how to avoid it next time."
        actions={
          <ButtonLink href="/preparation/mistake-journal/new" size="lg">
            <Plus aria-hidden="true" />
            Record a mistake
          </ButtonLink>
        }
      />
      {statistics.total === 0 ? (
        <Card>
          <EmptyState
            size="page"
            headingLevel={2}
            icon={NotebookText}
            title="No mistakes recorded"
            description="After a problem goes wrong, write down why in a sentence or two. The journal then shows which mistakes you repeat, and in which topics."
          />
        </Card>
      ) : (
        <>
          <MistakeStatisticsCards statistics={statistics} />
          <MistakeList
            mistakes={items}
            total={total}
            pageSize={MISTAKES_PAGE_SIZE}
            params={{ ...params, page }}
            topics={topics}
            tags={tags.map(({ tag }) => tag)}
          />
        </>
      )}
    </>
  );
}
