import type { Metadata } from "next";
import { CalendarCheck, CalendarClock, CircleCheck } from "lucide-react";

import { ButtonLink } from "@/components/shared/button-link";
import { EmptyState } from "@/components/shared/empty-state";
import { GuideLayout } from "@/components/shared/guide-layout";
import { PageHeader } from "@/components/shared/page-header";
import { SectionCard } from "@/components/shared/section-card";
import { StepsList } from "@/components/shared/steps-list";
import { Card } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

export const metadata: Metadata = { title: "Daily Revision" };

const queues = [
  {
    value: "due",
    label: "Due today",
    icon: CalendarCheck,
    title: "Nothing due today",
    description:
      "Solved problems come back here on the day you should revise them.",
  },
  {
    value: "upcoming",
    label: "Upcoming",
    icon: CalendarClock,
    title: "Nothing scheduled",
    description: "Problems with a later revision date will be listed here.",
  },
  {
    value: "completed",
    label: "Completed",
    icon: CircleCheck,
    title: "No revisions completed",
    description: "Problems you have revised will be listed here.",
  },
];

const steps = [
  {
    title: "Solve a problem",
    description: "Marking it as solved schedules the first revision.",
  },
  {
    title: "Try to recall it",
    description: "Explain the approach before you look at your notes.",
  },
  {
    title: "Rate how it went",
    description:
      "Easy recall pushes the next revision further away. A struggle brings it closer.",
  },
];

export default function RevisionPage() {
  return (
    <>
      <PageHeader
        title="Daily Revision"
        description="Revisit solved problems just before you would forget them."
      />
      <GuideLayout
        guide={
          <SectionCard title="How revision works">
            <StepsList steps={steps} />
          </SectionCard>
        }
      >
        <Tabs defaultValue="due" className="gap-3">
          <TabsList className="h-9!">
            {queues.map(({ value, label }) => (
              <TabsTrigger key={value} value={value} className="px-3">
                {label}
              </TabsTrigger>
            ))}
          </TabsList>
          {queues.map(({ value, icon, title, description }) => (
            <TabsContent key={value} value={value}>
              <Card>
                <EmptyState
                  size="page"
                  headingLevel={2}
                  icon={icon}
                  title={title}
                  description={description}
                  action={
                    <ButtonLink href="/problems" variant="outline" size="lg">
                      Go to problems
                    </ButtonLink>
                  }
                />
              </Card>
            </TabsContent>
          ))}
        </Tabs>
      </GuideLayout>
    </>
  );
}
