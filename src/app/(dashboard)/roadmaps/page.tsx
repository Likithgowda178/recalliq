import type { Metadata } from "next";
import { Map } from "lucide-react";

import { EmptyState } from "@/components/shared/empty-state";
import { GuideLayout } from "@/components/shared/guide-layout";
import { PageHeader } from "@/components/shared/page-header";
import { SectionCard } from "@/components/shared/section-card";
import { StepsList } from "@/components/shared/steps-list";
import { Card } from "@/components/ui/card";

export const metadata: Metadata = { title: "Roadmaps" };

const steps = [
  {
    title: "Pick a roadmap",
    description:
      "Each one orders DSA topics so that later ones build on earlier ones.",
  },
  {
    title: "Work through its topics",
    description: "Every topic lists the problems worth solving for it.",
  },
  {
    title: "See what is left",
    description: "Progress updates as you mark problems solved.",
  },
];

export default function RoadmapsPage() {
  return (
    <>
      <PageHeader
        title="Roadmaps"
        description="Learn DSA topics in an order that makes sense."
      />
      <GuideLayout
        guide={
          <SectionCard title="How roadmaps work">
            <StepsList steps={steps} />
          </SectionCard>
        }
      >
        <Card>
          <EmptyState
            size="page"
            headingLevel={2}
            icon={Map}
            title="No roadmaps yet"
            description="Roadmaps are still being prepared. They will be listed here when they are ready."
          />
        </Card>
      </GuideLayout>
    </>
  );
}
