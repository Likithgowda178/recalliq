import type { Metadata } from "next";
import { Gauge } from "lucide-react";

import { ButtonLink } from "@/components/shared/button-link";
import { EmptyState } from "@/components/shared/empty-state";
import { PageHeader } from "@/components/shared/page-header";
import { Card } from "@/components/ui/card";

export const metadata: Metadata = { title: "Interview Readiness" };

export default function InterviewReadinessPage() {
  return (
    <>
      <PageHeader
        title="Interview Readiness"
        description="How prepared you are, and what would help most."
      />
      <Card>
        <EmptyState
          size="page"
          headingLevel={2}
          icon={Gauge}
          title="Not enough practice to judge"
          description="A score appears only when it can be based on your own solved problems and revisions."
          action={
            <ButtonLink href="/roadmaps" variant="outline" size="lg">
              Go to roadmaps
            </ButtonLink>
          }
        />
      </Card>
    </>
  );
}
