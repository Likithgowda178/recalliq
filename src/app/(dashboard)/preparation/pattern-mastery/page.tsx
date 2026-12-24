import type { Metadata } from "next";
import { Shapes } from "lucide-react";

import { ButtonLink } from "@/components/shared/button-link";
import { EmptyState } from "@/components/shared/empty-state";
import { PageHeader } from "@/components/shared/page-header";
import { Card } from "@/components/ui/card";
import { requireUser } from "@/lib/auth/session";

export const metadata: Metadata = { title: "Pattern Mastery" };

export default async function PatternMasteryPage() {
  await requireUser();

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
          title="Not available yet"
          description="Your strongest and weakest patterns will be listed here. Setting the primary pattern of the problems you solve prepares for it."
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
