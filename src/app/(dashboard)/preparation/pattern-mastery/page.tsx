import type { Metadata } from "next";
import { Shapes } from "lucide-react";

import { ButtonLink } from "@/components/shared/button-link";
import { EmptyState } from "@/components/shared/empty-state";
import { PageHeader } from "@/components/shared/page-header";
import { Card } from "@/components/ui/card";

export const metadata: Metadata = { title: "Pattern Mastery" };

export default function PatternMasteryPage() {
  return (
    <>
      <PageHeader
        title="Pattern Mastery"
        description="How well you know patterns such as sliding window, two pointers and binary search."
      />
      <Card>
        <EmptyState
          size="page"
          headingLevel={2}
          icon={Shapes}
          title="No patterns to show"
          description="Your strongest and weakest patterns will be listed here once you have solved problems that use them."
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
