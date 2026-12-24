import type { Metadata } from "next";
import { NotebookText } from "lucide-react";

import { ButtonLink } from "@/components/shared/button-link";
import { EmptyState } from "@/components/shared/empty-state";
import { PageHeader } from "@/components/shared/page-header";
import { Card } from "@/components/ui/card";
import { requireUser } from "@/lib/auth/session";

export const metadata: Metadata = { title: "Mistake Journal" };

export default async function MistakeJournalPage() {
  await requireUser();

  return (
    <>
      <PageHeader
        title="Mistake Journal"
        description="What went wrong, why, and what to do differently next time."
      />
      <Card>
        <EmptyState
          size="page"
          headingLevel={2}
          icon={NotebookText}
          title="No mistakes recorded"
          description="Entries will be listed here with the problem they came from. Adding entries is not available yet."
          action={
            <ButtonLink href="/problems" variant="outline" size="lg">
              Go to problems
            </ButtonLink>
          }
        />
      </Card>
    </>
  );
}
