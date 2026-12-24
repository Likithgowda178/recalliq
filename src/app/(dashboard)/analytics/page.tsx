import type { Metadata } from "next";
import { CalendarCheck, ChartLine, ChartPie, Shapes } from "lucide-react";

import { EmptyState } from "@/components/shared/empty-state";
import { PageHeader } from "@/components/shared/page-header";
import { SectionCard } from "@/components/shared/section-card";

export const metadata: Metadata = { title: "Analytics" };

const charts = [
  {
    title: "Problems solved",
    icon: ChartLine,
    emptyTitle: "No activity yet",
    emptyDescription: "Shows how many problems you solve over time.",
  },
  {
    title: "Difficulty",
    icon: ChartPie,
    emptyTitle: "No solved problems yet",
    emptyDescription: "Shows your split of easy, medium and hard problems.",
  },
  {
    title: "Topics",
    icon: Shapes,
    emptyTitle: "No topics covered yet",
    emptyDescription: "Shows which topics you practise and which you avoid.",
  },
  {
    title: "Revision",
    icon: CalendarCheck,
    emptyTitle: "No revisions yet",
    emptyDescription: "Shows how often you revise on the day it is due.",
  },
];

export default function AnalyticsPage() {
  return (
    <>
      <PageHeader
        title="Analytics"
        description="Trends from your own practice. Charts appear once there is something to measure."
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
