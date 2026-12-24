import type { Metadata } from "next";
import { CalendarCheck, CalendarDays, ListChecks, Map } from "lucide-react";

import { ButtonLink } from "@/components/shared/button-link";
import { EmptyState } from "@/components/shared/empty-state";
import { PageHeader } from "@/components/shared/page-header";
import { SectionCard } from "@/components/shared/section-card";

export const metadata: Metadata = { title: "Dashboard" };

const sections = [
  {
    title: "Due today",
    href: "/revision",
    linkLabel: "Open revision",
    icon: CalendarCheck,
    emptyTitle: "Nothing to revise",
    emptyDescription:
      "Problems you have solved will come back here when it is time to revisit them.",
  },
  {
    title: "Current roadmap",
    href: "/roadmaps",
    linkLabel: "Open roadmaps",
    icon: Map,
    emptyTitle: "No roadmap started",
    emptyDescription:
      "Your next topic and progress will show here once you follow a roadmap.",
  },
  {
    title: "Recently solved",
    href: "/problems",
    linkLabel: "Open problems",
    icon: ListChecks,
    emptyTitle: "No solved problems",
    emptyDescription: "The latest problems you mark as solved will show here.",
  },
  {
    title: "Coming up",
    href: "/calendar",
    linkLabel: "Open calendar",
    icon: CalendarDays,
    emptyTitle: "Nothing planned",
    emptyDescription: "Study sessions from your calendar will show here.",
  },
];

export default function DashboardPage() {
  return (
    <>
      <PageHeader
        title="Dashboard"
        description="What to work on today, and where you left off."
      />
      <div className="grid gap-4 md:grid-cols-2">
        {sections.map((section) => (
          <SectionCard
            key={section.title}
            title={section.title}
            action={
              <ButtonLink href={section.href} variant="link" size="sm">
                {section.linkLabel}
              </ButtonLink>
            }
          >
            <EmptyState
              icon={section.icon}
              title={section.emptyTitle}
              description={section.emptyDescription}
            />
          </SectionCard>
        ))}
      </div>
    </>
  );
}
