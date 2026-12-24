import type { Metadata } from "next";
import { CalendarCheck, ChartLine, ChartPie, Shapes } from "lucide-react";

import { EmptyState } from "@/components/shared/empty-state";
import { PageHeader } from "@/components/shared/page-header";
import { SectionCard } from "@/components/shared/section-card";
import { requireUser } from "@/lib/auth/session";

export const metadata: Metadata = { title: "Analytics" };

const charts = [
  {
    title: "Problems solved",
    icon: ChartLine,
    emptyTitle: "Not available yet",
    emptyDescription: "Will show how many problems you solve over time.",
  },
  {
    title: "Difficulty",
    icon: ChartPie,
    emptyTitle: "Not available yet",
    emptyDescription: "Will show your split of easy, medium and hard problems.",
  },
  {
    title: "Topics",
    icon: Shapes,
    emptyTitle: "Not available yet",
    emptyDescription:
      "Will show which topics you practise and which you avoid.",
  },
  {
    title: "Revision",
    icon: CalendarCheck,
    emptyTitle: "Not available yet",
    emptyDescription: "Will show how often you revise on the day it is due.",
  },
];

export default async function AnalyticsPage() {
  await requireUser();

  return (
    <>
      <PageHeader
        title="Analytics"
        description="Long-term trends from your own practice. These charts are not available yet. Your current numbers are on the dashboard."
      />
      <div className="grid gap-4 md:grid-cols-2">
        {charts.map((chart) => (
          <SectionCard key={chart.title} title={chart.title}>
            <EmptyState
              icon={chart.icon}
              title={chart.emptyTitle}
              description={chart.emptyDescription}
              className="py-10"
            />
          </SectionCard>
        ))}
      </div>
    </>
  );
}
