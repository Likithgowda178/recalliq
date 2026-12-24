import type { Metadata } from "next";
import { Bot, NotebookPen } from "lucide-react";

import { ButtonLink } from "@/components/shared/button-link";
import { EmptyState } from "@/components/shared/empty-state";
import { Notice } from "@/components/shared/notice";
import { PageHeader } from "@/components/shared/page-header";
import { SectionCard } from "@/components/shared/section-card";

export const metadata: Metadata = { title: "AI Revision Studio" };

export default function AiStudioPage() {
  return (
    <>
      <PageHeader
        title="AI Revision Studio"
        description="Turn your notes into revision material."
      />
      <div className="grid gap-4 lg:grid-cols-2">
        <SectionCard
          title="Your notes"
          description="Choose the notes to work from."
        >
          <EmptyState
            icon={NotebookPen}
            title="No notes to choose from"
            description="Notes you write yourself will be listed here."
            action={
              <ButtonLink href="/notes" variant="outline" size="lg">
                Go to my notes
              </ButtonLink>
            }
          />
        </SectionCard>
        <SectionCard
          title="AI-generated material"
          description="Saved separately from your notes."
        >
          <EmptyState
            icon={Bot}
            title="Nothing generated"
            description="Results will show here, always labelled as written by AI. Generating is not available yet."
          />
        </SectionCard>
      </div>
      <Notice className="mt-4">
        This studio is optional. The rest of RecallIQ works without AI.
      </Notice>
    </>
  );
}
