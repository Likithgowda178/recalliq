import type { Metadata } from "next";
import { Layers } from "lucide-react";

import { ButtonLink } from "@/components/shared/button-link";
import { EmptyState } from "@/components/shared/empty-state";
import { PageHeader } from "@/components/shared/page-header";
import { Card } from "@/components/ui/card";
import { requireUser } from "@/lib/auth/session";

export const metadata: Metadata = { title: "Similar Problems" };

export default async function SimilarProblemsPage() {
  await requireUser();

  return (
    <>
      <PageHeader
        title="Similar Problems"
        description="More practice for an idea you have just learned."
      />
      <Card>
        <EmptyState
          size="page"
          headingLevel={2}
          icon={Layers}
          title="Not available yet"
          description="Suggestions will be based on the problems you have solved."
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
